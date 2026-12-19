'use client';

import { useEffect } from 'react';

/* Hero motion from template-b-v15.html. Renders nothing.
   1. Proof numbers count up from 0 once, unless the scan-in plays (it reveals the final numbers).
   2. Exit fade: while the hero scrolls away, the copy block shrinks and dims (transform and
      opacity only, one rAF per scroll burst). Off under reduced motion. */
export default function HeroMotion() {
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hero = document.querySelector<HTMLElement>('.hero');
    const exitEl = hero?.querySelector<HTMLElement>('[data-exit]');
    const timers: number[] = [];
    let raf = 0;
    let countRaf = 0;

    /* count-up */
    if (hero && !reduce && !document.documentElement.classList.contains('scan')) {
      const els = [...hero.querySelectorAll<HTMLElement>('.proof .num')];
      els.forEach((el) => (el.textContent = '0'));
      timers.push(
        window.setTimeout(() => {
          const t0 = performance.now();
          const DUR = 1100;
          const tick = (now: number) => {
            const t = Math.min(1, (now - t0) / DUR);
            const e = 1 - Math.pow(1 - t, 3);
            els.forEach((el) => {
              const n = Number(el.dataset.n);
              const v = Math.round(n * e);
              el.textContent = t < 1 && v < n ? String(v) : String(n);
            });
            if (t < 1) countRaf = requestAnimationFrame(tick);
          };
          countRaf = requestAnimationFrame(tick);
        }, 900),
      );
    }

    /* exit fade: geometry is read on mount and on resize, never per frame */
    let onScroll: (() => void) | null = null;
    let ro: ResizeObserver | null = null;
    if (hero && exitEl && !reduce) {
      let top = 0;
      let height = 1;
      const measure = () => {
        top = hero.getBoundingClientRect().top + scrollY;
        height = hero.offsetHeight || 1;
      };
      const paint = () => {
        raf = 0;
        const p = Math.min(1, Math.max(0, (scrollY - top) / (height * 0.6)));
        exitEl.style.transform = p ? `translateY(${-p * 32}px) scale(${1 - 0.04 * p})` : '';
        exitEl.style.opacity = p ? String(Math.max(0.2, 1 - 1.2 * p)) : '';
      };
      onScroll = () => {
        if (!raf) raf = requestAnimationFrame(paint);
      };
      measure();
      paint();
      addEventListener('scroll', onScroll, { passive: true });
      ro = new ResizeObserver(() => {
        measure();
        paint();
      });
      ro.observe(hero);
    }

    return () => {
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(countRaf);
      if (onScroll) removeEventListener('scroll', onScroll);
      ro?.disconnect();
      if (exitEl) {
        exitEl.style.transform = '';
        exitEl.style.opacity = '';
      }
    };
  }, []);

  return null;
}
