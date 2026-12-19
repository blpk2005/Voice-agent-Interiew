import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export default function StatusBanner({
  variant = 'error',
  message,
  onDismiss
}) {
  if (!message) return null;

  const isError = variant === 'error';
  const isWarning = variant === 'warning';
  const isSuccess = variant === 'success';

  const color = isError
    ? 'var(--danger)'
    : isWarning
      ? 'var(--warning)'
      : isSuccess
        ? 'var(--success)'
        : 'var(--accent)';

  const Icon = isError || isWarning ? AlertCircle : isSuccess ? CheckCircle2 : Info;

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className="flex items-start justify-between gap-3 rounded-xl px-4 py-3 text-sm"
      style={{
        backgroundColor: `color-mix(in oklab, ${color} 10%, var(--bg-surface))`,
        border: `1px solid color-mix(in oklab, ${color} 35%, transparent)`,
        color: 'var(--text-primary)'
      }}
    >
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />
        <p className="leading-relaxed">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-opacity hover:opacity-75"
          aria-label="Dismiss message"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
