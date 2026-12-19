import { Router } from 'express';
import {
  generateEvaluationController,
  getEvaluationController
} from '../controllers/evaluation.controller.js';

const router = Router();

router.post('/generate', generateEvaluationController);
router.get('/:sessionId', getEvaluationController);

export default router;
