'use client';

import { useState } from 'react';
import type { AsciiData } from '../../lib/ascii';
import AsciiCanvas from '../ascii/AsciiCanvas';

/* Portrait from template-b-v15.html: ASCII canvas at rest, the full-colour photograph on hover or
   keyboard focus (crossfade, in CSS). Click, Enter or Space toggles it for touch screens. */
export default function AsciiPortrait({ data, name }: { data: AsciiData; name: string }) {
  const [photo, setPhoto] = useState(false);
  const toggle = () => setPhoto((p) => !p);

  return (
    <figure
      className={`portrait${photo ? ' is-photo' : ''}`}
      tabIndex={0}
      role="button"
      aria-pressed={photo}
      aria-label={`Portrait of ${name}, drawn in coloured text characters; hover or press to show the photograph`}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle();
        }
      }}
    >
      <AsciiCanvas data={data} />
      <picture>
        <source srcSet="/portrait/portrait-2026-half.webp" type="image/webp" />
        <img src="/portrait/portrait-2026-half.png" alt="" aria-hidden="true" width={616} height={770} decoding="async" />
      </picture>
    </figure>
  );
}
