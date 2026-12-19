import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Loader2,
  Mic,
  PhoneOff,
  RotateCcw,
  Send,
  Volume2,
  VolumeX
} from 'lucide-react';
import StatusBanner from '../components/StatusBanner';
import TranscriptPanel from '../components/TranscriptPanel';
import VoiceOrb from '../components/VoiceOrb';
import { useInterview } from '../context/InterviewContext';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import {
  primeSpeechSynthesis,
  useSpeechSynthesis
} from '../hooks/useSpeechSynthesis';

export default function InterviewRoomPage() {
  const navigate = useNavigate();
  const answerInputId = useId();
  const {
    sessionId,
    category,
    difficulty,
    language,
    messages,
    currentQuestion,
    setIsListening: setContextListening,
    setIsSpeaking: setContextSpeaking,
    interviewStatus,
    questionNumber,
    maxQuestions,
    shouldEnd,
    evaluation,
    error,
    clearError,
    submitAnswer,
    endInterview
  } = useInterview();

  const [draftAnswer, setDraftAnswer] = useState('');
  const [speechLocale, setSpeechLocale] = useState('en-IN');
  const lastSpokenQuestionIdRef = useRef(null);
  const autoListenTimerRef = useRef(null);
  const autoEndTimerRef = useRef(null);
  const startListeningRef = useRef(null);
  const shouldEndRef = useRef(shouldEnd);
  const handleEndInterviewRef = useRef(null);

  const isThinking = interviewStatus === 'thinking';
  const isEnding = interviewStatus === 'ending';
  const isPending = isThinking || isEnding;

  const canAutoListenRef = useRef(false);

  const clearAutoListenTimer = useCallback(() => {
    if (autoListenTimerRef.current !== null) {
      clearTimeout(autoListenTimerRef.current);
      autoListenTimerRef.current = null;
    }
  }, []);

  const scheduleAutoListen = useCallback(
    (delayMs = 250) => {
      clearAutoListenTimer();
      autoListenTimerRef.current = setTimeout(() => {
        autoListenTimerRef.current = null;
        if (canAutoListenRef.current) {
          startListeningRef.current?.();
        }
      }, delayMs);
    },
    [clearAutoListenTimer]
  );

  const {
    isSupported: isSpeechSynthesisSupported,
    isSpeaking,
    isMuted,
    speechError,
    availableVoices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    clearSpeechError,
    speak,
    stop: stopSpeech,
    toggleMute
  } = useSpeechSynthesis({
    onSpeakingChange: setContextSpeaking,
    onSpeechEnd: () => {
      if (shouldEndRef.current) {
        handleEndInterviewRef.current?.();
      } else {
        scheduleAutoListen(250);
      }
    }
  });

  const {
    isSupported: isSpeechRecognitionSupported,
    isListening,
    transcript,
    interimTranscript,
    recognitionError,
    clearRecognitionError,
    startListening,
    stopListening,
    abortListening,
    resetTranscript,
    setTranscriptManually
  } = useSpeechRecognition({
    recognitionLocale: speechLocale,
    onListeningChange: setContextListening
  });

  useEffect(() => {
    startListeningRef.current = startListening;
  }, [startListening]);

  useEffect(() => {
    shouldEndRef.current = shouldEnd;
  }, [shouldEnd]);

  useEffect(() => {
    if (interviewStatus === 'ended' && evaluation) {
      navigate('/feedback');
    }
  }, [evaluation, interviewStatus, navigate]);

  useEffect(() => {
    canAutoListenRef.current =
      Boolean(sessionId) &&
      isSpeechRecognitionSupported &&
      !isPending &&
      !shouldEnd;
  }, [isPending, isSpeechRecognitionSupported, sessionId, shouldEnd]);

  useEffect(() => {
    document.title = sessionId
      ? `${category} Interview | VoicePrep`
      : 'Interview Room | VoicePrep';
  }, [category, sessionId]);

  // Keep draft synchronized with live speech transcript while actively listening
  useEffect(() => {
    if (isListening || transcript) {
      setDraftAnswer(transcript);
    }
  }, [isListening, transcript]);

  // Speak new interviewer questions automatically, then auto-record when done
  useEffect(() => {
    if (!currentQuestion?.id || !currentQuestion?.content) return;
    if (lastSpokenQuestionIdRef.current === currentQuestion.id) return;

    lastSpokenQuestionIdRef.current = currentQuestion.id;
    clearAutoListenTimer();
    if (isListening) {
      abortListening();
    }

    const startedPlayback = speak(currentQuestion.content, language);
    if (shouldEnd) {
      // Automatically complete & show feedback once closing speech finishes (or immediately if muted/unavailable)
      if (!startedPlayback) {
        autoEndTimerRef.current = setTimeout(() => {
          autoEndTimerRef.current = null;
          handleEndInterviewRef.current?.();
        }, 600);
      }
    } else if (!startedPlayback) {
      scheduleAutoListen(250);
    }
  }, [
    abortListening,
    clearAutoListenTimer,
    currentQuestion,
    isListening,
    language,
    scheduleAutoListen,
    shouldEnd,
    speak
  ]);

  // Clean up speech on unmount (reset ref so React StrictMode remount speaks cleanly)
  useEffect(() => {
    return () => {
      clearAutoListenTimer();
      if (autoEndTimerRef.current !== null) {
        clearTimeout(autoEndTimerRef.current);
        autoEndTimerRef.current = null;
      }
      lastSpokenQuestionIdRef.current = null;
      stopSpeech();
      abortListening();
    };
  }, [abortListening, clearAutoListenTimer, stopSpeech]);

  const orbState = isThinking
    ? 'thinking'
    : isListening
      ? 'user-speaking'
      : isSpeaking
        ? 'ai-speaking'
        : 'idle';

  const handleRetryAnswer = useCallback(() => {
    clearAutoListenTimer();
    if (isListening) {
      abortListening();
    }
    stopSpeech();
    resetTranscript();
    setDraftAnswer('');
    clearError();
    clearRecognitionError();
    if (isSpeechRecognitionSupported && !isPending && !shouldEnd) {
      scheduleAutoListen(120);
    }
  }, [
    abortListening,
    clearAutoListenTimer,
    clearError,
    clearRecognitionError,
    isListening,
    isPending,
    isSpeechRecognitionSupported,
    resetTranscript,
    scheduleAutoListen,
    shouldEnd,
    stopSpeech
  ]);

  const handleSubmitAnswer = useCallback(
    async (e) => {
      e?.preventDefault();
      if (isPending || shouldEnd) return;

      clearAutoListenTimer();
      if (isListening) {
        stopListening();
      }
      stopSpeech();
      primeSpeechSynthesis();

      const textToSend = draftAnswer.trim();
      if (!textToSend) {
        return;
      }

      try {
        await submitAnswer(textToSend);
        resetTranscript();
        setDraftAnswer('');
      } catch {
        // Error banner displays server error while preserving draftAnswer for retry
      }
    },
    [
      clearAutoListenTimer,
      draftAnswer,
      isListening,
      isPending,
      resetTranscript,
      shouldEnd,
      stopListening,
      stopSpeech,
      submitAnswer
    ]
  );

  const handleEndInterview = useCallback(async () => {
    if (isPending) return;
    clearAutoListenTimer();
    if (autoEndTimerRef.current !== null) {
      clearTimeout(autoEndTimerRef.current);
      autoEndTimerRef.current = null;
    }
    abortListening();
    stopSpeech();

    try {
      const result = await endInterview();
      if (result?.evaluation) {
        navigate('/feedback');
      }
    } catch {
      // Error banner displays failure reason
    }
  }, [
    abortListening,
    clearAutoListenTimer,
    endInterview,
    isPending,
    navigate,
    stopSpeech
  ]);

  useEffect(() => {
    handleEndInterviewRef.current = handleEndInterview;
  }, [handleEndInterview]);

  const handleTextareaChange = (e) => {
    const val = e.target.value;
    setDraftAnswer(val);
    setTranscriptManually(val);
  };

  const handleTextareaKeyDown = (e) => {
    if (
      e.key === 'Enter' &&
      !e.shiftKey &&
      !e.nativeEvent.isComposing &&
      !isListening &&
      !isPending &&
      draftAnswer.trim()
    ) {
      e.preventDefault();
      handleSubmitAnswer();
    }
  };

  if (!sessionId) {
    return (
      <div className="animate-page-enter mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="surface-card space-y-4 rounded-2xl p-8">
          <h1 className="text-2xl font-bold tracking-tight">No Active Interview Session</h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Configure a category, difficulty, and language to start a real-time AI voice
            interview.
          </p>
          <div className="pt-2">
            <Link
              to="/setup"
              className="inline-flex min-h-11 items-center justify-center rounded-xl px-6 py-2.5 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-ink)'
              }}
            >
              Go to Interview Setup
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-page-enter mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
      {/* Session Header Strip */}
      <div className="surface-card mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-base font-semibold sm:text-lg">{category} Interview</h1>
          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)'
            }}
          >
            {difficulty}
          </span>
          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)'
            }}
          >
            {language}
          </span>
          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent)'
            }}
          >
            Question {questionNumber} of {maxQuestions}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isSpeechSynthesisSupported && availableVoices.length > 0 && (
            <label className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              <span className="visually-hidden">Interviewer voice</span>
              <select
                aria-label="Interviewer voice"
                value={selectedVoiceURI}
                onChange={(e) => setSelectedVoiceURI(e.target.value)}
                className="min-h-10 max-w-44 rounded-xl px-2.5 py-2 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-secondary)'
                }}
              >
                <option value="">Auto Voice</option>
                {availableVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </label>
          )}

          {isSpeechSynthesisSupported && (
            <button
              type="button"
              onClick={toggleMute}
              aria-pressed={isMuted}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)'
              }}
            >
              {isMuted ? (
                <>
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                  <span>Voice Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>Voice On</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleEndInterview}
            disabled={isPending}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm"
            style={{
              backgroundColor: 'color-mix(in oklab, var(--danger) 14%, var(--bg-surface))',
              border: '1px solid color-mix(in oklab, var(--danger) 35%, transparent)',
              color: 'var(--danger)'
            }}
          >
            {isEnding ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Generating Report...</span>
              </>
            ) : (
              <>
                <PhoneOff className="h-4 w-4" aria-hidden="true" />
                <span>End Interview</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Banners */}
      <div className="mb-5 space-y-3">
        <StatusBanner variant="error" message={error} onDismiss={clearError} />
        <StatusBanner
          variant="info"
          message={speechError}
          onDismiss={clearSpeechError}
        />
        <StatusBanner
          variant="warning"
          message={recognitionError}
          onDismiss={clearRecognitionError}
        />
        {!isSpeechRecognitionSupported && (
          <StatusBanner
            variant="info"
            message="Speech recognition is unavailable in this browser (Chrome or Edge recommended). Use the text box below to type and submit your answers."
          />
        )}
        {shouldEnd && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm"
            style={{
              backgroundColor: 'color-mix(in oklab, var(--success) 10%, var(--bg-surface))',
              border: '1px solid color-mix(in oklab, var(--success) 35%, transparent)',
              color: 'var(--text-primary)'
            }}
          >
            <span>
              {isEnding
                ? 'Interview complete! Generating your personalized feedback report...'
                : 'Interview complete! Opening your evaluation report...'}
            </span>
            <button
              type="button"
              onClick={handleEndInterview}
              disabled={isPending}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold disabled:opacity-60"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-ink)'
              }}
            >
              {isEnding ? 'Generating...' : 'View Feedback Now'}
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left / Main Voice Stage */}
        <div className="space-y-5 lg:col-span-7">
          <div className="surface-card rounded-3xl p-6 sm:p-8">
            <VoiceOrb state={orbState} />

            {/* Current Question Display */}
            <div
              className="mt-6 rounded-2xl p-5"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  {currentQuestion?.isFollowUp ? 'Follow-up Question' : 'Current Question'}
                </span>

                {isSpeechSynthesisSupported && currentQuestion?.content && (
                  <button
                    type="button"
                    onClick={() => {
                      clearAutoListenTimer();
                      if (isSpeaking) {
                        stopSpeech();
                        if (isSpeechRecognitionSupported && !isPending && !shouldEnd) {
                          scheduleAutoListen(150);
                        }
                      } else {
                        if (isListening) {
                          abortListening();
                        }
                        speak(currentQuestion.content, language);
                      }
                    }}
                    disabled={isMuted}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-opacity disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-secondary)'
                    }}
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Stop Voice</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Replay</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <p className="text-base leading-relaxed font-medium sm:text-lg">
                {currentQuestion?.content || 'Preparing your question...'}
              </p>
            </div>

            {/* Voice + Text Answer Controls */}
            <form onSubmit={handleSubmitAnswer} className="mt-6 space-y-4">
              <div>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor={answerInputId} className="text-sm font-semibold">
                    {isSpeechRecognitionSupported
                      ? 'Live Speech Transcription (or edit manually)'
                      : 'Your Answer'}
                  </label>
                  <div className="flex items-center gap-2">
                    {isSpeechRecognitionSupported && (
                      <select
                        aria-label="Speech recognition accent"
                        value={speechLocale}
                        disabled={isListening || isPending}
                        onChange={(e) => setSpeechLocale(e.target.value)}
                        className="rounded-lg px-2 py-1 text-xs font-medium disabled:opacity-60"
                        style={{
                          backgroundColor: 'var(--bg-elevated)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-secondary)'
                        }}
                      >
                        <option value="en-IN">Mic: Indian English (en-IN)</option>
                        <option value="en-US">Mic: US English (en-US)</option>
                        <option value="en-GB">Mic: UK English (en-GB)</option>
                      </select>
                    )}
                    {isListening ? (
                      <span
                        className="inline-flex items-center gap-1.5 text-xs font-medium"
                        style={{ color: 'var(--voice-user)' }}
                      >
                        <span
                          className="h-2 w-2 rounded-full animate-pulse"
                          style={{ backgroundColor: 'var(--voice-user)' }}
                          aria-hidden="true"
                        />
                        Recording...
                      </span>
                    ) : (
                      isSpeechRecognitionSupported &&
                      !isSpeaking &&
                      !isPending &&
                      !shouldEnd && (
                        <button
                          type="button"
                          onClick={() => {
                            clearRecognitionError();
                            startListening();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition-colors"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-secondary)'
                          }}
                        >
                          <Mic className="h-3 w-3" aria-hidden="true" />
                          <span>Resume Mic</span>
                        </button>
                      )
                    )}
                  </div>
                </div>

                <textarea
                  id={answerInputId}
                  rows={4}
                  value={draftAnswer}
                  onFocus={() => {
                    if (isListening) {
                      stopListening();
                    }
                  }}
                  onChange={handleTextareaChange}
                  onKeyDown={handleTextareaKeyDown}
                  disabled={isPending || shouldEnd}
                  placeholder={
                    isSpeechRecognitionSupported
                      ? isSpeaking
                        ? 'Listening will start automatically when the AI finishes speaking...'
                        : 'Speak your answer now, or click here to type...'
                      : 'Type your answer here...'
                  }
                  className="w-full rounded-xl p-3.5 text-sm leading-relaxed transition-colors disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    border: `1.5px solid ${
                      isListening ? 'var(--voice-user)' : 'var(--border-subtle)'
                    }`,
                    color: 'var(--text-primary)'
                  }}
                />
                {interimTranscript && (
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
                    Listening live... click inside the box to edit, or click Send Answer when done.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleRetryAnswer}
                  disabled={isPending || shouldEnd || (!draftAnswer && !isListening)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-medium transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    color: 'var(--text-secondary)'
                  }}
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Retry</span>
                </button>

                <button
                  type="submit"
                  disabled={isPending || shouldEnd || !draftAnswer.trim()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-ink)'
                  }}
                >
                  {isThinking ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Evaluating...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>Send Answer</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right / Conversation History */}
        <div className="lg:col-span-5">
          <TranscriptPanel messages={messages} />
        </div>
      </div>
    </div>
  );
}
