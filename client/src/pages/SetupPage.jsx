import { useEffect, useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import StatusBanner from '../components/StatusBanner';
import { primeSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import {
  DIFFICULTY_LEVELS,
  INTERVIEW_CATEGORIES,
  useInterview
} from '../context/InterviewContext';

export default function SetupPage() {
  const navigate = useNavigate();
  const baseId = useId();
  const {
    category,
    setCategory,
    difficulty,
    setDifficulty,
    language,
    startInterview,
    backendHealth,
    refreshHealth,
    error,
    clearError
  } = useInterview();

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Configure Interview | VoicePrep';
    clearError();
    refreshHealth();
  }, [clearError, refreshHealth]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    primeSpeechSynthesis();
    setIsSubmitting(true);
    try {
      await startInterview({ category, difficulty, language });
      navigate('/interview');
    } catch {
      // Error state is already stored in InterviewContext
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="animate-page-enter mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="mb-8 space-y-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Configure Your Interview
        </h1>
        <p className="text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
          Choose a topic and difficulty level to start your live English voice mock session.
        </p>
      </div>

      <div className="mb-6 space-y-3">
        {backendHealth.checked && !backendHealth.ok && (
          <StatusBanner
            variant="warning"
            message="The backend server appears offline. Start the VoicePrep server before beginning your interview."
          />
        )}
        {backendHealth.checked && backendHealth.ok && !backendHealth.groqConfigured && (
          <StatusBanner
            variant="warning"
            message="Backend is running, but GROQ_API_KEY is not configured in server/.env."
          />
        )}
        <StatusBanner variant="error" message={error} onDismiss={clearError} />
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Category Selection */}
        <fieldset className="surface-card rounded-2xl p-6">
          <legend className="px-1 text-base font-semibold">
            Interview Category
          </legend>
          <p className="mt-1 mb-4 text-sm" style={{ color: 'var(--text-muted)' }}>
            Select the subject area for your mock interview.
          </p>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {INTERVIEW_CATEGORIES.map((item, idx) => {
              const inputId = `${baseId}-cat-${idx}`;
              const isSelected = category === item.value;
              return (
                <div key={item.value} className="relative">
                  <input
                    type="radio"
                    id={inputId}
                    name="category"
                    value={item.value}
                    checked={isSelected}
                    onChange={(e) => setCategory(e.target.value)}
                    className="peer visually-hidden"
                    disabled={isSubmitting}
                  />
                  <label
                    htmlFor={inputId}
                    className="flex h-full cursor-pointer flex-col justify-between gap-2 rounded-xl p-4 transition-all peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"
                    style={{
                      backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                      border: `1.5px solid ${
                        isSelected ? 'var(--accent)' : 'var(--border-subtle)'
                      }`,
                      outlineColor: 'var(--accent)'
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold">{item.value}</span>
                      {isSelected && (
                        <Check
                          className="h-4 w-4 shrink-0"
                          style={{ color: 'var(--accent)' }}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <span className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {item.description}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>

        {/* Difficulty Selection */}
        <fieldset className="surface-card rounded-2xl p-6">
          <legend className="px-1 text-base font-semibold">
            Difficulty Level
          </legend>
          <p className="mt-1 mb-4 text-sm" style={{ color: 'var(--text-muted)' }}>
            Controls the depth of technical questions and follow-ups.
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            {DIFFICULTY_LEVELS.map((item, idx) => {
              const inputId = `${baseId}-diff-${idx}`;
              const isSelected = difficulty === item.value;
              return (
                <div key={item.value} className="relative">
                  <input
                    type="radio"
                    id={inputId}
                    name="difficulty"
                    value={item.value}
                    checked={isSelected}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="peer visually-hidden"
                    disabled={isSubmitting}
                  />
                  <label
                    htmlFor={inputId}
                    className="flex h-full cursor-pointer flex-col gap-1.5 rounded-xl p-4 transition-all peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"
                    style={{
                      backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                      border: `1.5px solid ${
                        isSelected ? 'var(--accent)' : 'var(--border-subtle)'
                      }`,
                      outlineColor: 'var(--accent)'
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{item.value}</span>
                      {isSelected && (
                        <Check className="h-4 w-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                      )}
                    </div>
                    <span className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {item.description}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            Selected: <strong style={{ color: 'var(--text-primary)' }}>{category}</strong> ·{' '}
            <strong style={{ color: 'var(--text-primary)' }}>{difficulty}</strong> ·{' '}
            <strong style={{ color: 'var(--text-primary)' }}>{language}</strong>
          </p>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-7 py-3 text-sm font-semibold shadow-sm transition-opacity disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-ink)'
            }}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Starting Interview...</span>
              </>
            ) : (
              <>
                <span>Start Interview</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
