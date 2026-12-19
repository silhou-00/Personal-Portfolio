'use client';

import { useEffect } from 'react';

/* Pauses the event carousel while it is off-screen: sets data-paused on #carousel from one
   IntersectionObserver (CSS reads it). Renders nothing. */
export default function CarouselPause() {
  useEffect(() => {
    const el = document.getElementById('carousel');
    if (!el) return;
    el.dataset.paused = 'true';
    const io = new IntersectionObserver(([e]) => {
      el.dataset.paused = e.isIntersecting ? 'false' : 'true';
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return null;
}
