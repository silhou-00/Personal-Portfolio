'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { prefersReduced } from './swap';

export type GooTab = { key: string; label: string; count: number };

type Props = {
  /** prefix for tab ids: `${id}-tab-${key}` */
  id: string;
  label: string;
  tabs: GooTab[];
  /** id of the tabpanel the tabs control */
  panelId: string;
  /** called on every user switch; the owner swaps its panel content */
  onChange?: (key: string, animate: boolean) => void;
  className?: string;
  hostId?: string;
};

/* Fused (gooey) tabs from template-b-v15.html. The active tab is one surface with the panel below
   it: a single shared .goo__ind is the tab shape, and its bottom corners flare into the panel with
   concave radial gradients. Switching moves that one element (Web Animations on transform and
   width): it stretches to span both tabs, then settles on the new one. The tab geometry is read
   only on a switch, a resize and when fonts load, never per frame.
   Tablist pattern: arrow keys, Home, End; roving tabindex; aria-selected; aria-controls. The owner
   renders the panel and labels it with the active tab (`${id}-tab-${key}`). */
export default function GooTabs({ id, label, tabs, panelId, onChange, className, hostId }: Props) {
  const [sel, setSel] = useState(0);
  const cur = useRef(0);
  const ind = useRef<HTMLSpanElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const anim = useRef<Animation | null>(null);

  const place = useCallback((i: number, from: number | null) => {
    const el = ind.current;
    const b = btns.current[i];
    if (!el || !b) return;
    const x1 = b.offsetLeft;
    const w1 = b.offsetWidth;
    el.style.transform = `translateX(${x1}px)`;
    el.style.width = `${w1}px`;
    const fb = from === null ? null : btns.current[from];
    if (!fb || prefersReduced() || !el.animate) return;
    const x0 = fb.offsetLeft;
    const w0 = fb.offsetWidth;
    const lx = Math.min(x0, x1);
    const span = Math.max(x0 + w0, x1 + w1) - lx;
    anim.current?.cancel();
    anim.current = el.animate(
      [
        { transform: `translateX(${x0}px)`, width: `${w0}px` },
        { transform: `translateX(${lx}px)`, width: `${span}px`, offset: 0.42 },
        { transform: `translateX(${x1}px)`, width: `${w1}px` },
      ],
      { duration: 520, easing: 'cubic-bezier(.65, 0, .25, 1)' },
    );
  }, []);

  /* first placement before paint, then again when fonts load and when the width changes */
  useLayoutEffect(() => {
    place(cur.current, null);
  }, [place]);
  useEffect(() => {
    const settle = () => place(cur.current, null);
    document.fonts?.ready.then(settle);
    addEventListener('resize', settle);
    return () => {
      removeEventListener('resize', settle);
      anim.current?.cancel();
    };
  }, [place]);

  const select = (i: number) => {
    if (i === cur.current) return;
    const from = cur.current;
    cur.current = i;
    setSel(i);
    place(i, from);
    onChange?.(tabs[i].key, true);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = tabs.length;
    let to: number | null = null;
    if (e.key === 'ArrowRight') to = (cur.current + 1) % n;
    else if (e.key === 'ArrowLeft') to = (cur.current - 1 + n) % n;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = n - 1;
    if (to === null) return;
    e.preventDefault();
    select(to);
    btns.current[to]?.focus();
  };

  return (
    <div className={`goo__bar${className ? ` ${className}` : ''}`} id={hostId}>
      <div className="goo__list" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        <span className="goo__ind" ref={ind} aria-hidden="true" />
        {tabs.map((t, i) => (
          <button
            key={t.key}
            ref={(el) => {
              btns.current[i] = el;
            }}
            type="button"
            className="goo__tab"
            role="tab"
            id={`${id}-tab-${t.key}`}
            aria-selected={i === sel}
            aria-controls={panelId}
            tabIndex={i === sel ? 0 : -1}
            onClick={() => select(i)}
          >
            {t.label}{' '}
            <span className="n">{t.count}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
