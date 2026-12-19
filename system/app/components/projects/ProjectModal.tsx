'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { prefersReduced, remount } from '../ui/swap';
import { isUrl, type Project } from './types';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex="0"]';

/* Project panel from template-b-v15.html: a card (any [data-project="n"] element) opens a side panel
   with the title, category, descriptions, stack, links and a gallery strip. Same dialog pattern as
   ResumeModal: focus moves in, Tab is trapped, Escape or the backdrop close it, focus returns to the
   card, and html.is-locked stops page scroll (the scrollbar gutter stays, so nothing shifts).
   The gallery strip is the only scroll-snap on the site. A vertical wheel moves it one image at a
   time, and the arrow, Home and End keys do the same when it has focus. At either end the wheel
   goes back to the panel. */
export default function ProjectModal({ projects }: { projects: Project[] }) {
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState<number | null>(null); // kept after close so the panel keeps its content while it slides out
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    setOpen(false);
    opener.current?.focus();
  }, []);

  /* open from any [data-project] */
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element).closest<HTMLElement>('[data-project]');
      if (!el) return;
      const i = Number(el.dataset.project);
      if (!projects[i]) return;
      opener.current = el;
      setIdx(i);
      setOpen(true);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [projects]);

  /* while open: scroll lock, entrance, first focus, Escape, focus trap */
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    html.classList.add('is-locked');
    if (body.current) remount(body.current);
    if (strip.current) strip.current.scrollLeft = 0;
    const raf = requestAnimationFrame(() => closeBtn.current?.focus());
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== 'Tab' || !root.current) return;
      const items = [...root.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.getClientRects().length);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!root.current.contains(active) || (e.shiftKey && active === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', onKey);
      // the menu sheet and the résumé viewer hold the same lock while they are open
      if (!document.querySelector('.sheet[data-open="true"], .rmodal[data-open="true"]')) html.classList.remove('is-locked');
    };
  }, [open, idx, close]);

  /* gallery: move one image per step */
  const go = useCallback((to: number | 'start' | 'end' | { by: number }) => {
    const el = strip.current;
    if (!el) return false;
    const imgs = [...el.children] as HTMLElement[];
    if (imgs.length < 2) return false;
    const step = imgs[1].offsetLeft - imgs[0].offsetLeft;
    const max = el.scrollWidth - el.clientWidth;
    const now = Math.round(el.scrollLeft / step);
    let i: number;
    if (to === 'start') i = 0;
    else if (to === 'end') i = imgs.length - 1;
    else if (typeof to === 'number') i = to;
    else i = now + to.by;
    i = Math.max(0, Math.min(imgs.length - 1, i));
    const left = Math.min(max, imgs[i].offsetLeft - imgs[0].offsetLeft);
    if (Math.abs(left - el.scrollLeft) < 1) return false;
    el.scrollTo({ left, behavior: prefersReduced() ? 'auto' : 'smooth' });
    return true;
  }, []);

  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    let t = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; // a sideways swipe already scrolls it
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 1) return;
      const fwd = e.deltaY > 0;
      if ((fwd && el.scrollLeft >= max - 1) || (!fwd && el.scrollLeft <= 1)) return; // at an end: the panel scrolls
      e.preventDefault();
      if (e.timeStamp - t < 380) return; // one image per gesture
      t = e.timeStamp;
      go({ by: fwd ? 1 : -1 });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [idx, go]);

  const onStripKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = e.key === 'ArrowRight' ? { by: 1 } : e.key === 'ArrowLeft' ? { by: -1 } : e.key === 'Home' ? 'start' : e.key === 'End' ? 'end' : null;
    if (!to) return;
    e.preventDefault();
    go(to);
  };

  const p = idx === null ? null : projects[idx];
  const link = (k: 'demo' | 'github', label: string) => {
    const v = p?.links[k];
    return isUrl(v) ? (
      <a className="tlink" href={v} target="_blank" rel="noopener noreferrer">
        {label} <span aria-hidden="true">↗</span>
      </a>
    ) : (
      <span className="body">
        {label}: {(v || 'n/a').toLowerCase()}
      </span>
    );
  };

  return (
    <>
      <div className="scrim" data-open={open} onClick={close} aria-hidden="true" />
      <div ref={root} className="ppanel" id="ppanel" role="dialog" aria-modal="true" aria-labelledby="ppanel-title" data-open={open} inert={!open}>
        <div className="ppanel__bar">
          <p className="label" id="ppanel-title">
            {p ? p.title : 'Project'}
          </p>
          <button ref={closeBtn} className="ppanel__close" type="button" onClick={close} aria-label="Close project">
            [ close ]
          </button>
        </div>
        <div className="ppanel__body" ref={body}>
          {p && (
            <>
              <div className="shead ppanel__head">
                <p className="label label--accent">{p.category}</p>
                <h2 className="h2">{p.title}</h2>
                <p className="lead">{p.shortDescription}</p>
              </div>
              <div className="strip" ref={strip} tabIndex={0} role="region" aria-label={`${p.title} screenshots, scroll sideways`} onKeyDown={onStripKey}>
                {p.image.filter(Boolean).map((im, k) => (
                  // eslint-disable-next-line @next/next/no-img-element -- full-size screenshots, mounted on open only, laid out by the strip
                  <img key={im} src={im} alt={`${p.title} screenshot ${k + 1} of ${p.image.length}`} loading="lazy" decoding="async" />
                ))}
              </div>
              <p className="body ppanel__long">{p.longDescription}</p>
              <dl className="kv">
                <dt>Stack</dt>
                <dd>{p.techStack.join(' · ')}</dd>
                <dt>Links</dt>
                <dd className="kv__links">
                  {link('demo', 'Live demo')}
                  {link('github', 'Source')}
                </dd>
              </dl>
            </>
          )}
        </div>
      </div>
    </>
  );
}
