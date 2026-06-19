'use client';

import { THEME_COOKIE, applyTheme, type Theme } from '@sword/ui';
import { useEffect, useState } from 'react';

const OPTIONS: { value: Theme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

function readPref(): Theme {
  if (typeof document === 'undefined') return 'system';
  const m = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`));
  const v = m ? decodeURIComponent(m[1] ?? '') : 'system';
  return v === 'light' || v === 'dark' ? v : 'system';
}

function Icon({ kind }: { kind: Theme }) {
  const common = {
    width: 16,
    height: 16,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  if (kind === 'light')
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
    );
  if (kind === 'dark')
    return (
      <svg {...common}>
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    );
  return (
    <svg {...common}>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

export function ThemeToggle() {
  const [pref, setPref] = useState<Theme>('system');

  useEffect(() => setPref(readPref()), []);

  useEffect(() => {
    if (pref !== 'system' || typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => document.documentElement.classList.toggle('dark', mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [pref]);

  return (
    <div className="flex items-center gap-0.5" role="group" aria-label="Theme">
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => {
            setPref(opt.value);
            applyTheme(opt.value);
          }}
          aria-pressed={pref === opt.value}
          aria-label={opt.label}
          title={opt.label}
          className={
            pref === opt.value
              ? 'bg-accent text-foreground rounded-md p-1.5'
              : 'text-muted-foreground hover:bg-accent rounded-md p-1.5'
          }
        >
          <Icon kind={opt.value} />
        </button>
      ))}
    </div>
  );
}
