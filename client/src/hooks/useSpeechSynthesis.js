import { useCallback, useEffect, useRef, useState } from 'react';
import { synthesizeSpeechAudio } from '../services/api';

const NOVELTY_VOICE_PATTERN =
  /albert|bad news|bahh|bells|boing|bubbles|cellos|wobble|fred|good news|jester|junior|kathy|organ|superstar|trinoids|whisper|zarvox/i;

const PREFERRED_LOCAL_ENGLISH =
  /samantha|rishi|daniel|karen|alex|ava|allison|moira|tessa|serena|siri/i;

// 1-sample silent PCM WAV to unlock HTMLAudioElement inside synchronous user clicks
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

const sharedAudio = typeof Audio !== 'undefined' ? new Audio() : null;

function pickVoice(voices, _language, preferredVoiceURI) {
  if (!voices.length) return null;

  if (preferredVoiceURI) {
    const chosen = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (chosen) return chosen;
  }

  const nonNoveltyLocal = voices.filter(
    (v) => v.localService && !NOVELTY_VOICE_PATTERN.test(v.name)
  );

  return (
    nonNoveltyLocal.find(
      (v) => v.lang.toLowerCase().startsWith('en') && PREFERRED_LOCAL_ENGLISH.test(v.name)
    ) ||
    nonNoveltyLocal.find((v) => v.lang.toLowerCase() === 'en-us' && v.default) ||
    nonNoveltyLocal.find((v) => v.lang.toLowerCase().startsWith('en-us')) ||
    nonNoveltyLocal.find((v) => v.lang.toLowerCase().startsWith('en')) ||
    voices.find((v) => v.default && v.lang.toLowerCase().startsWith('en')) ||
    null
  );
}

/**
 * Unlocks HTMLAudioElement and browser SpeechSynthesis inside a synchronous
 * user click/tap gesture before async API calls run.
 */
export function primeSpeechSynthesis() {
  if (sharedAudio && sharedAudio.paused && !sharedAudio.currentSrc) {
    try {
      sharedAudio.src = SILENT_WAV_DATA_URI;
      const playPromise = sharedAudio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    } catch {
      // Ignore audio priming errors
    }
  }

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.resume();
    } catch {
      // Ignore SpeechSynthesis resume errors
    }
  }
}

export function useSpeechSynthesis({ onSpeakingChange, onSpeechEnd } = {}) {
  const isBrowserSpeechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  const isSupported = Boolean(sharedAudio) || isBrowserSpeechSupported;

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [speechError, setSpeechError] = useState(null);
  const [availableVoices, setAvailableVoices] = useState([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');

  const speechSequenceRef = useRef(0);
  const voicesRef = useRef([]);
  const activeUtteranceRef = useRef(null);
  const activeObjectUrlRef = useRef(null);
  const speakTimerRef = useRef(null);
  const watchdogTimerRef = useRef(null);
  const lastCancelAtRef = useRef(0);
  const onSpeakingChangeRef = useRef(onSpeakingChange);
  const onSpeechEndRef = useRef(onSpeechEnd);

  useEffect(() => {
    onSpeakingChangeRef.current = onSpeakingChange;
  }, [onSpeakingChange]);

  useEffect(() => {
    onSpeechEndRef.current = onSpeechEnd;
  }, [onSpeechEnd]);

  const updateSpeaking = useCallback((next) => {
    setIsSpeaking(next);
    onSpeakingChangeRef.current?.(next);
  }, []);

  const clearTimers = useCallback(() => {
    if (speakTimerRef.current !== null) {
      clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    if (watchdogTimerRef.current !== null) {
      clearTimeout(watchdogTimerRef.current);
      watchdogTimerRef.current = null;
    }
  }, []);

  const cleanupAudioElement = useCallback(() => {
    if (sharedAudio) {
      sharedAudio.onplay = null;
      sharedAudio.onended = null;
      sharedAudio.onerror = null;
      try {
        sharedAudio.pause();
      } catch {
        // Ignore pause errors
      }
    }
    if (activeObjectUrlRef.current) {
      URL.revokeObjectURL(activeObjectUrlRef.current);
      activeObjectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!isBrowserSpeechSupported) return undefined;

    const loadVoices = () => {
      const loaded = window.speechSynthesis.getVoices();
      if (loaded.length) {
        voicesRef.current = loaded;
        setAvailableVoices(
          loaded.filter((v) => !NOVELTY_VOICE_PATTERN.test(v.name))
        );
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);

    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      clearTimers();
      speechSequenceRef.current += 1;
      cleanupAudioElement();
      if (activeUtteranceRef.current) {
        activeUtteranceRef.current = null;
        lastCancelAtRef.current = Date.now();
        window.speechSynthesis.cancel();
      }
    };
  }, [cleanupAudioElement, clearTimers, isBrowserSpeechSupported]);

  const stop = useCallback(() => {
    clearTimers();
    speechSequenceRef.current += 1;
    activeUtteranceRef.current = null;
    cleanupAudioElement();

    if (
      isBrowserSpeechSupported &&
      (window.speechSynthesis.speaking || window.speechSynthesis.pending)
    ) {
      lastCancelAtRef.current = Date.now();
      window.speechSynthesis.cancel();
    }
    updateSpeaking(false);
  }, [cleanupAudioElement, clearTimers, isBrowserSpeechSupported, updateSpeaking]);

  const speakWithBrowserFallback = useCallback(
    (text, language, currentSequence) => {
      if (!isBrowserSpeechSupported) {
        updateSpeaking(false);
        setSpeechError('Speech synthesis is unavailable in this browser.');
        return;
      }

      const wasBusy =
        window.speechSynthesis.speaking || window.speechSynthesis.pending;
      if (wasBusy) {
        lastCancelAtRef.current = Date.now();
        window.speechSynthesis.cancel();
      }

      const startUtterance = (allowVoiceSelection = true) => {
        if (speechSequenceRef.current !== currentSequence) return;

        const freshVoices = window.speechSynthesis.getVoices();
        if (freshVoices.length) {
          voicesRef.current = freshVoices;
        }

        const utterance = new SpeechSynthesisUtterance(text.trim());
        utterance.lang = 'en-US';
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        if (allowVoiceSelection) {
          const selectedVoice = pickVoice(
            voicesRef.current,
            language,
            selectedVoiceURI
          );
          if (selectedVoice) {
            utterance.voice = selectedVoice;
          }
        }

        let started = false;
        activeUtteranceRef.current = utterance;

        utterance.onstart = () => {
          if (speechSequenceRef.current !== currentSequence) return;
          started = true;
          clearTimers();
          updateSpeaking(true);
        };

        utterance.onend = () => {
          if (speechSequenceRef.current === currentSequence) {
            clearTimers();
            activeUtteranceRef.current = null;
            updateSpeaking(false);
            onSpeechEndRef.current?.();
          }
        };

        utterance.onerror = (event) => {
          if (speechSequenceRef.current !== currentSequence) return;
          clearTimers();
          activeUtteranceRef.current = null;
          updateSpeaking(false);

          const code = event?.error;
          if (code === 'canceled' || code === 'interrupted') {
            return;
          }
          if (code === 'not-allowed') {
            setSpeechError(
              'Browser blocked automatic audio playback. Click Replay to hear the AI interviewer.'
            );
            return;
          }
          if (allowVoiceSelection && utterance.voice) {
            startUtterance(false);
            return;
          }
          setSpeechError(
            `Browser speech playback failed (${code || 'unknown error'}). Click Replay to retry.`
          );
        };

        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }

        window.speechSynthesis.speak(utterance);

        watchdogTimerRef.current = setTimeout(() => {
          watchdogTimerRef.current = null;
          if (speechSequenceRef.current !== currentSequence || started) return;

          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }

          if (!window.speechSynthesis.speaking) {
            if (allowVoiceSelection && utterance.voice) {
              window.speechSynthesis.cancel();
              startUtterance(false);
              return;
            }
            activeUtteranceRef.current = null;
            updateSpeaking(false);
            setSpeechError(
              'Browser did not start voice audio automatically. Click Replay on the question card to hear the interviewer.'
            );
          }
        }, 1200);
      };

      const recentlyCancelled = Date.now() - lastCancelAtRef.current < 80;
      if (wasBusy || recentlyCancelled) {
        speakTimerRef.current = setTimeout(() => {
          speakTimerRef.current = null;
          startUtterance(true);
        }, 70);
      } else {
        startUtterance(true);
      }
    },
    [clearTimers, isBrowserSpeechSupported, selectedVoiceURI, updateSpeaking]
  );

  const speak = useCallback(
    (text, language = 'English') => {
      if (!isSupported || isMuted || !text?.trim()) {
        return false;
      }

      clearTimers();
      setSpeechError(null);
      cleanupAudioElement();

      speechSequenceRef.current += 1;
      const currentSequence = speechSequenceRef.current;

      // If user explicitly chose a custom browser voice or audio element is unavailable, use browser SpeechSynthesis
      if (selectedVoiceURI || !sharedAudio) {
        speakWithBrowserFallback(text, language, currentSequence);
        return true;
      }

      // Cancel any prior browser SpeechSynthesis before playing audio stream
      if (
        isBrowserSpeechSupported &&
        (window.speechSynthesis.speaking || window.speechSynthesis.pending)
      ) {
        lastCancelAtRef.current = Date.now();
        window.speechSynthesis.cancel();
      }

      (async () => {
        try {
          const blob = await synthesizeSpeechAudio({
            text: text.trim(),
            language
          });

          if (speechSequenceRef.current !== currentSequence) return;

          const objectUrl = URL.createObjectURL(blob);
          activeObjectUrlRef.current = objectUrl;

          sharedAudio.onplay = () => {
            if (speechSequenceRef.current === currentSequence) {
              updateSpeaking(true);
            }
          };

          sharedAudio.onended = () => {
            if (speechSequenceRef.current === currentSequence) {
              cleanupAudioElement();
              updateSpeaking(false);
              onSpeechEndRef.current?.();
            }
          };

          sharedAudio.onerror = () => {
            if (speechSequenceRef.current === currentSequence) {
              cleanupAudioElement();
              updateSpeaking(false);
              speakWithBrowserFallback(text, language, currentSequence);
            }
          };

          sharedAudio.src = objectUrl;
          await sharedAudio.play();
        } catch (err) {
          if (speechSequenceRef.current !== currentSequence) return;

          if (err?.name === 'NotAllowedError') {
            cleanupAudioElement();
            updateSpeaking(false);
            setSpeechError(
              'Browser blocked automatic audio playback. Click Replay on the question card to hear the interviewer.'
            );
            return;
          }

          // Fall back to browser SpeechSynthesis if server TTS is unavailable
          cleanupAudioElement();
          speakWithBrowserFallback(text, language, currentSequence);
        }
      })();

      return true;
    },
    [
      cleanupAudioElement,
      clearTimers,
      isBrowserSpeechSupported,
      isMuted,
      isSupported,
      selectedVoiceURI,
      speakWithBrowserFallback,
      updateSpeaking
    ]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        stop();
      }
      return next;
    });
  }, [stop]);

  return {
    isSupported,
    isSpeaking,
    isMuted,
    speechError,
    availableVoices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    clearSpeechError: () => setSpeechError(null),
    speak,
    stop,
    toggleMute
  };
}
