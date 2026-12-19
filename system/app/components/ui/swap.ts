/* Small helpers for the tab-swap motion in template-b-v15.html. Event-driven only; no per-frame reads. */

export const prefersReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Index children so CSS can delay them (--i). */
export const stagger = (els: Element[], cap = 10) =>
  els.forEach((el, i) => (el as HTMLElement).style.setProperty('--i', String(Math.min(i, cap))));

/* Replay the rise-in on a host's children. The reflow restarts the CSS animation once per swap. */
export const remount = (host: HTMLElement) => {
  host.classList.remove('swap-in');
  stagger([...host.children]);
  void host.offsetWidth;
  host.classList.add('swap-in');
};
