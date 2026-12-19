'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/* GitHub-style tooltip for the heatmap: hovering (or tapping) a day shows
   "5 contributions on December 3rd, 2026." above the cell. One listener on the grid,
   one layout read per hover (not per frame). The tip lives in <body>: sections get a
   transform on scroll exit, which would offset a fixed element inside them, and .heat
   clips its overflow. */
export default function HeatTip() {
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null);
  const anchor = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const grid = document.querySelector<HTMLElement>('#heat-root .heat__grid');
    if (!grid) return;

    const show = (el: HTMLElement) => {
      const text = el.dataset.tip;
      if (!text) return;
      anchor.current = el;
      const r = el.getBoundingClientRect();
      setTip({ text, x: r.left + r.width / 2, y: r.top });
    };
    const hide = () => {
      anchor.current = null;
      setTip(null);
    };
    const onOver = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>('[data-tip]');
      if (el && el !== anchor.current) show(el);
      else if (!el) hide();
    };

    grid.addEventListener('pointerover', onOver);
    grid.addEventListener('pointerdown', onOver);
    grid.addEventListener('pointerleave', hide);
    window.addEventListener('scroll', hide, { passive: true });
    window.addEventListener('resize', hide);
    return () => {
      grid.removeEventListener('pointerover', onOver);
      grid.removeEventListener('pointerdown', onOver);
      grid.removeEventListener('pointerleave', hide);
      window.removeEventListener('scroll', hide);
      window.removeEventListener('resize', hide);
    };
  }, []);

  // tip is only ever set from pointer events, so this never renders on the server.
  if (!tip) return null;
  return createPortal(
    <div className="heat-tip" role="tooltip" style={{ left: tip.x, top: tip.y }}>
      {tip.text}
    </div>,
    document.body,
  );
}
