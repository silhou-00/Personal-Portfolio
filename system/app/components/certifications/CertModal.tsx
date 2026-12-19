'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled])';

type Shown = { img: string; cap: string; verify: string };

/* The shared image viewer from template-b-v15.html. Any element with a data-img attribute opens it:
   credentials (with data-verify for the Microsoft Learn link), hackathon thumbnails and event photos.
   One document listener catches the click, so the openers stay server-rendered. Same dialog pattern as
   ResumeModal: focus moves to Close, Tab is trapped, Escape or the backdrop close it, focus returns to
   the opener, and html.is-locked stops page scroll. The verify link is hidden unless the opener carries
   a data-verify URL ([hidden] always wins, see base.css). */
export default function CertModal() {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<Shown>({ img: '', cap: '', verify: '' }); // kept after close so the picture does not vanish mid-fade
  const root = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    setOpen(false);
    opener.current?.focus();
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element).closest<HTMLElement>('[data-img]');
      if (!el?.dataset.img) return;
      opener.current = el;
      setShown({ img: el.dataset.img, cap: el.dataset.cap ?? '', verify: el.dataset.verify ?? '' });
      setOpen(true);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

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
      if (!document.querySelector('.sheet[data-open="true"], .rmodal[data-open="true"]')) html.classList.remove('is-locked');
    };
  }, [open, close]);

  return (
    <div
      ref={root}
      className="modal"
      id="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-cap"
      data-open={open}
      inert={!open}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <figure>
        {shown.img && (
          // eslint-disable-next-line @next/next/no-img-element -- full-size certificate scans of unknown size, mounted on first open only
          <img src={shown.img} alt={shown.cap} />
        )}
        <figcaption className="modal__bar">
          <span id="modal-cap">{shown.cap}</span>
          <span style={{ display: 'flex', gap: 20, alignItems: 'center' }}>
            <a className="tlink verify" id="modal-link" href={shown.verify || '#'} target="_blank" rel="noopener" hidden={!shown.verify}>
              Verify on Microsoft Learn <span aria-hidden="true">↗</span>
            </a>
            <button ref={closeBtn} type="button" onClick={close}>
              [ close ]
            </button>
          </span>
        </figcaption>
      </figure>
    </div>
  );
}
