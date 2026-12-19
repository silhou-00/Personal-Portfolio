'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import site from '../../data/site.json';

const FOCUSABLE = 'a[href], button:not([disabled])'; // the PDF iframe is left out on purpose: focus inside it would swallow Escape

/* One shared résumé viewer (template-b-v15.html). Any element with a data-resume attribute opens it:
   hero button, rail and menu links, contact. The click is caught by one document listener, so the
   openers can stay server-rendered. The PDF loads on first open. Below 768px the iframe is not used
   (phone browsers do not render PDFs inline): the viewer shows a high-resolution image of the page
   (public/portfolio/resume-preview.webp, made by `npm run resume:preview`) in a scrolling pane, plus
   an "Open the PDF" link. The image is only requested when the viewer opens on a narrow screen.
   Focus is trapped while open, Escape and a click on the backdrop close it, and focus returns to
   the opener. Scroll is locked with html.is-locked. */
export default function ResumeModal() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [preview, setPreview] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    setOpen(false);
    opener.current?.focus();
  }, []);

  /* open from any [data-resume] */
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element).closest<HTMLElement>('[data-resume]');
      if (!el) return;
      e.preventDefault();
      opener.current = el;
      if (matchMedia('(min-width: 768px)').matches) setLoaded(true);
      else setPreview(true);
      setOpen(true);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  /* while open: scroll lock, first focus, Escape, focus trap */
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    html.classList.add('is-locked');
    const raf = requestAnimationFrame(() => closeBtn.current?.focus());
    const onKey = (e: KeyboardEvent) => {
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
      // the menu sheet holds the same lock while it is open
      if (document.querySelector('.sheet[data-open="true"]') === null) html.classList.remove('is-locked');
    };
  }, [open, close]);

  const print = () => {
    try {
      frame.current?.contentWindow?.focus();
      frame.current?.contentWindow?.print();
    } catch {
      window.open(site.resume, '_blank', 'noopener');
    }
  };

  return (
    <div
      ref={root}
      className="rmodal"
      id="resume"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-title"
      data-open={open}
      inert={!open}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div className="rmodal__box">
        <div className="rmodal__bar">
          <p className="rmodal__title" id="resume-title">
            Résumé<span>PDF · 1 page</span>
          </p>
          <div className="rmodal__actions">
            <a href={site.resume} download aria-label="Download résumé">
              ↓ <span className="lbl">Download</span>
            </a>
            <button type="button" className="rmodal__print" onClick={print} aria-label="Print résumé">
              ⎙ <span className="lbl">Print</span>
            </button>
            <button ref={closeBtn} type="button" onClick={close} aria-label="Close résumé">
              ✕ <span className="lbl">Close</span>
            </button>
          </div>
        </div>
        <div className="rmodal__body">
          <iframe ref={frame} tabIndex={-1} title="Résumé PDF" src={loaded ? `${site.resume}#view=FitH` : undefined} />
          {preview && (
            <div className="rmodal__scroll">
              {/* eslint-disable-next-line @next/next/no-img-element -- one full-size page image, mounted on open on phones only; next/image would resize it below the zoom the reader needs */}
              <img src={site.resumePreview} alt={`Résumé of ${site.name}`} width={1800} height={2543} decoding="async" />
            </div>
          )}
          <p className="rmodal__fallback">
            <a className="tlink" href={site.resume} target="_blank" rel="noopener">
              Open the PDF <span aria-hidden="true">↗</span>
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
