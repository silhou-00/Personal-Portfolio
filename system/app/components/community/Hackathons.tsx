'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import achievements from '../../data/achievements.json';
import { prefersReduced, remount } from '../ui/swap';

/* Hackathon list from template-b-v15.html. A row with a description or photos is an accordion item with
   a [+] / [-] toggle (one open at a time, the content rises in unless motion is reduced). A row with
   neither stays a flat line with no toggle. Photos open in the shared image viewer (CertModal) through
   data-img. The panel is inert while closed so its photos are out of the tab order. */
export default function Hackathons() {
  const [open, setOpen] = useState<number | null>(null);
  const content = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const el = open === null ? null : content.current[open];
    if (el && !prefersReduced()) remount(el);
  }, [open]);

  return (
    <div className="acc" id="awards-root">
      {achievements.map((a, i) => {
        const imgs = (a.image ?? []).filter(Boolean);
        if (!a.description && !imgs.length) {
          return (
            <div className="acc__row" key={a.id}>
              <span className="acc__when">{a.date}</span>
              <span className="acc__title">{a.title}</span>
              <span></span>
            </div>
          );
        }
        const on = open === i;
        return (
          <div className="acc__item" key={a.id}>
            <h4>
              <button
                type="button"
                className="acc__btn"
                id={`ab${i}`}
                aria-expanded={on}
                aria-controls={`ap${i}`}
                onClick={() => setOpen(on ? null : i)}
              >
                <span className="acc__when">{a.date}</span>
                <span className="acc__title">{a.title}</span>
                <span className="acc__sign" aria-hidden="true">
                  {on ? '[-]' : '[+]'}
                </span>
              </button>
            </h4>
            <div className="acc__panel" id={`ap${i}`} role="region" aria-labelledby={`ab${i}`} data-open={on}>
              <div className="acc__inner" inert={!on}>
                <div
                  className="acc__content"
                  ref={(el) => {
                    content.current[i] = el;
                  }}
                >
                  {a.description && (
                    <p className="body" style={{ color: 'var(--ink)', fontSize: 16 }}>
                      {a.description}
                    </p>
                  )}
                  {imgs.length > 0 && (
                    <div className="thumbs">
                      {imgs.map((im, k) => (
                        <button type="button" key={im} data-img={im} data-cap={`${a.title} · ${k + 1}/${imgs.length}`}>
                          <Image src={im} alt={`${a.title}, photo ${k + 1}`} fill sizes="(min-width: 640px) 160px, 45vw" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
