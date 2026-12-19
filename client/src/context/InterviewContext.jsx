import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState
} from 'react';
import {
  checkBackendHealth,
  endInterviewSession,
  sendInterviewAnswer,
  startInterviewSession
} from '../services/api';

const InterviewContext = createContext(null);

export const INTERVIEW_CATEGORIES = [
  {
    value: 'Python',
    description: 'Core syntax, data structures, OOP, async, and decorators'
  },
  {
    value: 'JavaScript',
    description: 'Closures, event loop, promises, prototypes, and ES6+'
  },
  {
    value: 'MERN Stack',
    description: 'MongoDB, Express, React state & hooks, and Node APIs'
  },
  {
    value: 'SQL',
    description: 'Joins, indexing, query optimization, transactions, and normalization'
  },
  {
    value: 'Data Structures and Algorithms',
    description: 'Complexity, trees, graphs, DP, and problem-solving patterns'
  },
  {
    value: 'HR Interview',
    description: 'Behavioral stories, leadership, conflict resolution, and motivation'
  }
];

export const DIFFICULTY_LEVELS = [
  {
    value: 'Beginner',
    description: 'Foundational concepts and clear definitions'
  },
  {
    value: 'Intermediate',
    description: 'Practical scenarios, trade-offs, and debugging'
  },
  {
    value: 'Advanced',
    description: 'Deep internals, edge cases, and architectural scale'
  }
];

export const LANGUAGES = [
  {
    value: 'English',
    label: 'English',
    description: 'Indian English (en-IN) speech recognition and natural AI voice output'
  }
];

const FEEDBACK_STORAGE_KEY = 'voiceprep:lastFeedback';

function readStoredFeedback() {
  try {
    const raw = sessionStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.evaluation ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredFeedback(payload) {
  try {
    sessionStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function clearStoredFeedback() {
  try {
    sessionStorage.removeItem(FEEDBACK_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function createMessage(role, content, extra = {}) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    content,
    timestamp: new Date().toISOString(),
    ...extra
  };
}

export function InterviewProvider({ children }) {
  const initialStored = useMemo(() => readStoredFeedback(), []);

  const [sessionId, setSessionId] = useState(null);
  const [category, setCategory] = useState(initialStored?.category || 'Python');
  const [difficulty, setDifficulty] = useState(initialStored?.difficulty || 'Intermediate');
  const [language, setLanguage] = useState(initialStored?.language || 'English');

  const [messages, setMessages] = useState(initialStored?.messages || []);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interviewStatus, setInterviewStatus] = useState(
    initialStored?.evaluation ? 'ended' : 'idle'
  );
  const [questionNumber, setQuestionNumber] = useState(initialStored?.questionNumber || 0);
  const [maxQuestions, setMaxQuestions] = useState(15);
  const [shouldEnd, setShouldEnd] = useState(false);
  const [evaluation, setEvaluation] = useState(initialStored?.evaluation || null);
  const [error, setError] = useState(null);
  const [backendHealth, setBackendHealth] = useState({
    checked: false,
    ok: false,
    groqConfigured: false,
    model: ''
  });

  const requestLockRef = useRef(false);

  const clearError = useCallback(() => setError(null), []);

  const refreshHealth = useCallback(async () => {
    try {
      const data = await checkBackendHealth();
      const next = {
        checked: true,
        ok: data?.status === 'ok',
        groqConfigured: Boolean(data?.groqConfigured),
        model: data?.model || ''
      };
      setBackendHealth(next);
      return next;
    } catch (err) {
      const next = {
        checked: true,
        ok: false,
        groqConfigured: false,
        model: '',
        error: err.message
      };
      setBackendHealth(next);
      return next;
    }
  }, []);

  const startInterview = useCallback(async (config) => {
    if (requestLockRef.current) return null;
    requestLockRef.current = true;

    const chosenCategory = config?.category || category;
    const chosenDifficulty = config?.difficulty || difficulty;
    const chosenLanguage = config?.language || language;

    setError(null);
    setEvaluation(null);
    clearStoredFeedback();
    setShouldEnd(false);
    setInterviewStatus('starting');

    try {
      const data = await startInterviewSession({
        category: chosenCategory,
        difficulty: chosenDifficulty,
        language: chosenLanguage
      });

      setCategory(data.category);
      setDifficulty(data.difficulty);
      setLanguage(data.language);
      setSessionId(data.sessionId);
      setQuestionNumber(data.questionNumber || 1);
      setMaxQuestions(data.maxQuestions || 15);
      setInterviewStatus(data.status || 'active');
      setMessages([
        createMessage('interviewer', data.question, {
          questionNumber: data.questionNumber || 1,
          isFollowUp: false
        })
      ]);

      return data;
    } catch (err) {
      setInterviewStatus('idle');
      setError(err.message);
      throw err;
    } finally {
      requestLockRef.current = false;
    }
  }, [category, difficulty, language]);

  const submitAnswer = useCallback(async (rawAnswer) => {
    const cleanAnswer = typeof rawAnswer === 'string' ? rawAnswer.trim() : '';
    if (!cleanAnswer) {
      setError('Please speak or type an answer before submitting.');
      return null;
    }
    if (!sessionId) {
      setError('No active interview session found.');
      return null;
    }
    if (requestLockRef.current) {
      return null;
    }

    requestLockRef.current = true;
    setError(null);

    const candidateMsg = createMessage('candidate', cleanAnswer);
    setMessages((prev) => [...prev, candidateMsg]);
    setInterviewStatus('thinking');

    try {
      const data = await sendInterviewAnswer({
        sessionId,
        answer: cleanAnswer
      });

      setQuestionNumber(data.questionNumber);
      setMaxQuestions(data.maxQuestions || 15);
      setShouldEnd(Boolean(data.shouldEnd));
      setInterviewStatus(data.status || 'active');

      if (data.question) {
        setMessages((prev) => [
          ...prev,
          createMessage('interviewer', data.question, {
            questionNumber: data.questionNumber,
            isFollowUp: Boolean(data.isFollowUp)
          })
        ]);
      }

      return data;
    } catch (err) {
      // Remove optimistic candidate turn only if backend rejected before recording?
      // Keep status active so user can retry without losing their text.
      setMessages((prev) => prev.filter((msg) => msg.id !== candidateMsg.id));
      setInterviewStatus('active');
      setError(err.message);
      throw err;
    } finally {
      requestLockRef.current = false;
    }
  }, [sessionId]);

  const endInterview = useCallback(async () => {
    if (interviewStatus === 'ended' && evaluation) {
      return { evaluation };
    }
    if (!sessionId) {
      setError('No active interview session to end.');
      return null;
    }
    if (requestLockRef.current) {
      return null;
    }

    requestLockRef.current = true;
    setError(null);
    setInterviewStatus('ending');

    try {
      const data = await endInterviewSession({ sessionId });
      setEvaluation(data.evaluation);
      setInterviewStatus('ended');
      writeStoredFeedback({
        evaluation: data.evaluation,
        category: data.category || category,
        difficulty: data.difficulty || difficulty,
        language: data.language || language,
        questionNumber: data.questionCount ?? questionNumber,
        messages
      });
      return data;
    } catch (err) {
      setInterviewStatus((prev) => (prev === 'ending' ? 'active' : prev));
      setError(err.message);
      throw err;
    } finally {
      requestLockRef.current = false;
    }
  }, [category, difficulty, evaluation, interviewStatus, language, messages, questionNumber, sessionId]);

  const resetInterview = useCallback(() => {
    requestLockRef.current = false;
    clearStoredFeedback();
    setSessionId(null);
    setMessages([]);
    setIsListening(false);
    setIsSpeaking(false);
    setInterviewStatus('idle');
    setQuestionNumber(0);
    setShouldEnd(false);
    setEvaluation(null);
    setError(null);
  }, []);

  const currentQuestion = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'interviewer') {
        return messages[i];
      }
    }
    return null;
  }, [messages]);

  const value = useMemo(
    () => ({
      sessionId,
      category,
      setCategory,
      difficulty,
      setDifficulty,
      language,
      setLanguage,
      messages,
      currentQuestion,
      isListening,
      setIsListening,
      isSpeaking,
      setIsSpeaking,
      interviewStatus,
      questionNumber,
      maxQuestions,
      shouldEnd,
      evaluation,
      error,
      setError,
      clearError,
      backendHealth,
      refreshHealth,
      startInterview,
      submitAnswer,
      endInterview,
      resetInterview
    }),
    [
      sessionId,
      category,
      difficulty,
      language,
      messages,
      currentQuestion,
      isListening,
      isSpeaking,
      interviewStatus,
      questionNumber,
      maxQuestions,
      shouldEnd,
      evaluation,
      error,
      clearError,
      backendHealth,
      refreshHealth,
      startInterview,
      submitAnswer,
      endInterview,
      resetInterview
    ]
  );

  return (
    <InterviewContext.Provider value={value}>
      {children}
    </InterviewContext.Provider>
  );
}

export function useInterview() {
  const ctx = useContext(InterviewContext);
  if (!ctx) {
    throw new Error('useInterview must be used within an InterviewProvider.');
  }
  return ctx;
}
