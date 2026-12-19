function getScoreMeta(score) {
  if (score >= 80) return { label: 'Strong', color: 'var(--success)' };
  if (score >= 60) return { label: 'Good', color: 'var(--voice-ai)' };
  if (score >= 40) return { label: 'Developing', color: 'var(--warning)' };
  return { label: 'Needs Practice', color: 'var(--danger)' };
}

export default function ScoreRing({ score = 0, label = 'Overall Score' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const meta = getScoreMeta(clamped);

  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className="relative flex h-36 w-36 items-center justify-center">
        <svg
          className="h-36 w-36 -rotate-90"
          viewBox="0 0 132 132"
          role="img"
          aria-label={`${label}: ${clamped} out of 100 (${meta.label})`}
        >
          <circle
            cx="66"
            cy="66"
            r={radius}
            fill="none"
            stroke="var(--bg-subtle)"
            strokeWidth="10"
          />
          <circle
            cx="66"
            cy="66"
            r={radius}
            fill="none"
            stroke={meta.color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold tabular-nums tracking-tight">
            {clamped}
          </span>
          <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            / 100
          </span>
        </div>
      </div>

      <div className="flex flex-col items-center gap-1 text-center">
        <span className="text-sm font-semibold">{label}</span>
        <span
          className="rounded-full px-2.5 py-0.5 text-xs font-medium"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            color: meta.color
          }}
        >
          {meta.label}
        </span>
      </div>
    </div>
  );
}
