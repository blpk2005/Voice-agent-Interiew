import { createChatCompletion, parseJsonObject } from '../config/groq.js';
import { AppError } from '../middleware/error.middleware.js';
import { getSessionOrThrow } from './interviewer.service.js';

function clampScore(value, fieldName) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new AppError(
      502,
      'AI_INVALID_EVALUATION',
      `Evaluation field "${fieldName}" must be a valid number.`
    );
  }
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeStringArray(value, fieldName) {
  if (value === undefined || value === null) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new AppError(
      502,
      'AI_INVALID_EVALUATION',
      `Evaluation field "${fieldName}" must be an array of strings.`
    );
  }

  return value
    .filter((item) => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, 8);
}

export function validateAndNormalizeEvaluation(raw) {
  const overallScore = clampScore(raw.overallScore, 'overallScore');
  const technicalScore = clampScore(raw.technicalScore, 'technicalScore');
  const communicationScore = clampScore(raw.communicationScore, 'communicationScore');
  const strengths = normalizeStringArray(raw.strengths, 'strengths');
  const weaknesses = normalizeStringArray(raw.weaknesses, 'weaknesses');
  const suggestions = normalizeStringArray(raw.suggestions, 'suggestions');

  if (typeof raw.summary !== 'string' || !raw.summary.trim()) {
    throw new AppError(
      502,
      'AI_INVALID_EVALUATION',
      'Evaluation field "summary" must be a non-empty string.'
    );
  }

  return {
    overallScore,
    technicalScore,
    communicationScore,
    strengths,
    weaknesses,
    suggestions,
    summary: raw.summary.trim()
  };
}

function formatTranscriptForEvaluation(transcript) {
  return transcript
    .map((entry, idx) => {
      const speaker = entry.role === 'interviewer' ? 'Interviewer' : 'Candidate';
      return `[Turn ${idx + 1}] ${speaker}: ${entry.content}`;
    })
    .join('\n');
}

export async function generateEvaluationForSession(session) {
  const candidateResponses = session.transcript.filter(
    (entry) => entry.role === 'candidate'
  );

  // Never invent evidence if the candidate did not answer any questions.
  if (candidateResponses.length === 0) {
    return {
      overallScore: 0,
      technicalScore: 0,
      communicationScore: 0,
      strengths: [],
      weaknesses: ['No candidate responses were recorded during the interview session.'],
      suggestions: [
        'Answer at least one interview question before ending the session so your responses can be evaluated.'
      ],
      summary:
        'The interview was ended before any candidate answers were provided, so no performance evaluation could be generated.'
    };
  }

  const formattedTranscript = formatTranscriptForEvaluation(session.transcript);

  const systemPrompt = `You are a strict, fair senior technical and HR interview evaluator for VoicePrep.
Analyze the interview transcript carefully and evaluate the candidate strictly based on what they actually said.

Evaluation Criteria:
1. Technical correctness
2. Relevance to the question asked
3. Clarity of expression
4. Completeness of answers
5. Problem-solving approach

Strict Grounding Rules:
- Do NOT invent, assume, or hallucinate any knowledge, examples, or statements that are not explicitly present in the Candidate turns of the transcript.
- If the candidate's answers were brief, inaccurate, off-topic, or "I don't know", reflect that honestly in the scores and feedback.
- The interview is conducted in English; evaluate the candidate's actual answers accurately and write the evaluation fields in clear English.
- All scores must be integers from 0 to 100.

Return valid JSON only matching this exact schema:
{
  "overallScore": 0,
  "technicalScore": 0,
  "communicationScore": 0,
  "strengths": ["..."],
  "weaknesses": ["..."],
  "suggestions": ["..."],
  "summary": "..."
}`;

  const userPrompt = `Interview Metadata:
- Category: ${session.category}
- Difficulty: ${session.difficulty}
- Language: ${session.language}
- Questions Asked: ${session.questionCount}
- Candidate Answers Provided: ${candidateResponses.length}

Actual Transcript:
${formattedTranscript}`;

  const rawResponse = await createChatCompletion({
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.2,
    maxTokens: 1400,
    jsonMode: true
  });

  const parsed = parseJsonObject(rawResponse);
  return validateAndNormalizeEvaluation(parsed);
}

export async function endInterviewAndEvaluate(sessionId) {
  const session = getSessionOrThrow(sessionId);

  // Idempotent return if the interview was already ended and evaluated.
  if (session.status === 'ended' && session.evaluation) {
    return {
      sessionId: session.sessionId,
      category: session.category,
      difficulty: session.difficulty,
      language: session.language,
      status: session.status,
      questionCount: session.questionCount,
      endedAt: session.endedAt,
      evaluation: session.evaluation
    };
  }

  const evaluation = await generateEvaluationForSession(session);

  session.status = 'ended';
  session.endedAt = new Date().toISOString();
  session.evaluation = evaluation;

  return {
    sessionId: session.sessionId,
    category: session.category,
    difficulty: session.difficulty,
    language: session.language,
    status: session.status,
    questionCount: session.questionCount,
    endedAt: session.endedAt,
    evaluation: session.evaluation
  };
}

export async function getSessionEvaluation(sessionId) {
  const session = getSessionOrThrow(sessionId);

  if (session.status !== 'ended' || !session.evaluation) {
    throw new AppError(
      409,
      'EVALUATION_NOT_READY',
      'Interview has not ended yet. Call POST /api/interview/end to finish and generate the report.'
    );
  }

  return {
    sessionId: session.sessionId,
    category: session.category,
    difficulty: session.difficulty,
    language: session.language,
    status: session.status,
    questionCount: session.questionCount,
    endedAt: session.endedAt,
    evaluation: session.evaluation
  };
}
