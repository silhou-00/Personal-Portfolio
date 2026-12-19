'use client';

import { useEffect, useRef } from 'react';
import type { AsciiData } from '../../lib/ascii';
import AsciiCanvas from '../ascii/AsciiCanvas';
import sketch from '../../data/ascii/sketch.json';

/* Placeholder for the request form while it is switched off (see ./config.ts). It uses the form's own
   block (.request: border, ground, padding, shadow), so the section keeps the same shape when the
   flag flips: a "Careful, Construction Ongoing" note on the left, where the form's heading sits, and a
   copy of the footer sketch on the right, drawn with the same ASCII canvas and play-in (.figs / .fig in
   footer.css). The sketch is to be swapped for a thumbs-up version once that drawing exists. */
export default function ContactArt() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es, o) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            el.classList.add('is-in');
            o.disconnect();
          }
        }),
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="request request--wip" id="request">
      <div className="request__intro">
        <h3 className="request__h">Careful, Construction Ongoing</h3>
      </div>
      <div ref={ref} className="figs contact4__art" aria-hidden="true">
        <AsciiCanvas data={sketch as AsciiData} className="fig fig--sketch" />
      </div>
    </div>
  );
}
