import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  RotateCcw
} from 'lucide-react';
import ScoreBarChart from '../components/ScoreBarChart';
import ScoreRing from '../components/ScoreRing';
import TranscriptPanel from '../components/TranscriptPanel';
import { useInterview } from '../context/InterviewContext';

export default function FeedbackPage() {
  const navigate = useNavigate();
  const {
    evaluation,
    category,
    difficulty,
    language,
    questionNumber,
    messages,
    resetInterview
  } = useInterview();

  const [showTranscript, setShowTranscript] = useState(false);

  useEffect(() => {
    document.title = 'Interview Feedback | VoicePrep';
  }, []);

  const handlePracticeAgain = () => {
    resetInterview();
    navigate('/setup');
  };

  if (!evaluation) {
    return (
      <div className="animate-page-enter mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="surface-card space-y-4 rounded-2xl p-8">
          <h1 className="text-2xl font-bold tracking-tight">No Evaluation Report Available</h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Complete a mock interview session and click &ldquo;End Interview&rdquo; to generate
            your personalized feedback report.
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
              Start a New Interview
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-page-enter mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-12">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span
              className="rounded-full px-2.5 py-0.5"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent)'
              }}
            >
              {category}
            </span>
            <span
              className="rounded-full px-2.5 py-0.5"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)'
              }}
            >
              {difficulty}
            </span>
            <span
              className="rounded-full px-2.5 py-0.5"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)'
              }}
            >
              {language} · {questionNumber} {questionNumber === 1 ? 'question' : 'questions'}
            </span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Interview Performance Report
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handlePracticeAgain}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm transition-opacity hover:opacity-90"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-ink)'
            }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Practice Again</span>
          </button>

          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)'
            }}
          >
            <span>Home</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Scores Overview */}
      <section className="grid gap-6 lg:grid-cols-12" aria-labelledby="scores-heading">
        <h2 id="scores-heading" className="visually-hidden">
          Score Breakdown
        </h2>

        <div className="surface-card flex items-center justify-center rounded-2xl p-6 lg:col-span-4">
          <ScoreRing score={evaluation.overallScore} label="Overall Score" />
        </div>

        <div className="surface-card flex flex-col justify-between gap-6 rounded-2xl p-6 lg:col-span-8">
          <div className="grid gap-4 sm:grid-cols-3">
            <div
              className="rounded-xl p-4"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Overall Score
              </span>
              <p className="mt-1 text-2xl font-bold tabular-nums">{evaluation.overallScore}/100</p>
            </div>
            <div
              className="rounded-xl p-4"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Technical Score
              </span>
              <p className="mt-1 text-2xl font-bold tabular-nums">{evaluation.technicalScore}/100</p>
            </div>
            <div
              className="rounded-xl p-4"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                Communication Score
              </span>
              <p className="mt-1 text-2xl font-bold tabular-nums">{evaluation.communicationScore}/100</p>
            </div>
          </div>

          <ScoreBarChart scores={evaluation} />
        </div>
      </section>

      {/* Final AI Feedback Summary */}
      <section className="surface-card mt-6 rounded-2xl p-6" aria-labelledby="summary-heading">
        <h2 id="summary-heading" className="mb-2 text-base font-semibold">
          Final AI Feedback
        </h2>
        <p className="text-sm leading-relaxed sm:text-base" style={{ color: 'var(--text-secondary)' }}>
          {evaluation.summary}
        </p>
      </section>

      {/* Strengths, Weaknesses, Suggestions */}
      <section className="mt-6 grid gap-6 md:grid-cols-3" aria-labelledby="insights-heading">
        <h2 id="insights-heading" className="visually-hidden">
          Detailed Feedback Insights
        </h2>

        <article className="surface-card rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" style={{ color: 'var(--success)' }} aria-hidden="true" />
            <h3 className="text-base font-semibold">Strengths</h3>
          </div>
          {evaluation.strengths?.length ? (
            <ul className="space-y-2.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {evaluation.strengths.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: 'var(--success)' }}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              No specific strengths recorded in this session.
            </p>
          )}
        </article>

        <article className="surface-card rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" style={{ color: 'var(--warning)' }} aria-hidden="true" />
            <h3 className="text-base font-semibold">Weaknesses</h3>
          </div>
          {evaluation.weaknesses?.length ? (
            <ul className="space-y-2.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {evaluation.weaknesses.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: 'var(--warning)' }}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              No major weaknesses highlighted.
            </p>
          )}
        </article>

        <article className="surface-card rounded-2xl p-6">
          <div className="mb-4 flex items-center gap-2">
            <Lightbulb className="h-5 w-5" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            <h3 className="text-base font-semibold">Improvement Suggestions</h3>
          </div>
          {evaluation.suggestions?.length ? (
            <ul className="space-y-2.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {evaluation.suggestions.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: 'var(--accent)' }}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Keep practicing regularly to build consistency.
            </p>
          )}
        </article>
      </section>

      {/* Expandable Session Transcript */}
      {messages.length > 0 && (
        <section className="mt-8">
          <button
            type="button"
            onClick={() => setShowTranscript((prev) => !prev)}
            aria-expanded={showTranscript}
            className="surface-card inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
          >
            {showTranscript ? (
              <>
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
                <span>Hide Session Transcript</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                <span>View Session Transcript ({messages.length} turns)</span>
              </>
            )}
          </button>

          {showTranscript && (
            <div className="mt-4">
              <TranscriptPanel messages={messages} />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
