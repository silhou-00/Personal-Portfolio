'use client';

import { useEffect } from 'react';
import { createScan } from '../../lib/scan';

/* Mounts the scan-in preloader (engine: app/lib/scan.ts). Renders nothing.
   The head script in layout.tsx adds html.scan before first paint when the scan will play:
   once per tab (sessionStorage 'scan-seen'), always with ?intro, never with reduced motion.
   Here: skip when the page was restored mid-scroll, otherwise play. The "r" key replays.
   Cleanup removes the canvas, line and every listener. In dev, React Strict Mode mounts twice;
   the first run is undone completely, so the second one plays the same scan. */
export default function ScanIntro() {
  useEffect(() => {
    const root = document.documentElement;
    const scan = createScan();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const initial = root.classList.contains('scan');

    if (initial) {
      if (scrollY > innerHeight * 0.5) root.classList.remove('scan'); // restored mid-page: nothing to scan
      else scan.play(true);
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'r' || e.ctrlKey || e.metaKey || e.altKey || scan.playing || reduce) return;
      const a = document.activeElement as HTMLElement | null;
      if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
      if (scrollY > innerHeight * 0.5) return;
      scan.play(false);
    };
    addEventListener('keydown', onKey);
    (window as unknown as { __scan?: unknown }).__scan = scan;

    return () => {
      removeEventListener('keydown', onKey);
      scan.dispose(initial);
      delete (window as unknown as { __scan?: unknown }).__scan;
    };
  }, []);

  return null;
}
