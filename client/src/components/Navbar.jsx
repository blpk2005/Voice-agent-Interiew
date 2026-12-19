import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useInterview } from '../context/InterviewContext';

function getSystemDark() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function getStoredScheme() {
  try {
    const val = localStorage.getItem('color-scheme');
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

export function VoicePrepLogo() {
  return (
    <span className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-base">
      <span
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg"
        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }}
        aria-hidden="true"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3v18" />
          <path d="M8 7v10" />
          <path d="M16 7v10" />
          <path d="M4 10v4" />
          <path d="M20 10v4" />
        </svg>
      </span>
      <span>VoicePrep</span>
    </span>
  );
}

export default function Navbar() {
  const { pathname } = useLocation();
  const { backendHealth, refreshHealth, sessionId, evaluation } = useInterview();

  const [storedScheme, setStoredScheme] = useState(() => getStoredScheme());
  const [systemDark, setSystemDark] = useState(() => getSystemDark());

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onMediaChange = (e) => setSystemDark(e.matches);
    const onStorage = (e) => {
      if (e.key === 'color-scheme') {
        setStoredScheme(e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : null);
      }
    };
    mql.addEventListener('change', onMediaChange);
    window.addEventListener('storage', onStorage);
    return () => {
      mql.removeEventListener('change', onMediaChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const effectiveDark = storedScheme ? storedScheme === 'dark' : systemDark;

  const handleToggleTheme = () => {
    const target = effectiveDark ? 'light' : 'dark';
    const meta = document.querySelector('meta[name="color-scheme"]');

    if (target === (systemDark ? 'dark' : 'light')) {
      try {
        localStorage.removeItem('color-scheme');
      } catch {
        // Ignore storage errors
      }
      setStoredScheme(null);
      if (meta) meta.content = 'light dark';
    } else {
      try {
        localStorage.setItem('color-scheme', target);
      } catch {
        // Ignore storage errors
      }
      setStoredScheme(target);
      if (meta) meta.content = target;
    }
  };

  return (
    <header
      className="sticky top-0 z-30 backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in oklab, var(--bg-canvas) 82%, transparent)',
        borderBottom: '1px solid var(--border-subtle)'
      }}
    >
      <a
        href="#main-content"
        className="skip-link rounded-md px-3 py-2 text-sm font-medium focus:fixed focus:top-3 focus:left-3 focus:z-50"
        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-ink)' }}
      >
        Skip to main content
      </a>

      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          to="/"
          className="rounded-lg py-1 pr-2 transition-opacity hover:opacity-85"
          aria-label="VoicePrep home"
        >
          <VoicePrepLogo />
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
          <Link
            to="/"
            className="rounded-lg px-3 py-2 text-sm font-medium transition-colors"
            style={{
              color: pathname === '/' ? 'var(--text-primary)' : 'var(--text-muted)',
              backgroundColor: pathname === '/' ? 'var(--bg-elevated)' : 'transparent'
            }}
          >
            Home
          </Link>
          <Link
            to="/setup"
            className="rounded-lg px-3 py-2 text-sm font-medium transition-colors"
            style={{
              color: pathname === '/setup' ? 'var(--text-primary)' : 'var(--text-muted)',
              backgroundColor: pathname === '/setup' ? 'var(--bg-elevated)' : 'transparent'
            }}
          >
            Setup
          </Link>
          {sessionId && (
            <Link
              to="/interview"
              className="rounded-lg px-3 py-2 text-sm font-medium transition-colors"
              style={{
                color: pathname === '/interview' ? 'var(--text-primary)' : 'var(--text-muted)',
                backgroundColor: pathname === '/interview' ? 'var(--bg-elevated)' : 'transparent'
              }}
            >
              Room
            </Link>
          )}
          {evaluation && (
            <Link
              to="/feedback"
              className="rounded-lg px-3 py-2 text-sm font-medium transition-colors"
              style={{
                color: pathname === '/feedback' ? 'var(--text-primary)' : 'var(--text-muted)',
                backgroundColor: pathname === '/feedback' ? 'var(--bg-elevated)' : 'transparent'
              }}
            >
              Feedback
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-2.5">
          {backendHealth.checked && (
            <span
              className="hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)'
              }}
            >
              <span
                className="h-2 w-2 rounded-full"
                aria-hidden="true"
                style={{
                  backgroundColor: backendHealth.ok
                    ? backendHealth.groqConfigured
                      ? 'var(--success)'
                      : 'var(--warning)'
                    : 'var(--danger)'
                }}
              />
              {backendHealth.ok
                ? backendHealth.groqConfigured
                  ? 'API Connected'
                  : 'API Key Missing'
                : 'API Offline'}
            </span>
          )}

          <button
            type="button"
            onClick={handleToggleTheme}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg transition-colors"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-secondary)'
            }}
            aria-label={effectiveDark ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {effectiveDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </header>
  );
}
