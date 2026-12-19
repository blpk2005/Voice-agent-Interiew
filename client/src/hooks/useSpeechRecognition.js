import { useCallback, useEffect, useRef, useState } from 'react';

function getRecognitionConstructor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function mapRecognitionError(errorCode) {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Microphone permission denied. Please allow microphone access in your browser or use the text box below.';
    case 'audio-capture':
      return 'No microphone was detected. Connect a microphone or type your answer below.';
    case 'network':
      return 'Speech recognition hit a network error. You can retry or type your answer below.';
    case 'no-speech':
      return 'No speech was detected. Try speaking clearly or retry.';
    case 'aborted':
      return null;
    default:
      return 'Speech recognition could not continue. You can retry or type your answer below.';
  }
}

export function useSpeechRecognition({
  recognitionLocale = 'en-IN',
  onListeningChange
} = {}) {
  const RecognitionClass = getRecognitionConstructor();
  const isSupported = Boolean(RecognitionClass);
  const activeLocale = recognitionLocale || 'en-IN';

  const [isListening, setIsListening] = useState(false);
  const [finalTranscript, setFinalTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [recognitionError, setRecognitionError] = useState(null);

  const recognitionRef = useRef(null);
  const isListeningRef = useRef(false);

  const updateListeningState = useCallback(
    (next) => {
      isListeningRef.current = next;
      setIsListening(next);
      onListeningChange?.(next);
    },
    [onListeningChange]
  );

  const stopListening = useCallback(() => {
    const instance = recognitionRef.current;
    if (instance) {
      try {
        instance.stop();
      } catch {
        // Ignore stop errors if recognition already ended
      }
    }
    updateListeningState(false);
    setInterimTranscript('');
  }, [updateListeningState]);

  const abortListening = useCallback(() => {
    const instance = recognitionRef.current;
    if (instance) {
      try {
        instance.abort();
      } catch {
        // Ignore abort errors
      }
    }
    updateListeningState(false);
    setInterimTranscript('');
  }, [updateListeningState]);

  const startListening = useCallback(() => {
    const Ctor = getRecognitionConstructor();
    if (!Ctor) {
      setRecognitionError(
        'Voice input is not supported in this browser. Please type your answer below.'
      );
      return false;
    }

    if (isListeningRef.current) {
      return true;
    }

    setRecognitionError(null);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore stale instance cleanup
      }
    }

    const recognition = new Ctor();
    recognition.lang = activeLocale;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      updateListeningState(true);
    };

    recognition.onresult = (event) => {
      let finalized = '';
      let interim = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const piece = result[0]?.transcript || '';
        if (result.isFinal) {
          finalized += `${piece} `;
        } else {
          interim += piece;
        }
      }

      if (finalized.trim()) {
        setFinalTranscript((prev) => {
          const base = prev.trim();
          const addition = finalized.trim();
          return base ? `${base} ${addition}` : addition;
        });
      }
      setInterimTranscript(interim.trim());
    };

    recognition.onerror = (event) => {
      const friendlyMessage = mapRecognitionError(event.error);
      if (friendlyMessage) {
        setRecognitionError(friendlyMessage);
      }
      if (event.error !== 'no-speech') {
        updateListeningState(false);
        setInterimTranscript('');
      }
    };

    recognition.onend = () => {
      updateListeningState(false);
      setInterimTranscript('');
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      return true;
    } catch {
      setRecognitionError(
        'Unable to start microphone capture. Check browser permissions or type your answer.'
      );
      updateListeningState(false);
      return false;
    }
  }, [activeLocale, updateListeningState]);

  const resetTranscript = useCallback(() => {
    setFinalTranscript('');
    setInterimTranscript('');
    setRecognitionError(null);
  }, []);

  const setTranscriptManually = useCallback((value) => {
    setFinalTranscript(value);
    setInterimTranscript('');
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount cleanup errors
        }
      }
    };
  }, []);

  const transcript = [finalTranscript.trim(), interimTranscript.trim()]
    .filter(Boolean)
    .join(' ');

  return {
    isSupported,
    isListening,
    activeLocale,
    transcript,
    interimTranscript,
    recognitionError,
    clearRecognitionError: () => setRecognitionError(null),
    startListening,
    stopListening,
    abortListening,
    resetTranscript,
    setTranscriptManually
  };
}
