export default function ScoreBarChart({ scores }) {
  const items = [
    {
      label: 'Overall Performance',
      value: scores.overallScore ?? 0,
      color: 'var(--accent)'
    },
    {
      label: 'Technical Accuracy',
      value: scores.technicalScore ?? 0,
      color: 'var(--voice-ai)'
    },
    {
      label: 'Communication Clarity',
      value: scores.communicationScore ?? 0,
      color: 'var(--voice-user)'
    }
  ];

  return (
    <div className="space-y-4">
      {items.map((item) => {
        const clamped = Math.max(0, Math.min(100, Math.round(Number(item.value) || 0)));
        return (
          <div key={item.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                {item.label}
              </span>
              <span className="font-semibold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                {clamped}%
              </span>
            </div>
            <div
              className="h-3 w-full overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--bg-elevated)' }}
              role="progressbar"
              aria-label={item.label}
              aria-valuenow={clamped}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full transition-[width] duration-700 ease-out"
                style={{
                  width: `${clamped}%`,
                  backgroundColor: item.color
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
