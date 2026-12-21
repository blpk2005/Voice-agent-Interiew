import axios from 'axios';

const rawEnvBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() || '';
const isLocalhostUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(
  rawEnvBaseUrl
);
const isNonLocalBrowser =
  typeof window !== 'undefined' &&
  !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);

export const API_BASE_URL =
  isNonLocalBrowser && (!rawEnvBaseUrl || isLocalhostUrl)
    ? ''
    : rawEnvBaseUrl || (import.meta.env.DEV ? 'http://localhost:5000' : '');

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 35_000,
  headers: {
    'Content-Type': 'application/json'
  }
});

/**
 * Normalizes Axios and backend errors into predictable Error instances.
 */
function normalizeApiError(error) {
  if (error.response) {
    const serverError = error.response.data?.error;
    const message =
      serverError?.message ||
      `Request failed with status ${error.response.status}.`;
    const err = new Error(message);
    err.code = serverError?.code || 'API_ERROR';
    err.status = error.response.status;
    return err;
  }

  if (error.code === 'ECONNABORTED') {
    const err = new Error(
      'The server took too long to respond. Please try again.'
    );
    err.code = 'REQUEST_TIMEOUT';
    return err;
  }

  const targetUrl =
    API_BASE_URL || (typeof window !== 'undefined' ? window.location.origin : '');
  const err = new Error(
    `Unable to reach the VoicePrep backend at ${targetUrl}. Make sure the server is running.`
  );
  err.code = 'NETWORK_ERROR';
  return err;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(normalizeApiError(error))
);

export async function checkBackendHealth() {
  const { data } = await apiClient.get('/api/interview/health');
  return data;
}

export async function startInterviewSession({ category, difficulty, language }) {
  const { data } = await apiClient.post('/api/interview/start', {
    category,
    difficulty,
    language
  });
  return data;
}

export async function sendInterviewAnswer({ sessionId, answer }) {
  const { data } = await apiClient.post('/api/interview/respond', {
    sessionId,
    answer
  });
  return data;
}

export async function endInterviewSession({ sessionId }) {
  const { data } = await apiClient.post('/api/interview/end', {
    sessionId
  });
  return data;
}

export async function synthesizeSpeechAudio({ text, language }) {
  const { data } = await apiClient.post(
    '/api/interview/tts',
    { text, language },
    { responseType: 'blob', timeout: 15_000 }
  );
  return data;
}

export default apiClient;
