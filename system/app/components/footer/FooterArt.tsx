'use client';

import { type CSSProperties, useEffect, useRef } from 'react';
import type { AsciiData } from '../../lib/ascii';
import AsciiCanvas from '../ascii/AsciiCanvas';
import sketch from '../../data/ascii/sketch.json';
import maomao from '../../data/ascii/maomao-small.json';
import miku from '../../data/ascii/miku-small.json';
import teto from '../../data/ascii/teto-small.json';

/* Footer art from template-b-v15.html: the hand-drawn sketch lying on the copyright rule at the left,
   Maomao, Miku and Teto as a small trio at the right end of it. Each is an ASCII canvas (AsciiCanvas
   redraws on resize and on a theme change). The figures play in once, when the band is 30% on screen.
   Decorative: the wrapper carries one label and the canvases are hidden from assistive tech. */
const idx = (i: number): CSSProperties => ({ ['--i' as string]: i });

export default function FooterArt() {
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
    <div
      ref={ref}
      className="figs figs--band figs--sketch"
      id="figs"
      role="img"
      aria-label="A hand-drawn chibi lying on the footer rule, with tiny Maomao, Hatsune Miku and Kasane Teto at the right, drawn in text characters"
    >
      <AsciiCanvas data={sketch as AsciiData} className="fig fig--sketch" style={idx(0)} />
      <div className="figs__trio">
        <AsciiCanvas data={maomao as AsciiData} className="fig fig--maomaoS" style={idx(1)} />
        <AsciiCanvas data={miku as AsciiData} className="fig fig--mikuS" style={idx(2)} />
        <AsciiCanvas data={teto as AsciiData} className="fig fig--tetoS" style={idx(3)} />
      </div>
    </div>
  );
}
