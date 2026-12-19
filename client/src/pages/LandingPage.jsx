import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BrainCircuit,
  Briefcase,
  CheckCircle2,
  LineChart,
  Mic,
  Sparkles
} from 'lucide-react';
import { useInterview } from '../context/InterviewContext';

const FEATURES = [
  {
    icon: BrainCircuit,
    title: 'AI-powered interviews',
    description:
      'Realistic mock interviews with adaptive questions and contextual follow-ups based on how you respond.'
  },
  {
    icon: Mic,
    title: 'Real-time voice conversations',
    description:
      'Speak your answers naturally with live speech-to-text transcription and spoken AI interviewer prompts.'
  },
  {
    icon: LineChart,
    title: 'Personalized feedback',
    description:
      'Receive structured technical and communication scores, strengths, gaps, and actionable next steps.'
  },
  {
    icon: Briefcase,
    title: 'Technical and HR preparation',
    description:
      'Practice Python, JavaScript, MERN Stack, SQL, Data Structures & Algorithms, and HR behavioral rounds.'
  }
];

export default function LandingPage() {
  const { sessionId } = useInterview();

  useEffect(() => {
    document.title = 'VoicePrep — Practice Interviews. Speak with Confidence.';
  }, []);

  return (
    <div className="animate-page-enter mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-20">
      {/* Hero Section */}
      <section className="grid items-center gap-12 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div
            className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--accent-soft)',
              color: 'var(--accent)'
            }}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AI Voice Interview Preparation</span>
          </div>

          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl leading-[1.1]">
            Practice Interviews. Speak with Confidence.
          </h1>

          <p
            className="max-w-xl text-base leading-relaxed sm:text-lg"
            style={{ color: 'var(--text-secondary)' }}
          >
            Simulate real technical and HR interviews through natural voice conversations.
            VoicePrep listens to your answers, asks smart follow-ups, and delivers structured
            performance feedback in seconds.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/setup"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold shadow-sm transition-transform hover:-translate-y-0.5"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-ink)'
              }}
            >
              <span>Start Interview</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            {sessionId && (
              <Link
                to="/interview"
                className="inline-flex min-h-12 items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)'
                }}
              >
                <span>Resume Active Session</span>
              </Link>
            )}
          </div>

          <ul
            className="flex flex-wrap gap-x-6 gap-y-2 pt-3 text-xs font-medium sm:text-sm"
            style={{ color: 'var(--text-muted)' }}
          >
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" style={{ color: 'var(--success)' }} aria-hidden="true" />
              <span>Indian English voice support</span>
            </li>
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" style={{ color: 'var(--success)' }} aria-hidden="true" />
              <span>Voice + text fallback</span>
            </li>
            <li className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" style={{ color: 'var(--success)' }} aria-hidden="true" />
              <span>Grounded evaluation reports</span>
            </li>
          </ul>
        </div>

        {/* Minimalist Voice Studio Preview Card */}
        <div className="lg:col-span-5">
          <div className="surface-card relative overflow-hidden rounded-3xl p-6 shadow-sm sm:p-8">
            <div className="flex items-center justify-between text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              <span>Mock Session Preview</span>
              <span
                className="rounded-full px-2.5 py-1"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)'
                }}
              >
                Python · Intermediate
              </span>
            </div>

            <div className="my-8 flex flex-col items-center gap-4">
              <div className="relative flex h-28 w-28 items-center justify-center rounded-full"
                style={{
                  background: 'radial-gradient(circle at 30% 30%, #818cf8, #4f46e5)',
                  boxShadow: '0 0 0 12px var(--accent-soft)'
                }}
                aria-hidden="true"
              >
                <div className="flex h-7 items-center gap-1.5">
                  {[12, 22, 28, 20, 14].map((h, i) => (
                    <span
                      key={i}
                      className="w-1.5 rounded-full bg-white/95"
                      style={{ height: `${h}px` }}
                    />
                  ))}
                </div>
              </div>
              <span className="text-xs font-medium" style={{ color: 'var(--accent)' }}>
                AI Interviewer Speaking
              </span>
            </div>

            <div className="space-y-3">
              <div
                className="rounded-2xl p-4 text-sm leading-relaxed"
                style={{
                  backgroundColor: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)'
                }}
              >
                &ldquo;Walk me through how Python decorators work, and when you would use{' '}
                <code>functools.wraps</code>.&rdquo;
              </div>
              <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                <span>Contextual follow-up ready</span>
                <span>0–100 Scored Report</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section className="mt-20 space-y-8" aria-labelledby="features-heading">
        <div className="max-w-2xl space-y-2">
          <h2 id="features-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
            Built for realistic interview practice
          </h2>
          <p className="text-sm sm:text-base" style={{ color: 'var(--text-secondary)' }}>
            Everything you need to sharpen your technical explanations and vocal delivery.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className="surface-card flex flex-col gap-4 rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)'
                  }}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold">{feature.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {feature.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
