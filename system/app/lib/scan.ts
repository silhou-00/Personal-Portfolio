/* Scan-in preloader with an ASCII field, ported from template-b-v15.html (scan15.js, rev 9o).

   html.scan (set in <head> before first paint, see layout.tsx) puts one full-viewport canvas over the
   first screen. Below the scan line the canvas is opaque ground filled with a shimmering glyph field;
   the first screen's text is drawn on it as cycling ramp glyphs at the exact box of each real letter
   (measured once with Range). As the line passes, the field dissolves over three rows and each letter
   locks in the frame the line crosses 30% of its height (a 90ms cover fade), uncovering the real page.
   The DOM text is never touched, so line breaks are the final ones from the first frame and React
   never sees a change. Skip: wheel, scroll, touch, pointerdown, a key or a resize. Replay: ?intro or "r". */

/* Everything on the first screen that gets covered. Adjust here when the markup changes. */
export const SCAN_TARGETS = [
  '.rail__id', '.rail__nav', '.rail__foot', '.topbar__name', '.topbar__menu',
  '.hero .status', '.hero .lead', '.hero .side', '.hero .actions', '.hero .proof',
];
const BUTTONS = '.hero .actions .btn';

const RAMP = '.:-=+*#%@x/\\';
const NR = RAMP.length;
const D = 1800; // sweep (ms)
const CYCLE = 60; // glyph re-roll (ms)
const FADE = 90; // letter cover fade (ms)
const LOCK = 0.3; // lock point in the letter box
const CW = 10; // field cell width
const RH = 16; // field row height
const FS = 13; // field font px
const BAND = 3; // dissolve rows
const FA = 0.22; // field alpha
const DIM = 0.5; // portrait-box factor
const FTICK = 80; // field shimmer period (ms)
const REROLL = 0.04; // share of covered cells re-rolled per tick
const SKIP_EVENTS = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'scroll'] as const;

const ease = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2; // easeInOutSine
const ri = () => (Math.random() * NR) | 0;
const $$ = (s: string) => Array.from(document.querySelectorAll<HTMLElement>(s));

type Char = {
  i: number; x: number; y: number; w: number; h: number; f: string; cover: string;
  btn: Element | null; k: string; g: number;
  s: 0 | 1 | 2; // 0 waiting, 1 fading out, 2 done
  tl: number; lk: number;
};
type Btn = { el: HTMLElement; r: DOMRect; rad: number; on: boolean; bg: string; bc: string };
type Box = { left: number; right: number; top: number; bottom: number };

export type Scan = {
  play: (waitFonts: boolean) => void;
  finish: () => void;
  /* unmount: stop everything; when `restore` is set, put the page back as it was before the scan started */
  dispose: (restore: boolean) => void;
  probe: () => { L: number; vh: number; chars: { top: number; bottom: number; s: number }[] };
  readonly playing: boolean;
};

export function createScan(): Scan {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let lastL = 0, playing = false, measured = false, raf = 0, t0 = 0, lastG = 0, lastF = 0, prevL = 0;
  let cv: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let line: HTMLDivElement | null = null;
  let vw = 0, vh = 0, cols = 0, rows = 0, TOTAL = 0, curFont = '';
  let kind = new Uint8Array(0);
  let gl = new Uint8Array(0);
  let chars: Char[] = [];
  let btns: Btn[] = [];
  let C = { ground: '', ink: '', ink3: '', line: '', mono: 'monospace' };
  let seenBefore: string | null = null;
  let seenSet = false;
  let lineTimer = 0;
  let listenTimer = 0;
  let fontTimer = 0;

  const rgba = (s: string): number[] => {
    const m = s.match(/[\d.]+/g) || ['0', '0', '0', '0'];
    return [+m[0], +m[1], +m[2], m[3] == null ? 1 : +m[3]];
  };
  const bgOf = (el: Element): string => { // effective background behind el (blended over the page ground)
    const g = rgba(C.ground);
    for (let e: Element | null = el; e && e.nodeType === 1; e = e.parentElement) {
      const c = rgba(getComputedStyle(e).backgroundColor);
      if (c[3] > 0) {
        if (c[3] >= 1) return `rgb(${c[0]},${c[1]},${c[2]})`;
        const a = c[3];
        return `rgb(${(c[0] * a + g[0] * (1 - a)) | 0},${(c[1] * a + g[1] * (1 - a)) | 0},${(c[2] * a + g[2] * (1 - a)) | 0})`;
      }
    }
    return C.ground;
  };
  const font = (f: string) => {
    if (f !== curFont && ctx) { ctx.font = f; curFont = f; }
  };

  function colours() {
    const cs = getComputedStyle(root);
    const bs = getComputedStyle(document.body);
    C = {
      ground: bs.backgroundColor,
      ink: bs.color,
      ink3: cs.getPropertyValue('--ink-3').trim() || bs.color,
      line: cs.getPropertyValue('--line').trim() || bs.color,
      mono: cs.getPropertyValue('--mono').trim() || 'monospace',
    };
  }

  function canvas() {
    vw = innerWidth; vh = innerHeight; TOTAL = vh + BAND * RH;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv = document.createElement('canvas');
    cv.className = 'scanfield';
    cv.setAttribute('aria-hidden', 'true');
    cv.width = Math.ceil(vw * dpr);
    cv.height = Math.ceil(vh * dpr);
    document.body.append(cv);
    ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    curFont = '';
    cols = Math.ceil(vw / CW);
    rows = Math.ceil(vh / RH);
    kind = new Uint8Array(cols * rows);
    gl = new Uint8Array(cols * rows);
    for (let i = 0; i < gl.length; i++) gl[i] = ri();
  }

  function mark(r: Box, k: number, padX: number, padY: number) { // flag every field cell that touches rect r
    const c0 = Math.max(0, Math.floor((r.left - padX) / CW)), c1 = Math.min(cols - 1, Math.floor((r.right + padX) / CW));
    const r0 = Math.max(0, Math.floor((r.top - padY) / RH)), r1 = Math.min(rows - 1, Math.floor((r.bottom + padY) / RH));
    for (let y = r0; y <= r1; y++)
      for (let x = c0; x <= c1; x++) {
        const i = y * cols + x;
        if (k > kind[i]) kind[i] = k;
      }
  }

  function measure() {
    // one layout read per letter, once: its box, font size, cover colour and line
    const els = SCAN_TARGETS.flatMap((s) => $$(s)).filter((el) => el.getClientRects().length);
    const range = document.createRange();
    const lines = new Map<string, Box>();
    els.forEach((el, ei) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => (n.nodeValue && n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
      });
      while (walker.nextNode()) {
        const tn = walker.currentNode as Text;
        const pe = tn.parentElement;
        if (!pe) continue;
        const fs = parseFloat(getComputedStyle(pe).fontSize);
        const cover = bgOf(pe);
        const btn = pe.closest('.btn');
        const f = `400 ${Math.round(fs * 0.86)}px ${C.mono}`;
        const v = tn.nodeValue || '';
        for (let i = 0; i < v.length; i++) {
          if (/\s/.test(v[i])) continue;
          range.setStart(tn, i);
          range.setEnd(tn, i + 1);
          const r = range.getClientRects()[0];
          if (!r || r.width < 0.5) continue;
          const k = ei + ':' + Math.round(r.top / 4);
          if (!lines.has(k)) lines.set(k, { left: r.left, right: r.right, top: r.top, bottom: r.bottom });
          const L = lines.get(k)!;
          L.left = Math.min(L.left, r.left); L.right = Math.max(L.right, r.right);
          L.top = Math.min(L.top, r.top); L.bottom = Math.max(L.bottom, r.bottom);
          // whole-pixel box: covers and clears on fractional edges leave anti-aliased seams
          const x0 = Math.floor(r.left), y0 = Math.floor(r.top);
          chars.push({
            i: chars.length, x: x0, y: y0, w: Math.ceil(r.right) - x0, h: Math.ceil(r.bottom) - y0,
            f, cover, btn, k, g: ri(), s: 0, tl: 0, lk: 0,
          });
        }
      }
    });
    chars.forEach((c) => { c.lk = c.y + c.h * LOCK; if (c.y > vh) c.s = 2; });
    lines.forEach((L) => { if (L.top < vh) mark(L, 1, 4, 2); });
    btns = $$(BUTTONS).map((b) => {
      const r = b.getBoundingClientRect();
      const cs = getComputedStyle(b);
      mark(r, 1, 0, 0);
      // the real surface and border, read once with the wait state briefly off (no transition, so the read is final)
      const tr = b.style.transition;
      b.style.transition = 'none';
      b.classList.remove('scan-wait');
      const bg = bgOf(b);
      const bs = getComputedStyle(b);
      const bc = bs.borderTopColor;
      const bw = parseFloat(bs.borderTopWidth) || 0;
      b.classList.add('scan-wait');
      void getComputedStyle(b).backgroundColor;
      b.style.transition = tr;
      return { el: b, r, rad: parseFloat(cs.borderTopLeftRadius) || 0, on: false, bg, bc: bw && rgba(bc)[3] > 0 ? bc : '' };
    });
    const por = document.querySelector('.hero .portrait');
    if (por) mark(por.getBoundingClientRect(), 2, -CW / 2, -RH / 2);
    measured = true;
  }

  function drawChar(c: Char) {
    if (c.s === 2 || !ctx) return;
    if (c.s === 1) {
      const p = Math.min(1, (performance.now() - c.tl) / FADE);
      ctx.clearRect(c.x, c.y, c.w, c.h);
      if (p < 1) { ctx.globalAlpha = (1 - p) * 0.65; ctx.fillStyle = c.cover; ctx.fillRect(c.x, c.y, c.w, c.h); ctx.globalAlpha = 1; }
      else c.s = 2;
      // boxes snap outward, so neighbours can share a pixel column: repaint any still waiting
      for (const n of [chars[c.i - 1], chars[c.i + 1]]) if (n && n.s === 0 && n.k === c.k) drawChar(n);
      return;
    }
    ctx.fillStyle = c.cover;
    ctx.fillRect(c.x, c.y, c.w, c.h);
    // the glyph never spills past its letter's box (maxWidth), so a cleared neighbour stays clean
    font(c.f);
    ctx.fillStyle = C.ink3;
    ctx.fillText(RAMP[c.g], c.x + c.w / 2, c.y + c.h / 2, c.w);
  }

  function region(top: number, bot: number, L: number) { // repaint one strip: ground below the line, field, dissolve band, buttons, letters
    if (!ctx) return;
    top = Math.max(0, Math.floor(top));
    bot = Math.min(vh, Math.ceil(bot));
    if (bot <= top) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, vw, bot - top);
    ctx.clip();
    ctx.clearRect(0, top, vw, bot - top);
    if (bot > L) { ctx.fillStyle = C.ground; ctx.fillRect(0, Math.max(top, L), vw, bot - Math.max(top, L)); }
    font(`400 ${FS}px ${C.mono}`);
    ctx.fillStyle = C.ink;
    for (let y = Math.floor(top / RH), y1 = Math.min(rows - 1, Math.floor((bot - 1) / RH)); y <= y1; y++) {
      const cy = y * RH + RH / 2;
      let a = 1;
      if (cy < L) { const d = (L - cy) / RH; if (d >= BAND) continue; a = 1 - d / BAND; a *= a; }
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x, k = kind[i];
        if (k === 1 || (k === 2 && a < 1)) continue;
        ctx.globalAlpha = FA * a * (k === 2 ? DIM : 1);
        ctx.fillText(RAMP[gl[i]], x * CW + CW / 2, cy);
      }
    }
    ctx.globalAlpha = 1;
    if (bot > L) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, L, vw, vh - L);
      ctx.clip();
      ctx.strokeStyle = C.line;
      ctx.lineWidth = 1;
      btns.forEach((b) => {
        if (b.r.bottom < top || b.r.top > bot) return;
        ctx!.beginPath();
        if (typeof ctx!.roundRect === 'function') ctx!.roundRect(b.r.left + 0.5, b.r.top + 0.5, b.r.width - 1, b.r.height - 1, b.rad);
        else ctx!.rect(b.r.left + 0.5, b.r.top + 0.5, b.r.width - 1, b.r.height - 1);
        // waiting: faint outline; once the line has passed its top: the real surface, continued below the line
        if (b.on) {
          ctx!.fillStyle = b.bg;
          ctx!.fill();
          if (b.bc) { ctx!.strokeStyle = b.bc; ctx!.stroke(); ctx!.strokeStyle = C.line; }
        } else ctx!.stroke();
      });
      ctx.restore();
    }
    chars.forEach((c) => { if (c.y + c.h > top && c.y < bot) drawChar(c); });
    ctx.restore();
  }

  function shimmer(L: number) { // re-roll a few covered field cells, each repainted in place
    if (!ctx) return;
    const r0 = Math.ceil((L + RH) / RH);
    if (r0 >= rows) return;
    const n = Math.round((rows - r0) * cols * REROLL);
    font(`400 ${FS}px ${C.mono}`);
    for (let j = 0; j < n; j++) {
      const y = r0 + ((Math.random() * (rows - r0)) | 0), x = (Math.random() * cols) | 0, i = y * cols + x, k = kind[i];
      if (k === 1) continue;
      gl[i] = ri();
      ctx.fillStyle = C.ground;
      ctx.fillRect(x * CW, y * RH, CW, RH);
      ctx.globalAlpha = FA * (k === 2 ? DIM : 1);
      ctx.fillStyle = C.ink;
      ctx.fillText(RAMP[gl[i]], x * CW + CW / 2, y * RH + RH / 2);
      ctx.globalAlpha = 1;
    }
  }

  function frame(now: number) {
    raf = 0;
    if (!playing || !line) return;
    if (!t0) t0 = now;
    const t = now - t0;
    const L = ease(Math.min(1, t / D)) * TOTAL;
    line.style.transform = `translate3d(0, ${Math.min(L, vh + 2).toFixed(1)}px, 0)`;
    lastL = L;
    btns.forEach((b) => {
      if (!b.on && L >= b.r.top) { // surface returns as the line passes its top
        b.on = true;
        b.el.classList.remove('scan-wait');
        chars.forEach((c) => { if (c.btn === b.el) c.cover = b.bg; });
        region(b.r.top - 1, b.r.bottom + 1, L);
      }
    });
    const reroll = now - lastG > CYCLE;
    if (reroll) lastG = now;
    for (const c of chars) {
      if (c.s === 0 && L >= c.lk) { c.s = 1; c.tl = now; } // locks in the frame the line crosses it
      if (c.s === 0 && reroll) c.g = ri();
    }
    const top = prevL - BAND * RH - RH, bot = L + RH;
    region(top, bot, L);
    prevL = L;
    if (now - lastF > FTICK) { lastF = now; shimmer(L); }
    let left = 0;
    for (const c of chars) {
      if (c.s === 2) continue;
      left++;
      const inside = c.y + c.h > Math.max(0, Math.floor(top)) && c.y < Math.ceil(bot);
      if (!inside && (c.s === 1 || reroll)) drawChar(c);
    }
    if (left || t < D) raf = requestAnimationFrame(frame);
    else finish();
  }

  function unlisten() {
    SKIP_EVENTS.forEach((e) => removeEventListener(e, skip, true));
    removeEventListener('resize', skip);
    clearTimeout(listenTimer);
  }

  function teardown() { // everything the run created, but not the html classes
    playing = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    clearTimeout(fontTimer);
    unlisten();
    btns.forEach((b) => b.el.classList.remove('scan-wait'));
    $$('.btn.scan-wait').forEach((b) => b.classList.remove('scan-wait'));
    if (cv) { cv.remove(); cv = null; ctx = null; }
    chars = []; btns = []; kind = new Uint8Array(0); gl = new Uint8Array(0); measured = false;
  }

  function finish() {
    if (!playing) return;
    teardown();
    root.classList.remove('scan', 'scan-ready');
    root.classList.add('scan-out');
    if (line) {
      const l = line;
      line = null;
      l.style.opacity = '0';
      lineTimer = window.setTimeout(() => { l.remove(); root.classList.remove('scan-out'); }, 360);
    }
  }
  const skip = () => finish();

  function dispose(restore: boolean) {
    const wasPlaying = playing;
    teardown();
    clearTimeout(lineTimer);
    if (line) { line.remove(); line = null; }
    document.querySelectorAll('.scanline, .scanfield').forEach((n) => n.remove());
    root.classList.remove('scan-ready', 'scan-out');
    if (wasPlaying) {
      root.classList.remove('scan-played');
      if (seenSet && seenBefore == null) { try { sessionStorage.removeItem('scan-seen'); } catch { /* private mode */ } }
      if (restore) root.classList.add('scan'); // the next mount (Strict Mode) starts from the same state
      else root.classList.remove('scan');
    }
  }

  function start() { // phase 2: fonts are in, measure the letters, repaint with them, run the sweep
    if (!playing || measured) return;
    measure();
    region(0, vh, 0);
    prevL = 0; lastL = 0; t0 = 0; lastG = 0; lastF = 0;
    raf = requestAnimationFrame(frame);
  }

  function play(waitFonts: boolean) {
    if (playing || reduce) { root.classList.remove('scan'); return; }
    playing = true;
    root.classList.add('scan', 'scan-played');
    try {
      seenBefore = sessionStorage.getItem('scan-seen');
      sessionStorage.setItem('scan-seen', '1');
      seenSet = true;
    } catch { /* private mode */ }
    colours();
    $$(BUTTONS).forEach((b) => b.classList.add('scan-wait'));
    canvas();
    region(0, vh, 0); // phase 1: the whole first screen is field, at once
    line = document.createElement('div');
    line.className = 'scanline';
    line.setAttribute('aria-hidden', 'true');
    document.body.append(line);
    root.classList.add('scan-ready');
    // listen after this tick, so the click or key that started a replay does not end it
    listenTimer = window.setTimeout(() => {
      if (!playing) return;
      SKIP_EVENTS.forEach((e) => addEventListener(e, skip, { capture: true, passive: true, once: true }));
      addEventListener('resize', skip, { once: true });
    }, 0);
    if (!waitFonts) return start();
    const fonts = document.fonts;
    const ready = fonts ? Promise.all([fonts.ready, fonts.load(`400 12px ${C.mono}`).catch(() => {})]) : Promise.resolve();
    Promise.race([ready, new Promise((r) => { fontTimer = window.setTimeout(r, 600); })]).then(start, start);
  }

  // read-only probe for review scripts: the line position of the last frame and each letter state
  const probe = () => ({ L: lastL, vh, chars: chars.map((c) => ({ top: c.y, bottom: c.y + c.h, s: c.s })) });
  return { play, finish, dispose, probe, get playing() { return playing; } };
}
