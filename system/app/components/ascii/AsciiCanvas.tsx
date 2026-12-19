'use client';

import { type CSSProperties, useEffect, useRef } from 'react';
import { type AsciiData, currentTheme, drawGrid, drawText, gridFor, loadMono } from '../../lib/ascii';

/* Draws one precomputed ASCII grid on a canvas that fills its parent box (CSS decides the size).
   Redraws on resize (debounced) and when data-theme changes (ink -> dark grid, paper -> light grid).
   If the canvas path throws, the same grid is shown as text so the space is never empty.
   Adds .is-drawn after the first draw, which CSS uses for the glyphs-in animation. */
export default function AsciiCanvas({
  data,
  className = '',
  style,
}: {
  data: AsciiData;
  className?: string;
  style?: CSSProperties;
}) {
  const cvRef = useRef<HTMLCanvasElement>(null);
  const preRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    const cv = cvRef.current;
    const pre = preRef.current;
    if (!cv || !pre) return;
    let alive = true;
    let ticket = 0;
    let timer = 0;

    const draw = async () => {
      const id = ++ticket;
      const G = gridFor(data, currentTheme());
      try {
        await loadMono(G.w);
        if (!alive || id !== ticket) return;
        if (!drawGrid(cv, G)) return;
        cv.hidden = false;
        pre.hidden = true;
        cv.classList.add('is-drawn');
      } catch {
        if (alive && id === ticket) drawText(cv, pre, G);
      }
    };
    draw();

    const ro = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = window.setTimeout(draw, 120);
    });
    ro.observe(cv);
    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    return () => {
      alive = false;
      clearTimeout(timer);
      ro.disconnect();
      mo.disconnect();
    };
  }, [data]);

  return (
    <>
      <canvas ref={cvRef} className={`ascii ${className}`.trim()} style={style} aria-hidden="true" />
      <pre ref={preRef} className="ascii-pre" aria-hidden="true" hidden />
    </>
  );
}
