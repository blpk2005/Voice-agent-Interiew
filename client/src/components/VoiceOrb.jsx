import { Loader2, Mic, Sparkles, Volume2 } from 'lucide-react';

/**
 * ChatGPT-voice-inspired animated orb reflecting current conversational state.
 */
export default function VoiceOrb({ state = 'idle' }) {
  const isAiSpeaking = state === 'ai-speaking';
  const isUserSpeaking = state === 'user-speaking';
  const isThinking = state === 'thinking';

  const ringColor = isUserSpeaking
    ? 'var(--voice-user)'
    : isAiSpeaking || isThinking
      ? 'var(--voice-ai)'
      : 'var(--border-strong)';

  const label = isAiSpeaking
    ? 'AI Interviewer Speaking'
    : isUserSpeaking
      ? 'Listening to Your Answer'
      : isThinking
        ? 'AI Evaluating & Preparing Next Question'
        : 'Ready for Your Response';

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-2">
      <div className="relative flex h-40 w-40 items-center justify-center sm:h-44 sm:w-44">
        {/* Outer reactive halo */}
        {(isAiSpeaking || isUserSpeaking) && (
          <span
            aria-hidden="true"
            className="animate-orb-pulse absolute inset-0 rounded-full"
            style={{
              background: `radial-gradient(circle, color-mix(in oklab, ${ringColor} 28%, transparent) 0%, transparent 72%)`
            }}
          />
        )}

        {/* Rotating subtle orbital ring while thinking */}
        {isThinking && (
          <span
            aria-hidden="true"
            className="animate-spin-slow absolute inset-2 rounded-full border-2 border-dashed"
            style={{ borderColor: 'var(--voice-ai)' }}
          />
        )}

        {/* Inner core sphere */}
        <div
          className={`relative flex h-28 w-28 items-center justify-center rounded-full shadow-lg transition-all duration-300 sm:h-32 sm:w-32 ${
            isAiSpeaking || isUserSpeaking ? 'animate-orb-breathe' : ''
          }`}
          style={{
            background: isUserSpeaking
              ? 'radial-gradient(circle at 30% 30%, #34d399, #059669)'
              : isAiSpeaking
                ? 'radial-gradient(circle at 30% 30%, #818cf8, #4f46e5)'
                : isThinking
                  ? 'radial-gradient(circle at 30% 30%, #6366f1, #312e81)'
                  : 'var(--bg-elevated)',
            border: `2px solid ${ringColor}`,
            color:
              isUserSpeaking || isAiSpeaking || isThinking
                ? '#ffffff'
                : 'var(--text-secondary)'
          }}
        >
          {isThinking ? (
            <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
          ) : isAiSpeaking || isUserSpeaking ? (
            <div className="flex h-8 items-center gap-1.5" aria-hidden="true">
              {[0, 120, 240, 80, 180].map((delay, idx) => (
                <span
                  key={idx}
                  className="animate-eq-bar w-1.5 rounded-full bg-white"
                  style={{
                    height: idx === 2 ? '28px' : idx === 1 || idx === 3 ? '22px' : '14px',
                    animationDelay: `${delay}ms`
                  }}
                />
              ))}
            </div>
          ) : (
            <Sparkles className="h-7 w-7" aria-hidden="true" />
          )}
        </div>
      </div>

      {/* Accessible status pill (never color-only) */}
      <div
        className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium tracking-wide"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          border: `1px solid ${isAiSpeaking || isUserSpeaking ? ringColor : 'var(--border-subtle)'}`,
          color: 'var(--text-primary)'
        }}
        role="status"
        aria-live="polite"
      >
        {isAiSpeaking ? (
          <Volume2 className="h-3.5 w-3.5" style={{ color: 'var(--voice-ai)' }} aria-hidden="true" />
        ) : isUserSpeaking ? (
          <Mic className="h-3.5 w-3.5" style={{ color: 'var(--voice-user)' }} aria-hidden="true" />
        ) : isThinking ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: 'var(--voice-ai)' }} aria-hidden="true" />
        ) : (
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: 'var(--text-muted)' }}
            aria-hidden="true"
          />
        )}
        <span>{label}</span>
      </div>
    </div>
  );
}
