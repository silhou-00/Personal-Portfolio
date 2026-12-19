'use client';

import { useEffect } from 'react';
import { stagger } from '../ui/swap';

/* Scroll entrance from template-b-v15.html. Entries get .rv (hidden, shifted), and a section turns
   .is-in while it is on screen, which plays them in. Entries in the same parent are staggered
   (--i, capped at 8). A section that scrolls out the bottom resets so it replays on the next visit;
   one that leaves above stays shown. GoLinks takes over a section during a [data-go] trip
   (data-travel). Sections other than #top are observed. Renders nothing. */
const REVEAL =
  '#proj-filter, .tl__row, .pcard, #certifications .sub, #community .sub, .sub-intro, .cred, .acc__item, .acc__row, .talk, .carousel, .tool, .stack-groups .sub, .heat__foot, .contact4__top > *, .contact4 .request';

export default function Reveal() {
  useEffect(() => {
    const items = [...document.querySelectorAll<HTMLElement>(REVEAL)].filter((el) => !el.classList.contains('rv'));
    items.forEach((el) => el.classList.add('rv'));
    const byParent = new Map<Element, Element[]>();
    document.querySelectorAll('.rv').forEach((el) => {
      const p = el.parentElement;
      if (!p) return;
      if (!byParent.has(p)) byParent.set(p, []);
      byParent.get(p)!.push(el);
    });
    byParent.forEach((els) => stagger(els, 8));

    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const s = e.target as HTMLElement;
          if (s.dataset.travel) return;
          if (e.isIntersecting) s.classList.add('is-in');
          else if (e.boundingClientRect.top > 0) s.classList.remove('is-in');
        }),
      { threshold: 0.08, rootMargin: '0px 0px -8% 0px' },
    );
    document.querySelectorAll('main section[id]:not(#top)').forEach((s) => io.observe(s));
    return () => {
      io.disconnect();
      items.forEach((el) => el.classList.remove('rv'));
    };
  }, []);
  return null;
}
