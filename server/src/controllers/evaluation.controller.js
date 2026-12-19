import { asyncHandler } from '../middleware/error.middleware.js';
import {
  endInterviewAndEvaluate,
  getSessionEvaluation
} from '../services/evaluation.service.js';

export const getEvaluationController = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const result = await getSessionEvaluation(sessionId);

  return res.status(200).json({
    success: true,
    ...result
  });
});

export const generateEvaluationController = asyncHandler(async (req, res) => {
  const { sessionId } = req.body || {};
  const result = await endInterviewAndEvaluate(sessionId);

  return res.status(200).json({
    success: true,
    ...result
  });
});
