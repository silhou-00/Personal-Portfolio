'use client';

import { useEffect } from 'react';

/* CTA travel from template-b-v15.html: a click on any [data-go] link smooth-scrolls to its target,
   hides the target's content for the trip, then plays its entrance on arrival (the section gets
   .arrive and .is-in, which the section styles use). One delegated listener; renders nothing. */
export default function GoLinks() {
  useEffect(() => {
    const timers = new Set<number>();
    const cleanups: (() => void)[] = [];

    const go = (el: HTMLElement) => {
      const sec = el.closest<HTMLElement>('section');
      if (!sec) return;
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
      // hide the target's content for the trip so it can play in on arrival (no blink: it is off-screen)
      sec.dataset.travel = '1';
      sec.classList.add('no-tr');
      sec.classList.remove('is-in');
      void sec.offsetWidth;
      sec.classList.remove('no-tr');
      const arrive = () => {
        delete sec.dataset.travel;
        sec.classList.add('arrive', 'is-in');
        timers.add(window.setTimeout(() => sec.classList.remove('arrive'), 1400));
        if (el.id === 'request')
          timers.add(window.setTimeout(() => document.querySelector<HTMLElement>('#idea')?.focus({ preventScroll: true }), 500));
      };
      if (reduce) {
        el.scrollIntoView();
        arrive();
        return;
      }
      let done = false;
      const fin = () => {
        if (done) return;
        done = true;
        removeEventListener('scrollend', fin);
        arrive();
      };
      addEventListener('scrollend', fin, { once: true });
      cleanups.push(() => removeEventListener('scrollend', fin));
      timers.add(window.setTimeout(fin, 1200));
      el.scrollIntoView({ behavior: 'smooth', block: el.id === 'request' ? 'center' : 'start' });
    };

    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('a[data-go]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = document.querySelector<HTMLElement>(a.getAttribute('href') || '');
      if (!target) return;
      e.preventDefault();
      go(target);
      history.replaceState(null, '', a.getAttribute('href'));
    };
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('click', onClick);
      timers.forEach(clearTimeout);
      cleanups.forEach((c) => c());
    };
  }, []);

  return null;
}
