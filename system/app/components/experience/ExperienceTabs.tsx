'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import GooTabs, { type GooTab } from '../ui/GooTabs';
import { prefersReduced, remount } from '../ui/swap';

/* Work / Education switch. Both lists are in the HTML (the inactive one is hidden), so nothing
   waits on JavaScript. A switch fades the visible list out (140ms), shows the other and plays its
   rows in with a stagger, as template-b-v15.html does. */
export default function ExperienceTabs({ tabs, panes }: { tabs: GooTab[]; panes: Record<string, ReactNode> }) {
  const [active, setActive] = useState(tabs[0].key);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const animated = useRef(false);

  const change = (key: string, animate: boolean) => {
    window.clearTimeout(timer.current);
    const cur = panel.current?.querySelector<HTMLElement>('.goo__pane:not([hidden]) > .tl');
    if (!animate || prefersReduced() || !cur) {
      setActive(key);
      return;
    }
    cur.classList.add('is-leaving');
    timer.current = window.setTimeout(() => {
      cur.classList.remove('is-leaving');
      animated.current = true;
      setActive(key);
    }, 140);
  };

  useEffect(() => {
    if (!animated.current) return;
    animated.current = false;
    const next = panel.current?.querySelector<HTMLElement>('.goo__pane:not([hidden]) > .tl');
    if (next) remount(next);
  }, [active]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <>
      <GooTabs id="exp" label="Experience" tabs={tabs} panelId="exp-panel" onChange={change} className="exp-tabs" />
      <div className="goo__panel" id="exp-panel" role="tabpanel" tabIndex={0} aria-labelledby={`exp-tab-${active}`} ref={panel}>
        {tabs.map((t) => (
          <div key={t.key} hidden={t.key !== active} className="goo__pane">
            {panes[t.key]}
          </div>
        ))}
      </div>
    </>
  );
}
