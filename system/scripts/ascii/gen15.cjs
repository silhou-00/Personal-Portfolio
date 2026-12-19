// Moved into system/scripts/ascii. Reads source images from ./src, writes JSON to ../../app/data/ascii.
// Needs sharp: npm i -D sharp (in system/). Run: node gen8.cjs then node gen15.cjs
// rev 9o: footer art. The new hand-drawn sketch (assets/source/footer-sketch.jpg, copied from the user's
// download) becomes the main footer figure; Maomao, Miku and Teto stay as tiny cameos.
//   node gen15.cjs   (reads assets8.json, writes assets15.json = assets8 + sketch + three small chibi grids)
// The sketch is line art on white, so gen8's tone ramp does not fit it: on Ink, black strokes would map to
// the emptiest glyphs and vanish. Here every source pixel is classed as stroke, grey fill, colour fill or
// paper (near-white, dropped, so the drawing sits on the page ground). Strokes take an edge-direction glyph
// from a structure tensor (a plain Sobel sum cancels across a thin line), drawn in the theme's text ink,
// so the outlines read in both themes. Fills take lighter texture glyphs in their own colour.
const sharp = require('sharp');
const fs = require('fs');
const { grid, FIG } = require('./gen8.cjs');
const path = require('path');
const A = path.join(__dirname, 'src');
const OUTDIR = path.join(__dirname, '../../app/data/ascii');
const ALPHA = [...Array(94)].map((_, i) => String.fromCharCode(33 + i)).filter((c) => !'<>&\\"\''.includes(c)).join('');

const SK = { src: `${A}/footer-sketch.jpg`, cols: 224, SS: 4,
  // theme inks: strokes in text ink; grey fill and colour fills tuned per ground (Paper is darker and more saturated, so it is not pale)
  dark: { stroke: [0xE6, 0xEC, 0xEB], grey: [0x86, 0x8E, 0x8D], sat: 1.1, maxL: 1, minL: .42, w: 400 },
  light: { stroke: [0x1E, 0x27, 0x29], grey: [0x6A, 0x70, 0x70], sat: 1.6, maxL: .46, minL: 0, w: 600 } };

async function trimmed() { // crop to the drawing, with a small margin, and keep a transparent cut-out for reference
  const { data, info } = await sharp(SK.src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  let x0 = info.width, y0 = info.height, x1 = 0, y1 = 0;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) { const i = (y * info.width + x) * 3, mn = Math.min(data[i], data[i + 1], data[i + 2]);
    if (mn < 200) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  const m = 6; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(info.width - 1, x1 + m); y1 = Math.min(info.height - 1, y1 + m);
  const crop = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
  // reference cut-out: near-white to transparent (alpha from distance to white)
  const c = await sharp(SK.src).extract(crop).removeAlpha().raw().toBuffer({ resolveWithObject: true }), out = Buffer.alloc(crop.width * crop.height * 4);
  for (let i = 0; i < crop.width * crop.height; i++) { const r = c.data[i * 3], g = c.data[i * 3 + 1], b = c.data[i * 3 + 2], d = 255 - Math.min(r, g, b);
    out[i * 4] = r; out[i * 4 + 1] = g; out[i * 4 + 2] = b; out[i * 4 + 3] = Math.max(0, Math.min(255, (d - 18) * 255 / 50)); }
    await sharp(out, { raw: { width: crop.width, height: crop.height, channels: 4 } }).png().toFile(`${A}/sketch-cutout.png`);
  return crop;
}

async function sketchGrid(crop, theme) {
  const T = SK[theme], cols = SK.cols, aspect = crop.width / crop.height, rows = Math.round(cols / aspect * 0.6), SS = SK.SS;
  const sw = cols * SS, sh = Math.round(rows * SS / 0.6);   // cell = SS px wide, SS/0.6 px tall
  const { data } = await sharp(SK.src).extract(crop).removeAlpha().resize(sw, sh, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer({ resolveWithObject: true });
  const n = sw * sh, cls = new Uint8Array(n), sm = new Float32Array(n); // 0 paper, 1 stroke, 2 grey, 3 colour
  for (let i = 0; i < n; i++) { const r = data[i * 3] / 255, g = data[i * 3 + 1] / 255, b = data[i * 3 + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const l = .2126 * r + .7152 * g + .0722 * b, s = mx ? (mx - mn) / mx : 0;
    if (s > .2 && mx > .3) cls[i] = 3; else if (l < .36) cls[i] = 1; else if (l < .72 && s < .2) cls[i] = 2; else cls[i] = 0;
    sm[i] = cls[i] === 1 ? 1 : Math.max(0, Math.min(1, (.62 - l) / .3)) * (s < .2 ? 1 : 0) * .5; }
  const ch = sh / rows, N = cols * rows, glyph = new Array(N).fill(' '), rgb = new Array(N).fill(null);
  const M = (x, y) => (x < 0 || y < 0 || x >= sw || y >= sh ? 0 : sm[y * sw + x]);
  const edge = (a) => { const d = ((a * 180 / Math.PI) + 180) % 180; return d < 22.5 || d >= 157.5 ? '|' : d < 67.5 ? '\\' : d < 112.5 ? '-' : '/'; };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const xa = c * SS, xb = xa + SS, ya = Math.round(r * ch), yb = Math.round((r + 1) * ch);
    let st = 0, gr = 0, co = 0, tot = 0, R = 0, G = 0, B = 0, jxx = 0, jyy = 0, jxy = 0;
    for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) { const i = y * sw + x, k = cls[i]; tot++;
      if (k === 1) st++; else if (k === 2) gr++; else if (k === 3) { co++; R += data[i * 3]; G += data[i * 3 + 1]; B += data[i * 3 + 2]; } }
    // structure tensor over the cell plus a 1px rim: dominant stroke direction, and how line-like it is
    for (let y = ya - 1; y <= yb; y++) for (let x = xa - 1; x <= xb; x++) {
      const gx = M(x + 1, y - 1) + 2 * M(x + 1, y) + M(x + 1, y + 1) - M(x - 1, y - 1) - 2 * M(x - 1, y) - M(x - 1, y + 1);
      const gy = M(x - 1, y + 1) + 2 * M(x, y + 1) + M(x + 1, y + 1) - M(x - 1, y - 1) - 2 * M(x, y - 1) - M(x + 1, y - 1);
      jxx += gx * gx; jyy += gy * gy; jxy += gx * gy; }
    const j = r * cols + c, sc = st / tot, gc = gr / tot, cc = co / tot;
    const tr = jxx + jyy, coh = tr > 1e-6 ? Math.sqrt((jxx - jyy) ** 2 + 4 * jxy * jxy) / tr : 0, ang = .5 * Math.atan2(2 * jxy, jxx - jyy);
    if (sc >= .1) { glyph[j] = sc > .6 ? '#' : coh < .3 ? (sc > .3 ? '*' : '+') : edge(ang); rgb[j] = T.stroke; continue; }
    if (cc >= .28) { // colour fill (hair pink, eye red, sock bands): texture glyph in the drawing's own colour
      let cr = [R / co, G / co, B / co]; const m = (cr[0] + cr[1] + cr[2]) / 3; cr = cr.map((v) => m + (v - m) * T.sat);
      const lum = (.2126 * cr[0] + .7152 * cr[1] + .0722 * cr[2]) / 255;
      if (lum > T.maxL) cr = cr.map((v) => v * T.maxL / lum); else if (lum < T.minL) cr = cr.map((v) => v + (255 - v) * (T.minL - lum) / (1 - lum));
      glyph[j] = cc > .7 ? '%' : cc > .45 ? 'o' : ':'; rgb[j] = cr.map((v) => Math.max(0, Math.min(255, Math.round(v)))); continue; }
    if (gc >= .3) { glyph[j] = gc > .7 ? '=' : gc > .5 ? '~' : '-'; rgb[j] = T.grey; continue; }
    if (sc > .03 && coh > .5) { glyph[j] = edge(ang); rgb[j] = T.stroke; } // a stroke grazing the cell keeps the line continuous
  }
  // palette: exact colours in 4-bit buckets (a sketch has few), capped at the alphabet
  const pal = [], key = new Map();
  rgb.forEach((c) => { if (!c) return; const k = (c[0] >> 3) << 10 | (c[1] >> 3) << 5 | (c[2] >> 3); if (!key.has(k) && pal.length < ALPHA.length) { key.set(k, pal.length); pal.push(c); } });
  const near = (c) => { const k = (c[0] >> 3) << 10 | (c[1] >> 3) << 5 | (c[2] >> 3); if (key.has(k)) return key.get(k); let bi = 0, bd = 1e9; pal.forEach((q, i) => { const d = (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; };
  let g = '', cs = '';
  for (let j = 0; j < N; j++) { g += glyph[j]; cs += rgb[j] ? ALPHA[near(rgb[j])] : ' '; }
  return { cols, rows, w: T.w, g, c: cs, pal: pal.map((c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('')) };
}

(async () => {
  fs.mkdirSync(OUTDIR, { recursive: true });
  const save = (name, g) => fs.writeFileSync(path.join(OUTDIR, name + '.json'), JSON.stringify(g));
  const crop = await trimmed();
  const sketch = { dark: await sketchGrid(crop, 'dark'), light: await sketchGrid(crop, 'light') };
  save('sketch', sketch); console.log('sketch', sketch.dark.cols + 'x' + sketch.dark.rows);
  // cameos: the same chibi treatment at fewer columns, so each glyph stays near the sketch's size when shown about 64 to 72px tall
  const SMALL = { maomao: 22, miku: 40, teto: 30 };
  for (const [k, cols] of Object.entries(SMALL)) { const o = { ...FIG[k], cols, localR: 1, paper: { ...FIG[k].paper, maxL: .2, weight: 700, dmin: .5 } };
    const g = { dark: await grid(o, 'dark'), light: await grid(o, 'light') }; save(k + '-small', g); console.log(k + '-small', g.dark.cols + 'x' + g.dark.rows); }
})();
