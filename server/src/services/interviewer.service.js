import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { createChatCompletion, parseJsonObject } from '../config/groq.js';
import { AppError } from '../middleware/error.middleware.js';

const execFileAsync = promisify(execFile);
const MAX_TTS_LENGTH = 1500;

export const ALLOWED_DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];
export const ALLOWED_LANGUAGES = ['English'];

const MAX_CATEGORY_LENGTH = 80;
const MAX_ANSWER_LENGTH = 5000;
const MAX_ACTIVE_SESSIONS = 1000;

function getSessionTtlMs() {
  const minutes = Number(process.env.SESSION_TTL_MINUTES);
  const validMinutes = Number.isFinite(minutes) && minutes > 0 ? minutes : 30;
  return validMinutes * 60 * 1000;
}

function getMaxQuestions() {
  const max = Number(process.env.MAX_INTERVIEW_QUESTIONS);
  return Number.isFinite(max) && max >= 1 ? Math.floor(max) : 15;
}

function getMaxContextMessages() {
  const max = Number(process.env.MAX_CONTEXT_MESSAGES);
  return Number.isFinite(max) && max >= 4 ? Math.floor(max) : 16;
}

/** @type {Map<string, any>} */
const sessions = new Map();

// Periodically purge expired sessions so memory stays bounded.
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (now > session.expiresAt) {
      sessions.delete(id);
    }
  }
}, 5 * 60 * 1000);
cleanupTimer.unref();

function normalizeEnum(value, allowedValues, fieldName) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `${fieldName} is required and must be one of: ${allowedValues.join(', ')}.`
    );
  }
  const normalized = allowedValues.find(
    (item) => item.toLowerCase() === value.trim().toLowerCase()
  );
  if (!normalized) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `Invalid ${fieldName} "${value}". Allowed values: ${allowedValues.join(', ')}.`
    );
  }
  return normalized;
}

export function validateStartInput({ category, difficulty, language }) {
  if (typeof category !== 'string' || category.trim().length < 2) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'category is required and must be at least 2 characters long.'
    );
  }

  const cleanCategory = category.trim();
  if (cleanCategory.length > MAX_CATEGORY_LENGTH) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `category must not exceed ${MAX_CATEGORY_LENGTH} characters.`
    );
  }

  const normalizedDifficulty =
    difficulty === undefined || difficulty === null || difficulty === ''
      ? 'Intermediate'
      : normalizeEnum(difficulty, ALLOWED_DIFFICULTIES, 'difficulty');

  const normalizedLanguage =
    language === undefined || language === null || language === ''
      ? 'English'
      : normalizeEnum(language, ALLOWED_LANGUAGES, 'language');

  return {
    category: cleanCategory,
    difficulty: normalizedDifficulty,
    language: normalizedLanguage
  };
}

function buildInterviewerSystemPrompt(session) {
  const languageGuidance = 'Conduct the conversation in natural, clear spoken English.';

  const coveredTopics =
    session.askedTopics.length > 0
      ? `\nTopics/questions already covered (DO NOT repeat these):\n- ${session.askedTopics.join('\n- ')}`
      : '';

  return `You are an experienced, professional, friendly, and conversational interviewer conducting a realistic voice mock interview for VoicePrep.

Interview Configuration:
- Category: ${session.category}
- Difficulty: ${session.difficulty}
- Language: ${session.language}

Strict Rules:
1. ${languageGuidance}
2. Ask ONLY ONE question at a time.
3. Keep every response concise (1 to 3 short sentences) and natural for spoken voice playback. Never use markdown formatting, bullet points, numbered lists, or code blocks.
4. Maintain the "${session.difficulty}" difficulty level appropriate for "${session.category}".
5. NEVER give away answers, solutions, hints that solve the question, or mini-lectures during the interview.
6. Adapt to the candidate's answer:
   - If the answer is incomplete, vague, or misses a key edge case/concept, briefly acknowledge it and ask a focused contextual follow-up question.
   - If the answer is solid or complete, briefly acknowledge it and transition to a fresh, non-overlapping question in "${session.category}".
   - If the candidate says they don't know or asks to skip, respond empathetically without explaining the answer and move to a different question at the right difficulty.${coveredTopics}`;
}

function validateGeneratedQuestionPayload(parsed, fallbackField = 'question') {
  const text =
    typeof parsed[fallbackField] === 'string'
      ? parsed[fallbackField].trim()
      : typeof parsed.reply === 'string'
        ? parsed.reply.trim()
        : typeof parsed.question === 'string'
          ? parsed.question.trim()
          : '';

  if (!text) {
    throw new AppError(
      502,
      'AI_INVALID_RESPONSE',
      'AI failed to generate a valid interview question.'
    );
  }

  const topic =
    typeof parsed.topic === 'string' && parsed.topic.trim()
      ? parsed.topic.trim().slice(0, 120)
      : text.slice(0, 80);

  const isFollowUp = Boolean(parsed.isFollowUp);

  return { text, topic, isFollowUp };
}

function enforceSessionCapacity() {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (now > session.expiresAt) {
      sessions.delete(id);
    }
  }
  if (sessions.size >= MAX_ACTIVE_SESSIONS) {
    // Evict the oldest session to stay within memory limits
    const oldestKey = sessions.keys().next().value;
    if (oldestKey) {
      sessions.delete(oldestKey);
    }
  }
}

export function getSessionOrThrow(sessionId) {
  if (typeof sessionId !== 'string' || !sessionId.trim()) {
    throw new AppError(400, 'VALIDATION_ERROR', 'sessionId is required.');
  }

  const cleanId = sessionId.trim();
  const session = sessions.get(cleanId);

  if (!session) {
    throw new AppError(
      404,
      'SESSION_NOT_FOUND',
      'Interview session not found or has expired.'
    );
  }

  if (Date.now() > session.expiresAt) {
    sessions.delete(cleanId);
    throw new AppError(
      410,
      'SESSION_EXPIRED',
      'Interview session has expired. Please start a new interview.'
    );
  }

  return session;
}

export function getActiveSessionCount() {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (now > session.expiresAt) {
      sessions.delete(id);
    }
  }
  return sessions.size;
}

export async function startInterview(rawInput) {
  const { category, difficulty, language } = validateStartInput(rawInput || {});
  enforceSessionCapacity();

  const ttlMs = getSessionTtlMs();
  const maxQuestions = getMaxQuestions();
  const now = Date.now();
  const sessionId = crypto.randomUUID();

  const session = {
    sessionId,
    category,
    difficulty,
    language,
    status: 'active',
    questionCount: 0,
    maxQuestions,
    createdAt: new Date(now).toISOString(),
    lastActivityAt: now,
    expiresAt: now + ttlMs,
    askedTopics: [],
    transcript: [],
    evaluation: null
  };

  const systemPrompt = buildInterviewerSystemPrompt(session);
  const startPrompt = `Start the mock interview now. Greet the candidate warmly in one short sentence and ask the first ${difficulty}-level ${category} interview question.

Return valid JSON only with this exact shape:
{
  "question": "string",
  "topic": "short 2-5 word topic label"
}`;

  const rawResponse = await createChatCompletion({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: startPrompt }
    ],
    temperature: 0.65,
    maxTokens: 800,
    jsonMode: true
  });

  const parsed = parseJsonObject(rawResponse);
  const { text: firstQuestion, topic } = validateGeneratedQuestionPayload(
    parsed,
    'question'
  );

  session.questionCount = 1;
  session.askedTopics.push(topic);
  session.transcript.push({
    role: 'interviewer',
    content: firstQuestion,
    topic,
    isFollowUp: false,
    timestamp: new Date().toISOString()
  });

  sessions.set(sessionId, session);

  return {
    sessionId: session.sessionId,
    category: session.category,
    difficulty: session.difficulty,
    language: session.language,
    question: firstQuestion,
    questionNumber: session.questionCount,
    maxQuestions: session.maxQuestions,
    status: session.status,
    expiresAt: new Date(session.expiresAt).toISOString()
  };
}

export async function processCandidateResponse({ sessionId, answer }) {
  const session = getSessionOrThrow(sessionId);

  if (session.status === 'ended') {
    throw new AppError(
      409,
      'SESSION_ALREADY_ENDED',
      'This interview session has already ended. Retrieve the evaluation report or start a new session.'
    );
  }

  if (session.status === 'ready_to_end') {
    throw new AppError(
      409,
      'MAX_QUESTIONS_REACHED',
      'All interview questions for this session have been completed. Please call /api/interview/end to receive your evaluation.'
    );
  }

  if (typeof answer !== 'string' || !answer.trim()) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'answer is required and must be a non-empty string.'
    );
  }

  const cleanAnswer = answer.trim();
  if (cleanAnswer.length > MAX_ANSWER_LENGTH) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      `answer must not exceed ${MAX_ANSWER_LENGTH} characters.`
    );
  }

  const now = Date.now();
  session.lastActivityAt = now;
  session.expiresAt = now + getSessionTtlMs();

  session.transcript.push({
    role: 'candidate',
    content: cleanAnswer,
    timestamp: new Date(now).toISOString()
  });

  // If the candidate just answered the final allowed question, conclude cleanly.
  if (session.questionCount >= session.maxQuestions) {
    const closingMessage =
      'Thank you for that answer! We have covered all our planned questions for this session. Please end the interview now to view your detailed evaluation report.';

    session.status = 'ready_to_end';
    session.transcript.push({
      role: 'interviewer',
      content: closingMessage,
      topic: 'Closing',
      isFollowUp: false,
      timestamp: new Date().toISOString()
    });

    return {
      sessionId: session.sessionId,
      question: closingMessage,
      isFollowUp: false,
      questionNumber: session.questionCount,
      maxQuestions: session.maxQuestions,
      shouldEnd: true,
      status: session.status
    };
  }

  const turnInstruction = `Based on the candidate's latest answer in the conversation, decide whether to ask a contextual follow-up question (if their answer was incomplete, surface-level, or unclear) or move to a new ${session.difficulty}-level ${session.category} question that has NOT been covered yet.

Return valid JSON only with this exact shape:
{
  "reply": "brief conversational acknowledgement + your single next question",
  "isFollowUp": true or false,
  "topic": "short 2-5 word topic label"
}`;

  const systemPrompt = buildInterviewerSystemPrompt(session);
  const maxContext = getMaxContextMessages();
  const formattedRecentTurns = session.transcript
    .slice(-maxContext)
    .map((entry) => {
      const speaker = entry.role === 'interviewer' ? 'Interviewer' : 'Candidate';
      return `${speaker}: ${entry.content}`;
    })
    .join('\n');

  const userPrompt = `Recent interview conversation:
${formattedRecentTurns}

${turnInstruction}`;

  const rawResponse = await createChatCompletion({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.65,
    maxTokens: 800,
    jsonMode: true
  });

  const parsed = parseJsonObject(rawResponse);
  const { text: nextQuestion, topic, isFollowUp } = validateGeneratedQuestionPayload(
    parsed,
    'reply'
  );

  session.questionCount += 1;
  if (!session.askedTopics.includes(topic)) {
    session.askedTopics.push(topic);
  }

  session.transcript.push({
    role: 'interviewer',
    content: nextQuestion,
    topic,
    isFollowUp,
    timestamp: new Date().toISOString()
  });

  return {
    sessionId: session.sessionId,
    question: nextQuestion,
    isFollowUp,
    questionNumber: session.questionCount,
    maxQuestions: session.maxQuestions,
    shouldEnd: false,
    status: session.status
  };
}

/**
 * Generates a WAV audio buffer for natural voice playback on macOS hosts.
 * Falls back with 501 when unsupported so the client can use Web SpeechSynthesis.
 */
export async function synthesizeSpeechAudio({ text }) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new AppError(400, 'VALIDATION_ERROR', 'text is required for speech synthesis.');
  }

  if (process.platform !== 'darwin') {
    throw new AppError(
      501,
      'TTS_UNAVAILABLE',
      'Server TTS is unavailable for this platform.'
    );
  }

  const sanitizedText = text
    .replace(/[\x00-\x1F\x7F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TTS_LENGTH);

  const tmpPath = path.join(os.tmpdir(), `voiceprep-tts-${crypto.randomUUID()}.wav`);

  try {
    await execFileAsync(
      'say',
      [
        '-v',
        'Samantha',
        '-r',
        '185',
        '-o',
        tmpPath,
        '--file-format=WAVE',
        '--data-format=LEI16@22050',
        '--',
        sanitizedText
      ],
      { timeout: 10_000 }
    );

    const audioBuffer = await fs.readFile(tmpPath);
    if (audioBuffer.length < 1024) {
      throw new Error('Generated TTS audio buffer was unexpectedly empty.');
    }
    return audioBuffer;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      501,
      'TTS_UNAVAILABLE',
      'Server speech synthesis is unavailable; use browser SpeechSynthesis fallback.'
    );
  } finally {
    await fs.unlink(tmpPath).catch(() => {});
  }
}
