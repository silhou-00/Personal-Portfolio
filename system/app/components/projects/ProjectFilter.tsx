'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import GooTabs, { type GooTab } from '../ui/GooTabs';
import { prefersReduced } from '../ui/swap';

/* Category filter. The cards are server-rendered children; a filter sets their [hidden] flag, as
   template-b-v15.html does: the grid fades out (140ms), cards are shown or hidden, then the visible
   ones rise in with a 45ms stagger. The children never re-render, so React and this code do not
   fight over the attribute. */
export default function ProjectFilter({ tabs, children }: { tabs: GooTab[]; children: ReactNode }) {
  const [active, setActive] = useState(tabs[0].key);
  const grid = useRef<HTMLDivElement>(null);
  const timer = useRef(0);

  const change = (key: string, animate: boolean) => {
    setActive(key);
    const g = grid.current;
    if (!g) return;
    const apply = () =>
      g.querySelectorAll<HTMLElement>('.pcard').forEach((c) => {
        c.hidden = key !== 'all' && (c.dataset.cat ?? '').toLowerCase() !== key;
      });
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

  return (
    <>
      <GooTabs id="proj" label="Filter projects" tabs={tabs} panelId="proj-panel" onChange={change} hostId="proj-filter" />
      <div className="goo__panel goo__panel--grid" id="proj-panel" role="tabpanel" aria-labelledby={`proj-tab-${active}`}>
        <div className="pgrid" id="proj-root" ref={grid}>
          {children}
        </div>
      </div>
    </>
  );
}
