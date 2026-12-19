'use client';

import { useEffect } from 'react';

/* Current-section highlight, same logic as template-b-v15.html: a thin band at the
   middle of the viewport; the section crossing it marks its links aria-current="true".
   The hero (#top) crosses it too, so nothing is highlighted there. Renders nothing. */
export default function NavSpy() {
  useEffect(() => {
    const links = [...document.querySelectorAll<HTMLAnchorElement>('.rail__nav a, .sheet nav a')];
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting)
            links.forEach((a) => a.setAttribute('aria-current', String(a.hash === '#' + e.target.id)));
        }),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    document.querySelectorAll('main section[id]').forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);
  return null;
}
