import { getGroqModel, isGroqConfigured } from '../config/groq.js';
import { asyncHandler } from '../middleware/error.middleware.js';
import { endInterviewAndEvaluate } from '../services/evaluation.service.js';
import {
  getActiveSessionCount,
  processCandidateResponse,
  startInterview,
  synthesizeSpeechAudio
} from '../services/interviewer.service.js';

export const startInterviewController = asyncHandler(async (req, res) => {
  const result = await startInterview(req.body);

  return res.status(201).json({
    success: true,
    ...result
  });
});

export const respondInterviewController = asyncHandler(async (req, res) => {
  const { sessionId, answer } = req.body || {};
  const result = await processCandidateResponse({ sessionId, answer });

  return res.status(200).json({
    success: true,
    ...result
  });
});

export const endInterviewController = asyncHandler(async (req, res) => {
  const { sessionId } = req.body || {};
  const result = await endInterviewAndEvaluate(sessionId);

  return res.status(200).json({
    success: true,
    ...result
  });
});

export const healthCheckController = (_req, res) => {
  return res.status(200).json({
    success: true,
    status: 'ok',
    service: 'voiceprep-backend',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Number(process.uptime().toFixed(2)),
    groqConfigured: isGroqConfigured(),
    model: getGroqModel(),
    activeSessions: getActiveSessionCount()
  });
};

export const textToSpeechController = asyncHandler(async (req, res) => {
  const { text, language } = req.body || {};
  const audioBuffer = await synthesizeSpeechAudio({ text, language });

  res.setHeader('Content-Type', 'audio/wav');
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(audioBuffer);
});
