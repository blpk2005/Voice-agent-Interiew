import { Router } from 'express';
import {
  endInterviewController,
  healthCheckController,
  respondInterviewController,
  startInterviewController,
  textToSpeechController
} from '../controllers/interview.controller.js';

const router = Router();

router.get('/health', healthCheckController);
router.post('/start', startInterviewController);
router.post('/respond', respondInterviewController);
router.post('/end', endInterviewController);
router.post('/tts', textToSpeechController);

export default router;
