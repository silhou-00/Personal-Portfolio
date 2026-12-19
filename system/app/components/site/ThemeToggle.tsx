'use client';

import { useSyncExternalStore } from 'react';

type Theme = 'ink' | 'paper';

const root = () => document.documentElement;

function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(root(), { attributes: true, attributeFilter: ['data-theme'] });
  return () => mo.disconnect();
}
const getTheme = (): Theme => (root().dataset.theme === 'paper' ? 'paper' : 'ink');
const getServerTheme = (): Theme => 'ink';

function setTheme(t: Theme) {
  root().dataset.theme = t;
  try {
    localStorage.setItem('theme', t);
  } catch {
    /* private mode */
  }
}

/* Icon-only switch: a track with a sliding knob (moon on ink, sun on paper).
   aria-checked = paper is on. The theme swap is an ink blot growing from the
   switch (View Transitions API); without it, or with reduced motion, it is instant. */
export default function ThemeToggle({ className = '' }: { className?: string }) {
  const theme = useSyncExternalStore(subscribe, getTheme, getServerTheme);
  const next: Theme = theme === 'ink' ? 'paper' : 'ink';
  const label = `Switch to ${next} theme`;

  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target: Theme = getTheme() === 'ink' ? 'paper' : 'ink';
    if (!document.startViewTransition || reduce) return setTheme(target);
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    // blot radius is ~42% of its box
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / 0.42;
    const vt = document.startViewTransition(() => setTheme(target));
    vt.ready
      .then(() => {
        const kf = {
          maskSize: ['0px 0px', `${R * 2}px ${R * 2}px`],
          maskPosition: [`${x}px ${y}px`, `${x - R}px ${y - R}px`],
          webkitMaskSize: ['0px 0px', `${R * 2}px ${R * 2}px`],
          webkitMaskPosition: [`${x}px ${y}px`, `${x - R}px ${y - R}px`],
        };
        root().animate(kf, {
          duration: 900,
          easing: 'cubic-bezier(.55, .05, .25, 1)',
          pseudoElement: '::view-transition-new(root)',
          fill: 'both',
        });
      })
      .catch(() => {});
  };

  return (
    <button
      className={`switch ${className}`.trim()}
      type="button"
      role="switch"
      aria-checked={theme === 'paper'}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <span className="switch__track" aria-hidden="true">
        <span className="switch__knob" />
      </span>
    </button>
  );
}
