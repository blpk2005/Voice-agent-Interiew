import Groq from 'groq-sdk';
import { AppError } from '../middleware/error.middleware.js';

const DEFAULT_GROQ_MODEL = 'qwen/qwen3.8-27b';
const GROQ_TIMEOUT_MS = 30_000;

let groqClient = null;
let cachedApiKey = null;

function resolveApiKey() {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key || key === 'your_groq_api_key_here') {
    return null;
  }
  return key;
}

export function getGroqModel() {
  return process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
}

export function isGroqConfigured() {
  return Boolean(resolveApiKey());
}

function getGroqClient() {
  const apiKey = resolveApiKey();
  if (!apiKey) {
    throw new AppError(
      503,
      'GROQ_NOT_CONFIGURED',
      'AI service is not configured. Please set a valid GROQ_API_KEY in server environment variables.'
    );
  }

  if (!groqClient || cachedApiKey !== apiKey) {
    groqClient = new Groq({
      apiKey,
      timeout: GROQ_TIMEOUT_MS,
      maxRetries: 2
    });
    cachedApiKey = apiKey;
  }

  return groqClient;
}

/**
 * Calls Groq Chat Completions API with consistent error normalization.
 * @param {Object} options
 * @param {Array<{role: 'system'|'user'|'assistant', content: string}>} options.messages
 * @param {number} [options.temperature=0.6]
 * @param {number} [options.maxTokens=512]
 * @param {boolean} [options.jsonMode=false]
 * @returns {Promise<string>}
 */
export async function createChatCompletion({
  messages,
  temperature = 0.6,
  maxTokens = 512,
  jsonMode = false
}) {
  const client = getGroqClient();
  const model = getGroqModel();

  try {
    const requestParams = {
      model,
      messages,
      temperature,
      max_tokens: maxTokens
    };

    if (jsonMode) {
      requestParams.response_format = { type: 'json_object' };
    }

    const completion = await client.chat.completions.create(requestParams);
    const content = completion?.choices?.[0]?.message?.content?.trim();

    if (!content) {
      throw new AppError(
        502,
        'AI_EMPTY_RESPONSE',
        'The AI service returned an empty response. Please try again.'
      );
    }

    return content;
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }

    const status = err?.status ?? err?.statusCode;

    if (status === 429) {
      throw new AppError(
        429,
        'AI_RATE_LIMIT',
        'AI rate limit reached. Please wait a moment and try again.'
      );
    }

    if (status === 401 || status === 403) {
      throw new AppError(
        502,
        'AI_AUTH_ERROR',
        'AI service authentication failed. Verify the server GROQ_API_KEY configuration.'
      );
    }

    if (status === 400) {
      throw new AppError(
        502,
        'AI_BAD_REQUEST',
        'AI request could not be processed with the current model or parameters.'
      );
    }

    if (status === 404) {
      throw new AppError(
        502,
        'AI_MODEL_NOT_FOUND',
        `Configured GROQ_MODEL "${model}" was not found or is unavailable for this API key.`
      );
    }

    if (err?.name === 'APIConnectionTimeoutError' || err?.code === 'ETIMEDOUT') {
      throw new AppError(
        504,
        'AI_TIMEOUT',
        'AI service timed out while generating a response. Please try again.'
      );
    }

    throw new AppError(
      503,
      'AI_SERVICE_UNAVAILABLE',
      'AI service is temporarily unavailable. Please try again shortly.'
    );
  }
}

/**
 * Parses a JSON object from LLM output, stripping optional code fences if present.
 * @param {string} rawText
 * @returns {Record<string, any>}
 */
export function parseJsonObject(rawText) {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Parsed JSON is not an object.');
    }
    return parsed;
  } catch {
    throw new AppError(
      502,
      'AI_INVALID_JSON',
      'The AI service returned a malformed structured response. Please try again.'
    );
  }
}
