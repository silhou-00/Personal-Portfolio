'use client';

import { useEffect, useRef } from 'react';

/* Contact background from template-b-v15.html (rev 9g): a grid of small squares sized by smooth value
   noise, in the ink colour at low alpha, faded toward the edges by a CSS mask. Squares near the pointer
   grow and brighten. Drawn once per size and theme; the pointer only redraws while the section is on
   screen (one rAF frame per move). The section's box is cached and refreshed only on resize and scroll
   (flagged, read on the next move), never per frame. Reduced motion: a static field with no pointer
   response. Touch pointers are ignored. The canvas listens on its parent section. */
const CELL = 20;
const REACH = 160;

const hash = (x: number, y: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
const smooth = (x: number, y: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

export default function BlockField() {
  const cvRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = cvRef.current;
    const host = cv?.parentElement;
    if (!cv || !host) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = 0;
    let H = 0;
    let ink = '#fff';
    let px = -1e4;
    let py = -1e4;
    let raf = 0;
    let on = false;
    let rect = host.getBoundingClientRect();
    let stale = false;

    const draw = () => {
      raf = 0;
      const dpr = Math.min(2, devicePixelRatio || 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = ink;
      const R2 = REACH * REACH;
      for (let y = CELL / 2; y < H; y += CELL) {
        for (let x = CELL / 2; x < W; x += CELL) {
          const n = smooth(x / 140, y / 140) * 0.7 + hash(x, y) * 0.3;
          const dx = x - px;
          const dy = y - py;
          const d2 = dx * dx + dy * dy;
          const near = d2 < R2 ? 1 - Math.sqrt(d2) / REACH : 0;
          const s = Math.round((n * n * 7 + near * 7) * 2) / 2;
          if (s < 1.5) continue;
          ctx.globalAlpha = 0.05 + n * 0.09 + near * 0.28;
          ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
        }
      }
      ctx.globalAlpha = 1;
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      rect = host.getBoundingClientRect();
      stale = false;
      W = rect.width;
      H = rect.height;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#fff';
      draw();
    };

    const ro = new ResizeObserver(size);
    ro.observe(host);
    const mo = new MutationObserver(size);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const cleanups: (() => void)[] = [];
    if (!reduce) {
      const io = new IntersectionObserver((es) => es.forEach((e) => (on = e.isIntersecting)));
      io.observe(host);
      const onMove = (e: PointerEvent) => {
        if (!on || e.pointerType === 'touch') return;
        if (stale) {
          rect = host.getBoundingClientRect();
          stale = false;
        }
        px = e.clientX - rect.left;
        py = e.clientY - rect.top;
        queue();
      };
      const onLeave = () => {
        px = py = -1e4;
        queue();
      };
      const onScroll = () => {
        stale = true;
      };
      host.addEventListener('pointermove', onMove);
      host.addEventListener('pointerleave', onLeave);
      window.addEventListener('scroll', onScroll, { passive: true });
      cleanups.push(() => {
        io.disconnect();
        host.removeEventListener('pointermove', onMove);
        host.removeEventListener('pointerleave', onLeave);
        window.removeEventListener('scroll', onScroll);
      });
    }

    return () => {
      ro.disconnect();
      mo.disconnect();
      cleanups.forEach((fn) => fn());
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas ref={cvRef} className="blocks" aria-hidden="true" />;
}
