'use client';

import { useEffect, useRef, useState } from 'react';
import site from '../../data/site.json';
import { NAV } from './nav';
import ThemeToggle from './ThemeToggle';

const SHORT_NAME = (() => {
  const p = site.name.split(' ');
  return `${p[0]} ${p[p.length - 1]}`;
})();

/* Below 1024px: slim top bar with a menu button that opens the sheet.
   Open state locks scroll on <html> (html.is-locked), Escape closes and returns focus to the
   button, the first link takes focus on open, the page behind is inert while open, and the sheet is inert while closed. */
export default function TopBar() {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    html.classList.add('is-locked');
    sheet.current?.querySelector<HTMLElement>('a')?.focus();
    // keep Tab inside the bar and the sheet: the page behind is covered, so it must not take focus
    const behind = [...document.querySelectorAll<HTMLElement>('main, footer, .rail')];
    behind.forEach((el) => (el.inert = true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn.current?.focus();
      }
    };
    // the sheet is hidden from 1024px up: release the lock if the window grows past it
    const mq = matchMedia('(min-width: 1024px)');
    const onMq = () => mq.matches && setOpen(false);
    addEventListener('keydown', onKey);
    mq.addEventListener('change', onMq);
    return () => {
      html.classList.remove('is-locked');
      behind.forEach((el) => (el.inert = false));
      removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onMq);
    };
  }, [open]);

  return (
    <>
      <header className="topbar">
        <a className="topbar__name" href="#top">{SHORT_NAME}</a>
        <div className="topbar__right">
          <ThemeToggle />
          <button
            ref={btn}
            className="topbar__menu"
            type="button"
            aria-controls="sheet"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? '[ close ]' : '[ menu ]'}
          </button>
        </div>
      </header>
      <div ref={sheet} className="sheet" id="sheet" data-open={open} inert={!open}>
        <nav aria-label="Sections">
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} onClick={() => setOpen(false)}>
              {n.label}
            </a>
          ))}
        </nav>
        <div className="sheet__foot">
          <a className="tlink" href={site.links.github} target="_blank" rel="noopener">GitHub ↗</a>
          <a className="tlink" href={site.links.linkedin} target="_blank" rel="noopener">LinkedIn ↗</a>
          <button className="tlink" type="button" data-resume>Résumé ↗</button>
        </div>
      </div>
    </>
  );
}
