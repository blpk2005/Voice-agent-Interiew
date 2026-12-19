import 'dotenv/config';
import app from './app.js';
import { getGroqModel, isGroqConfigured } from './config/groq.js';

const PORT = Number(process.env.PORT) || 5000;

const server = app.listen(PORT, () => {
  console.log(`VoicePrep backend running on http://localhost:${PORT}`);
  console.log(`Groq model: ${getGroqModel()} | API key configured: ${isGroqConfigured()}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `Port ${PORT} is already in use. Update PORT in .env (e.g., PORT=5001) or stop the process using port ${PORT}.`
    );
    process.exit(1);
  }
  console.error('Server failed to start:', err.message);
  process.exit(1);
});

function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down VoicePrep backend...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
