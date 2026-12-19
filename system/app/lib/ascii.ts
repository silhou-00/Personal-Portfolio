/* Drawing helpers for the precomputed ASCII grids (app/data/ascii/*.json, see the README there).
   Nothing here reads pixels back: every glyph and colour was computed at build time. */

export type Grid = {
  cols: number;
  rows: number;
  w: number; // font weight
  g: string; // glyphs, row-major; ' ' is empty
  c: string; // one colour key per glyph
  pal: string[]; // colour for key k is pal[ALPHA.indexOf(k)]
};
export type AsciiData = { dark: Grid; light: Grid };
export type Theme = 'ink' | 'paper';

/* printable ASCII 33..126 without < > & \ " ' */
export const ALPHA = [...Array(94)]
  .map((_, i) => String.fromCharCode(33 + i))
  .filter((ch) => !'<>&\\"\''.includes(ch))
  .join('');

/* the site's theme names map onto the grid keys: ink -> dark, paper -> light */
export const currentTheme = (): Theme =>
  document.documentElement.dataset.theme === 'paper' ? 'paper' : 'ink';
export const gridFor = (data: AsciiData, theme: Theme): Grid => (theme === 'paper' ? data.light : data.dark);

/* the resolved --mono stack (next/font family first), for canvas text and font loading */
export const monoFamily = (): string =>
  getComputedStyle(document.documentElement).getPropertyValue('--mono').trim() || 'ui-monospace, monospace';

/* wait for the mono face at this weight; never rejects */
export const loadMono = (weight: number): Promise<unknown> =>
  document.fonts ? document.fonts.load(`${weight} 12px ${monoFamily()}`).catch(() => {}) : Promise.resolve();

/* Draw the grid to fill the canvas box. Returns false when the box is not laid out yet (nothing drawn).
   Throws if there is no 2D context, so the caller can fall back to text. */
export function drawGrid(cv: HTMLCanvasElement, G: Grid): boolean {
  const box = cv.getBoundingClientRect();
  const W = box.width;
  const H = box.height;
  if (W < 8 || H < 8) return false;
  const ctx = cv.getContext('2d');
  if (!ctx) throw new Error('no 2d context');
  const dpr = Math.min(2, devicePixelRatio || 1);
  const cw = W / G.cols;
  const ch = H / G.rows;
  const fs = Math.min(ch, cw / 0.6);
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.font = `${G.w} ${(fs * dpr).toFixed(2)}px ${monoFamily()}`;
  ctx.textBaseline = 'top';
  // group by colour so the fill style changes once per colour, not once per glyph
  const byColour = new Map<string, number[]>();
  for (let j = 0; j < G.g.length; j++) {
    if (G.g[j] === ' ') continue;
    const k = G.c[j];
    let a = byColour.get(k);
    if (!a) byColour.set(k, (a = []));
    a.push(j);
  }
  byColour.forEach((list, k) => {
    ctx.fillStyle = G.pal[ALPHA.indexOf(k)];
    for (const j of list) ctx.fillText(G.g[j], (j % G.cols) * cw * dpr, ((j / G.cols) | 0) * ch * dpr);
  });
  return true;
}

/* Plain-text version of the same grid, sized to the canvas width. */
export function drawText(cv: HTMLCanvasElement, pre: HTMLPreElement, G: Grid): void {
  const rows: string[] = [];
  for (let r = 0; r < G.rows; r++) rows.push(G.g.slice(r * G.cols, (r + 1) * G.cols));
  pre.textContent = rows.join('\n');
  const W = cv.clientWidth || cv.parentElement?.clientWidth || 300;
  pre.style.fontSize = (W / G.cols / 0.6).toFixed(3) + 'px';
  pre.hidden = false;
  cv.hidden = true;
}
