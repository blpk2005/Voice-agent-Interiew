import { useEffect, useRef } from 'react';
import { Bot, MessageSquareText, User } from 'lucide-react';

export default function TranscriptPanel({ messages, emptyText = 'Your interview transcript will appear here.' }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length]);

  return (
    <div className="surface-card flex h-full flex-col rounded-2xl">
      <div
        className="flex items-center justify-between px-4 py-3"
        style={{ borderBottom: '1px solid var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2 text-sm font-semibold">
          <MessageSquareText className="h-4 w-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          <span>Conversation History</span>
        </div>
        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          {messages.length} {messages.length === 1 ? 'turn' : 'turns'}
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4 max-h-[420px] lg:max-h-[520px]">
        {messages.length === 0 ? (
          <p className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            {emptyText}
          </p>
        ) : (
          <ul className="space-y-3">
            {messages.map((msg) => {
              const isInterviewer = msg.role === 'interviewer';
              return (
                <li
                  key={msg.id}
                  className={`flex flex-col gap-1.5 rounded-xl p-3.5 text-sm leading-relaxed ${
                    isInterviewer ? '' : 'ml-4'
                  }`}
                  style={{
                    backgroundColor: isInterviewer
                      ? 'var(--bg-elevated)'
                      : 'var(--accent-soft)',
                    border: `1px solid ${
                      isInterviewer ? 'var(--border-subtle)' : 'color-mix(in oklab, var(--accent) 28%, transparent)'
                    }`
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      {isInterviewer ? (
                        <>
                          <Bot className="h-3.5 w-3.5" style={{ color: 'var(--voice-ai)' }} aria-hidden="true" />
                          <span>VoicePrep AI</span>
                        </>
                      ) : (
                        <>
                          <User className="h-3.5 w-3.5" style={{ color: 'var(--voice-user)' }} aria-hidden="true" />
                          <span>You</span>
                        </>
                      )}
                    </span>
                    {msg.isFollowUp && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-muted)'
                        }}
                      >
                        Follow-up
                      </span>
                    )}
                  </div>
                  <p style={{ color: 'var(--text-primary)' }}>{msg.content}</p>
                </li>
              );
            })}
          </ul>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
