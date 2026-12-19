// rev 9g hero portrait: the 2026 photo (1536x2048), person cut out, cropped head to hips at 4:5.
// matte: @imgly/background-removal-node, model "medium" (ISNet), run once on the copied JPEG
// (assets/source/portrait-2026-matte.png). The model kept part of the white railing to his left
// (image right); that region is cleared here by two rectangles that stay outside his silhouette.
const sharp = require('sharp');
const path = require('path');
const A = path.join(__dirname, 'src');
const PUB = path.join(__dirname, '../../public/portrait');
const CROP = { left: 520, top: 330, width: 616, height: 770 };     // full-res px, 4:5, half body (rev 9h): hair top to waist, above the hands
const S = 2048 / 800;                                              // preview (600x800) to full res
const CLEAR = [[440, 400, 600, 800], [385, 545, 600, 800]].map((r) => r.map((v) => Math.round(v * S))); // x0,y0,x1,y1 (last one in full-res px: railing under his elbow)
(async () => {
  const { data, info } = await sharp(`${A}/portrait-2026-matte.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  for (const [x0, y0, x1, y1] of CLEAR) for (let y = y0; y < Math.min(H, y1); y++) for (let x = x0; x < Math.min(W, x1); x++) data[(y * W + x) * 4 + 3] = 0;
  // under his elbow the railing survives as pale, unsaturated, partly transparent pixels; skin is warm
  // and saturated, the shirt and bag are dark, so keep only those there
  for (let y = 1000; y < H; y++) for (let x = 990; x < W; x++) { const i = (y * W + x) * 4, r = data[i], g = data[i + 1], b = data[i + 2], mx = Math.max(r, g, b), sat = mx ? (mx - Math.min(r, g, b)) / mx : 0;
    const skin = r > g && g > b && sat > .22, dark = mx < 90; const a = data[i + 3]; if (a < 140 || (a < 252 && !(skin || dark))) data[i + 3] = 0; }
  // de-spill: around the head, semi-transparent pixels are wind-blown strands of black hair mixed with
  // sky. Un-mixing over-shoots to blue (the matte's alpha runs high there), so above the shoulders every
  // edge pixel takes the hair colour (24,24,30) and keeps its alpha. Below that, edges are left alone.
  // rev 9h: recoloured strands keep 55% of their alpha, so stray hair does not read as a dark halo
  for (let y = 0; y < 800; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, a = data[i + 3]; if (a > 0 && a < 250 && data[i + 2] > data[i] + 8) { data[i] = 24; data[i + 1] = 24; data[i + 2] = 30; data[i + 3] = Math.round(a * .55); } }
  const cut = sharp(data, { raw: { width: W, height: H, channels: 4 } }).extract(CROP);
  const png = await cut.png().toBuffer();
  await sharp(png).png({ compressionLevel: 9 }).toFile(`${A}/portrait-2026-half.png`);           // ASCII source (gen7)
  await sharp(png).webp({ quality: 86, alphaQuality: 90 }).toFile(`${PUB}/portrait-2026-half.webp`); // hover photo
  const m = await sharp(`${PUB}/portrait-2026-half.webp`).metadata(); console.log('portrait-2026-half', m.width, m.height);
})();
