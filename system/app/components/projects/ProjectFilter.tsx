'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import GooTabs, { type GooTab } from '../ui/GooTabs';
import { prefersReduced } from '../ui/swap';

/* Category filter. The cards are server-rendered children; a filter sets their [hidden] flag, as
   template-b-v15.html does: the grid fades out (140ms), cards are shown or hidden, then the visible
   ones rise in with a 45ms stagger. The children never re-render, so React and this code do not
   fight over the attribute.
   Below 768px the grid shows only the first PREVIEW visible cards until "See all" is pressed. That is
   pure CSS (.pgrid[data-collapsed] plus a data-extra flag on cards past the preview), so the server
   HTML and the first paint already match and nothing jumps. The flag is recomputed on every filter
   change, because :nth-child would count hidden cards. */
const PREVIEW = 3;

export default function ProjectFilter({ tabs, children }: { tabs: GooTab[]; children: ReactNode }) {
  const [active, setActive] = useState(tabs[0].key);
  const [expanded, setExpanded] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const timer = useRef(0);

  const change = (key: string, animate: boolean) => {
    setActive(key);
    setExpanded(false);
    const g = grid.current;
    if (!g) return;
    const apply = () => {
      g.querySelectorAll<HTMLElement>('.pcard').forEach((c) => {
        c.hidden = key !== 'all' && (c.dataset.cat ?? '').toLowerCase() !== key;
      });
      g.querySelectorAll<HTMLElement>('.pcard:not([hidden])').forEach((c, i) => {
        if (i >= PREVIEW) c.dataset.extra = '';
        else delete c.dataset.extra;
      });
    };
    window.clearTimeout(timer.current);
    if (!animate || prefersReduced()) {
      apply();
      return;
    }
    g.classList.add('is-leaving');
    timer.current = window.setTimeout(() => {
      apply();
      g.classList.remove('is-leaving');
      const vis = [...g.querySelectorAll<HTMLElement>('.pcard:not([hidden])')];
      vis.forEach((c) => (c.style.animation = 'none'));
      void g.offsetWidth; // one reflow restarts every animation
      vis.forEach((c, i) => {
        c.style.setProperty('--i', String(i));
        c.style.animation = `rise 460ms var(--ease-enter) ${i * 45}ms both`;
      });
    }, 140);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const total = tabs.find((t) => t.key === active)?.count ?? 0;
  const toggle = () => {
    setExpanded(!expanded);
    if (expanded) {
      // collapsing can leave the reader far below the grid: bring the section top back if it is above the viewport
      requestAnimationFrame(() => {
        const s = document.getElementById('projects');
        if (s && s.getBoundingClientRect().top < 0) s.scrollIntoView({ block: 'start', behavior: 'auto' });
      });
    }
  };

  return (
    <>
      <GooTabs id="proj" label="Filter projects" tabs={tabs} panelId="proj-panel" onChange={change} hostId="proj-filter" />
      <div className="goo__panel goo__panel--grid" id="proj-panel" role="tabpanel" aria-labelledby={`proj-tab-${active}`}>
        <div className="pgrid" id="proj-root" ref={grid} data-collapsed={!expanded}>
          {children}
        </div>
        {total > PREVIEW && (
          <button type="button" className="btn btn--secondary pgrid__more" aria-expanded={expanded} aria-controls="proj-root" onClick={toggle}>
            {expanded ? 'See fewer' : `See all ${total}`}
          </button>
        )}
      </div>
    </>
  );
}
