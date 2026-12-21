import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js';
import evaluationRoutes from './routes/evaluation.routes.js';
import interviewRoutes from './routes/interview.routes.js';

const app = express();

// Trust first proxy if deployed behind a reverse proxy (Render, Railway, Nginx)
app.set('trust proxy', 1);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without Origin header (curl, Postman, server-to-server)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

app.use(express.json({ limit: '100kb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: (req) => req.path === '/interview/health',
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests from this IP. Please try again later.'
    }
  }
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 25,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'AI_ENDPOINT_RATE_LIMIT',
      message: 'Too many interview requests per minute. Please pause briefly and try again.'
    }
  }
});

app.use('/api', apiLimiter);
app.use('/api/interview/start', aiLimiter);
app.use('/api/interview/respond', aiLimiter);
app.use('/api/interview/end', aiLimiter);
app.use('/api/evaluation', aiLimiter);

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'voiceprep-backend',
    status: 'ok',
    endpoints: {
      health: 'GET /api/interview/health',
      start: 'POST /api/interview/start',
      respond: 'POST /api/interview/respond',
      end: 'POST /api/interview/end',
      evaluation: 'GET /api/evaluation/:sessionId'
    }
  });
});

app.use('/api/interview', interviewRoutes);
app.use('/api/evaluation', evaluationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
