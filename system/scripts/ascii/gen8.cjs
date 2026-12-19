// Moved into system/scripts/ascii. Reads source images from ./src, writes JSON to ../../app/data/ascii.
// Needs sharp: npm i -D sharp (in system/). Run: node gen8.cjs then node gen15.cjs
// rev 9e drew the ASCII in the browser from getImageData, which a file:// page cannot do (a local image
// taints the canvas, so the read throws and nothing draws). rev 9f computes every glyph grid here, at build
// time, with the same method and parameters, and the page only lays the glyphs out.
//   node gen5.cjs (cut-outs, badges), node portrait7.cjs (2026 portrait)   then   node gen7.cjs   then   node build7.mjs
// rev 9g: portrait source is the 2026 photo (head to hips, 4:5); footer grids are wider because the band fills the footer.
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const A = path.join(__dirname, 'src');
const OUTDIR = path.join(__dirname, '../../app/data/ascii');
const RAMP = " .'`,:;-~=+*cxoO#%@";
// ink coverage of each ramp glyph, measured from a monospace render at 80px (rev 9h); '@' is the densest
const COVT = Object.entries({ '.': .034, "'": .037, '`': .02, ',': .064, ':': .058, ';': .093, '-': .039, '~': .081, '=': .101, '+': .113, '*': .104, c: .127, x: .156, o: .175, O: .226, '#': .225, '%': .244, '@': .337 }), COVMAX = .337;
const INK = { dark: [0xEF, 0xF5, 0xF4], light: [0x1E, 0x27, 0x29] };
// palette alphabet: printable ASCII without < > & \ " ' (safe inside the inlined JSON and an HTML script)
const ALPHA = [...Array(94)].map((_, i) => String.fromCharCode(33 + i)).filter((c) => !'<>&\\"\''.includes(c)).join('');

// one figure: cols fixed; rows from the box aspect (w/h) and the 0.6em advance of Geist Mono
const FIG = {
  portrait: { src: `${A}/portrait-2026-half.png`, cols: 150, aspect: 4 / 5, edgeQ: .9, contrast: 1.3, localR: 4,
    focus: [.54, .28, .16, .17], // face ellipse in the half-body crop (rev 9h)
    // rev 9h: glyphs chosen by measured coverage; skin lighting evened (flatSkin, radius 5 cells); glyph
    // lightness follows the evened tone (colTone). Picked from eight real-canvas variants at 1:1.
    cov: true, flat: .8, flatR: 5, flatSkin: true, colTone: true,
    ink: { gamma: .78, local: 1.0, loQ: .05, hiQ: .95 }, paper: { gamma: 1.7, local: 1.2, loQ: .05, hiQ: .95, sat: 1.5, pull: .14, maxL: .28 } },
  maomao: { src: `${A}/maomao.png`, cols: 96, edgeQ: .8, contrast: 1.5, localR: 3,
    ink: { gamma: .9, local: 1.4, dmax: .8 }, paper: { gamma: 1.3, sat: 1.6, pull: .08, satD: .85, weight: 500, local: 1.2, dmin: .2 } },
  miku: { src: `${A}/miku.png`, cols: 150, edgeQ: .82, contrast: 1.6, localR: 3,
    ink: { gamma: .95, local: 1.2, dmax: .92 }, paper: { gamma: 1.2, sat: 1.6, pull: .06, satD: 1, weight: 600, local: 1.6, maxL: .24, dmin: .22 } },
  teto: { src: `${A}/teto.png`, cols: 112, edgeQ: .82, contrast: 1.6, localR: 3,
    ink: { gamma: .95, local: 1.2, dmax: .92 }, paper: { gamma: 1.2, sat: 1.6, pull: .06, satD: 1, weight: 600, local: 1.6, maxL: .24, dmin: .22 } },
};
if (process.env.PORTRAIT_OVR) { const v = JSON.parse(process.env.PORTRAIT_OVR); Object.assign(FIG.portrait, v.o || {}); Object.assign(FIG.portrait.ink, v.ink || {}); Object.assign(FIG.portrait.paper, v.paper || {}); } // lab hook

async function grid(o, theme) {
  const paper = theme === 'light', P = (paper ? o.paper : o.ink) || {};
  const meta = await sharp(o.src).metadata(), iw = meta.width, ih = meta.height;
  const aspect = o.aspect || iw / ih, cols = o.cols, rows = Math.floor(cols / aspect * 0.6);
  const SS = 3, sw = cols * SS, sh = rows * SS, cw = 1, ch = 1 / 0.6;
  const k = Math.min(cols * cw / iw, rows * ch / ih);
  const dw = Math.max(1, Math.round(iw * k / cw * SS)), dh = Math.max(1, Math.round(ih * k / ch * SS));
  const x0 = Math.round((sw - dw) / 2), y0 = o.top ? 0 : sh - dh;
  const img = await sharp(o.src).ensureAlpha().resize(dw, dh, { fit: 'fill', kernel: 'lanczos3' }).png().toBuffer();
  const px = await sharp({ create: { width: sw, height: sh, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: img, left: x0, top: y0 }]).raw().toBuffer();
  const n = sw * sh, L = new Float32Array(n), Al = new Float32Array(n), bgL = paper ? 1 : 0;
  for (let i = 0; i < n; i++) { const a = px[i * 4 + 3] / 255; const l = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255; Al[i] = a; L[i] = l * a + bgL * (1 - a); }
  const N = cols * rows, tone = new Float32Array(N), mag = new Float32Array(N), ang = new Float32Array(N), al = new Float32Array(N), col = new Float32Array(N * 3);
  const p = (yy, xx) => L[yy * sw + xx];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let gx = 0, gy = 0, t = 0, a = 0, R = 0, G = 0, B = 0;
    for (let y = r * SS; y < r * SS + SS; y++) for (let x = c * SS; x < c * SS + SS; x++) {
      const i = y * sw + x, w = Al[i]; a += w; R += px[i * 4] * w; G += px[i * 4 + 1] * w; B += px[i * 4 + 2] * w; t += L[i];
      if (x > 0 && y > 0 && x < sw - 1 && y < sh - 1) {
        gx += -p(y - 1, x - 1) - 2 * p(y, x - 1) - p(y + 1, x - 1) + p(y - 1, x + 1) + 2 * p(y, x + 1) + p(y + 1, x + 1);
        gy += -p(y - 1, x - 1) - 2 * p(y - 1, x) - p(y - 1, x + 1) + p(y + 1, x - 1) + 2 * p(y + 1, x) + p(y + 1, x + 1);
      }
    }
    const j = r * cols + c, nn = SS * SS; al[j] = a / nn; tone[j] = t / nn; mag[j] = Math.hypot(gx, gy) / nn; ang[j] = Math.atan2(gy, gx);
    if (a > 0) { col[j * 3] = R / a; col[j * 3 + 1] = G / a; col[j * 3 + 2] = B / a; }
  }
  // flat (rev 9h): even out the sun. Subtract part of a wide blur of the figure's tone, so the shaded
  // cheek and the lit cheek sit near the same level and the features carry the contrast instead.
  const FL = P.flat != null ? P.flat : o.flat || 0, FR = o.flatR || 10;
  // flatSkin: only skin-coloured cells are evened, against a blur of skin cells only, so hair, eyes and
  // the moustache keep their darkness while the sun-side and shade-side cheeks meet.
  const skin = new Uint8Array(N); for (let j = 0; j < N; j++) { const R0 = col[j * 3], G0 = col[j * 3 + 1], B0 = col[j * 3 + 2], mx = Math.max(R0, G0, B0), mn = Math.min(R0, G0, B0); skin[j] = al[j] > .5 && R0 > G0 && G0 > B0 && mx > 70 && (mx - mn) / (mx || 1) > .12 ? 1 : 0; }
  const OK = (q) => (o.flatSkin ? skin[q] : al[q] > .5);
  if (FL) { const bb = new Float32Array(N); let m = 0, mw = 0;
    for (let j = 0; j < N; j++) if (OK(j)) { m += tone[j]; mw++; } m = mw ? m / mw : 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { let t = 0, w = 0;
      for (let y = Math.max(0, r - FR); y <= Math.min(rows - 1, r + FR); y += 2) for (let x = Math.max(0, c - FR); x <= Math.min(cols - 1, c + FR); x += 2) { const q = y * cols + x; if (OK(q)) { t += tone[q]; w++; } }
      bb[r * cols + c] = w ? t / w : m; }
    for (let j = 0; j < N; j++) if (OK(j)) tone[j] = tone[j] - FL * (bb[j] - m); }
  const LC = P.local != null ? P.local : o.local || 0, LR = o.localR || 3;
  if (LC) { const bl = new Float32Array(N);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { let t = 0, w = 0;
      for (let y = Math.max(0, r - LR); y <= Math.min(rows - 1, r + LR); y++) for (let x = Math.max(0, c - LR); x <= Math.min(cols - 1, c + LR); x++) { const q = y * cols + x; if (al[q] > .5) { t += tone[q]; w++; } }
      bl[r * cols + c] = w ? t / w : tone[r * cols + c]; }
    for (let j = 0; j < N; j++) tone[j] = tone[j] + LC * (tone[j] - bl[j]); }
  // focus (rev 9g): levels come from the face only, so the face spans the whole ramp and the white tee
  // and black shirt clip instead of compressing it. [cx, cy, rx, ry] as fractions of the grid.
  const F = P.focus || o.focus, inF = (j) => { if (!F) return true; const fx = ((j % cols) + .5) / cols, fy = (((j / cols) | 0) + .5) / rows; return ((fx - F[0]) / F[2]) ** 2 + ((fy - F[1]) / F[3]) ** 2 <= 1; };
  const inside = []; for (let j = 0; j < N; j++) if (al[j] > .5 && inF(j)) inside.push(tone[j]); inside.sort((a, b) => a - b);
  const lo = inside[Math.floor(inside.length * (P.loQ || .02))] || 0, hi = inside[Math.floor(inside.length * (P.hiQ || .98))] || 1;
  const ms = []; for (let j = 0; j < N; j++) if (al[j] > .5) ms.push(mag[j]); ms.sort((a, b) => a - b);
  const thr = ms[Math.floor(ms.length * (P.edgeQ || o.edgeQ || .86))] || 9;
  const K = P.contrast || o.contrast || 1.6, GM = P.gamma || o.gamma || 1;
  const curve = (v) => { v = Math.min(1, Math.max(0, (v - lo) / (hi - lo || 1))); v = Math.pow(v, GM); return 1 / (1 + Math.exp(-K * 4 * (v - .5))); };
  const edgeCh = (a) => { const d = ((a * 180 / Math.PI) + 180) % 180; return d < 22.5 || d >= 157.5 ? '|' : d < 67.5 ? '\\' : d < 112.5 ? '-' : '/'; };
  const ink = INK[theme], mixk = P.pull != null ? P.pull : paper ? .3 : .18, sat = P.sat || 1.25, RL = RAMP.length - 1;
  const glyph = new Array(N).fill(' '), rgb = new Array(N).fill(null);
  for (let j = 0; j < N; j++) {
    if (al[j] < .5) continue;
    const v = curve(tone[j]); let d = paper ? 1 - v : v;
    if (P.dmax) d *= P.dmax;
    if (P.dmin) d = Math.max(d, P.dmin);
    if (paper && P.satD) { const R0 = col[j * 3], G0 = col[j * 3 + 1], B0 = col[j * 3 + 2], mx = Math.max(R0, G0, B0), mn = Math.min(R0, G0, B0); d = Math.max(d, P.satD * (mx ? (mx - mn) / mx : 0)); }
    let g;
    if (mag[j] >= thr && d > .08 && d < (P.edgeMax || .62)) g = edgeCh(ang[j]);
    else if (o.cov) { // rev 9h: pick by measured ink coverage, so mid tones stop collapsing into near-empty punctuation
      const want = d * COVMAX; if (want < .012) continue; let best = '.', bd = 9; for (const [ch, cv] of COVT) { const e = Math.abs(cv - want); if (e < bd) { bd = e; best = ch; } } g = best; }
    else { const idx = Math.round(d * RL); if (idx < 1) continue; g = RAMP[Math.min(RL, idx)]; }
    let R = col[j * 3], G = col[j * 3 + 1], B = col[j * 3 + 2];
    const m = (R + G + B) / 3; R = m + (R - m) * sat; G = m + (G - m) * sat; B = m + (B - m) * sat;
    if (paper) { const lum = (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255, cap = P.maxL || .3; const f = Math.min(P.dark || 1, lum > cap ? cap / lum : 1); R *= f; G *= f; B *= f; }
    else { const lift = P.lift || .38; R = R + (255 - R) * lift * (1 - m / 255); G = G + (255 - G) * lift * (1 - m / 255); B = B + (255 - B) * lift * (1 - m / 255); }
    if (o.colTone) { // rev 9h: glyph lightness follows the evened tone, hue stays the photo's, so the sun no longer re-enters through colour
      const lum = Math.max(1, 0.2126 * R + 0.7152 * G + 0.0722 * B) / 255, tgt = paper ? .1 + .26 * v : .42 + .5 * v, f = tgt / lum;
      R *= f; G *= f; B *= f; }
    R = R + (ink[0] - R) * mixk; G = G + (ink[1] - G) * mixk; B = B + (ink[2] - B) * mixk;
    glyph[j] = g; rgb[j] = [R, G, B].map((v) => Math.max(0, Math.min(255, v)));
  }
  // palette: up to ALPHA.length colours, weighted k-means over 4-bit-per-channel buckets
  const buckets = new Map();
  rgb.forEach((c) => { if (!c) return; const key = (c[0] >> 4) << 8 | (c[1] >> 4) << 4 | (c[2] >> 4); const b = buckets.get(key) || { n: 0, s: [0, 0, 0] }; b.n++; c.forEach((v, i) => { b.s[i] += v; }); buckets.set(key, b); });
  const pts = [...buckets.values()].map((b) => ({ n: b.n, c: b.s.map((v) => v / b.n) })).sort((a, b) => b.n - a.n);
  const K2 = Math.min(ALPHA.length, pts.length); let cent = pts.slice(0, K2).map((q) => q.c.slice());
  const near = (c) => { let bi = 0, bd = 1e9; cent.forEach((q, i) => { const d = (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; };
  for (let it = 0; it < 6; it++) { const acc = cent.map(() => ({ n: 0, s: [0, 0, 0] })); pts.forEach((q) => { const i = near(q.c); acc[i].n += q.n; q.c.forEach((v, k2) => { acc[i].s[k2] += v * q.n; }); }); cent = cent.map((c, i) => acc[i].n ? acc[i].s.map((v) => v / acc[i].n) : c); }
  const pal = cent.map((c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''));
  let g = '', cs = '';
  for (let r = 0; r < rows; r++) { for (let c = 0; c < cols; c++) { const j = r * cols + c; g += glyph[j]; cs += rgb[j] ? ALPHA[near(rgb[j])] : ' '; } }
  return { cols, rows, w: P.weight || 400, g, c: cs, pal };
}

module.exports = { grid, FIG };
if (require.main === module) (async () => {
  fs.mkdirSync(OUTDIR, { recursive: true });
  for (const [k, o] of Object.entries(FIG)) { const g = { dark: await grid(o, 'dark'), light: await grid(o, 'light') };
    fs.writeFileSync(path.join(OUTDIR, k + '.json'), JSON.stringify(g));
    console.log(k, g.dark.cols + 'x' + g.dark.rows, 'pal', g.dark.pal.length, g.light.pal.length); }
})();
