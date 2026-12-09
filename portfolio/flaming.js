// Flaming Dollar lab: a dollar bill seen through a thermal camera, floating over a Hudson River
// School painting. It idles warm with a heat halo; hover and it catches fire: the heat climbs to
// 451°F, flames rise off the bill, it flutters faster, and the pointer leaves warm marks that
// slowly cool. The component's CSS and mount function below are also exactly what
// "Copy for AI" hands over.

import { mountLab, store } from './complab.js';
import { installCommand, usageSnippet } from './kit/react.js';

// ---- the component: one stylesheet + one function, used here and in the copied code ----
const FDL_CSS = `.fdl { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; outline: none; cursor: default; -webkit-tap-highlight-color: transparent;
  font-family: Inter, system-ui, -apple-system, 'Segoe UI', sans-serif; }
.fdl-art { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 38% 55%; user-select: none; -webkit-user-drag: none; }
.fdl-heat { position: absolute; inset: 0; width: 100%; height: 100%; filter: blur(var(--fdl-soft, .8px)); }
.fdl-cap { position: absolute; left: 6%; right: 6%; top: 50%; margin: 0; translate: 0 -50%; text-align: center; text-wrap: balance; color: #fff;
  font-size: var(--fdl-cap, 32px); font-weight: 400; line-height: 1.15; letter-spacing: -.015em; text-shadow: 0 1px 14px rgb(0 0 0 / .3); pointer-events: none; }
.fdl-meta { position: absolute; bottom: 4%; font-size: var(--fdl-meta, 11px); color: rgb(255 255 255 / .92); font-variant-numeric: tabular-nums; pointer-events: none; }
.fdl-l { left: 3%; } .fdl-r { right: 3%; }
.fdl.bare .fdl-cap, .fdl.bare .fdl-meta { color: inherit; text-shadow: none; }
.fdl [hidden] { display: none; }
.fdl:focus-visible { box-shadow: inset 0 0 0 2px #fff; }`;

// mounts the thermal bill filling `host`; media is { painting: an image url for the background }
function mountFlamingDollar(host, o, media) {
  const root = document.createElement('div');
  root.className = 'fdl';
  root.innerHTML = '<img class="fdl-art" alt="" draggable="false"><canvas class="fdl-heat"></canvas><p class="fdl-cap"></p><span class="fdl-meta fdl-l"></span><span class="fdl-meta fdl-r"></span>';
  const [art, cvs, cap, left, right] = root.children;
  const ctx = cvs.getContext('2d');
  if (!o.still && !host.closest('a, [role="link"]')) {
    root.tabIndex = 0;
    root.setAttribute('role', 'button');
    root.setAttribute('aria-label', `A $${o.note} bill seen through a thermal camera. Press to set it on fire.`);
  }
  host.append(root);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // thermal palettes, cold to hot: [position, r, g, b]
  const PALETTES = {
    rainbow: [[0, 70, 30, 150], [.1, 120, 45, 200], [.22, 228, 72, 196], [.35, 250, 140, 72], [.48, 246, 232, 96], [.6, 196, 236, 92],
      [.72, 72, 178, 78], [.84, 128, 198, 246], [.93, 204, 198, 255], [1, 252, 250, 255]],
    iron: [[0, 20, 10, 60], [.15, 82, 20, 142], [.32, 172, 32, 140], [.48, 228, 72, 58], [.62, 246, 142, 30], [.78, 250, 212, 62], [.9, 255, 246, 172], [1, 255, 255, 255]],
    white: [[0, 40, 40, 44], [.5, 140, 140, 144], [1, 255, 255, 255]],
  };
  // the rainbow's flames read as fire: red where they leave the bill, blue at the tips
  const FLAMES = { rainbow: [[0, 190, 180, 255], [.15, 160, 165, 255], [.3, 100, 170, 245], [.45, 90, 205, 100], [.6, 245, 232, 90], [.76, 252, 150, 50], [.9, 238, 64, 48], [1, 255, 214, 190]] };
  let lut, flut, lutFor = '';
  function ramp(stops) {
    const out = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      const t = i / 255;
      let k = 1;
      while (k < stops.length - 1 && stops[k][0] < t) k++;
      const a = stops[k - 1], b = stops[k], f = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
      const ch = (j) => Math.round(a[j] + (b[j] - a[j]) * f);
      const fa = Math.min(1, Math.max(0, (t - .03) / .15));
      out[i] = ((Math.round(fa * fa * (3 - 2 * fa) * 255) << 24) | (ch(3) << 16) | (ch(2) << 8) | ch(1)) >>> 0;
    }
    return out;
  }
  function buildLut() {
    lut = ramp(PALETTES[o.palette] || PALETTES.rainbow);
    flut = FLAMES[o.palette] ? ramp(FLAMES[o.palette]) : lut;
    lutFor = o.palette;
  }
  const mix = (a, b, k) => {
    const j = 1 - k;
    return ((((a >>> 24) * j + (b >>> 24) * k) << 24) | ((((a >>> 16) & 255) * j + ((b >>> 16) & 255) * k) << 16)
      | ((((a >>> 8) & 255) * j + ((b >>> 8) & 255) * k) << 8) | ((a & 255) * j + (b & 255) * k)) >>> 0;
  };
  const at255 = (T) => T <= 0 ? 0 : T >= 1 ? 255 : (T * 255) | 0;

  // smooth value noise for the shimmering edge of the halo
  const perm = new Uint8Array(512);
  for (let i = 0; i < 256; i++) perm[i] = i;
  for (let i = 255, s = 1337; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = perm[perm[X] + Y], b = perm[perm[X + 1] + Y], c = perm[perm[X] + Y + 1], d = perm[perm[X + 1] + Y + 1];
    return ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v) / 255;
  }

  // the bill's ink as heat: drawn landscape, then turned upright at the size it's shown
  function drawBill(bw, bl) {
    const W = 300, H = 128, src = document.createElement('canvas');
    src.width = W; src.height = H;
    const g = src.getContext('2d'), word = { 1: 'ONE DOLLAR', 20: 'TWENTY DOLLARS', 100: 'ONE HUNDRED DOLLARS' }[o.note] || 'ONE DOLLAR';
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.strokeStyle = g.fillStyle = '#fff';
    g.globalAlpha = .22; g.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      for (let x = 8; x <= W - 8; x += 3) { const y = 14 + i * 12.5 + Math.sin(x * .06 + i) * 4; if (x === 8) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    }
    g.globalAlpha = 1; g.lineWidth = 3; g.strokeRect(5, 5, W - 10, H - 10);
    g.lineWidth = 1; g.strokeRect(11, 11, W - 22, H - 22);
    g.save(); g.beginPath(); g.ellipse(150, 64, 30, 38, 0, 0, Math.PI * 2); g.lineWidth = 3; g.stroke(); g.clip();
    g.globalAlpha = .35; for (let y = 26; y < 104; y += 3) g.fillRect(118, y, 64, 1);
    g.globalAlpha = .85; g.beginPath(); g.ellipse(150, 58, 12, 15, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(122, 104); g.quadraticCurveTo(126, 76, 150, 74); g.quadraticCurveTo(174, 76, 178, 104); g.fill();
    g.restore();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [x, r, label] of [[80, 17, 'B'], [220, 15, '']]) {
      g.lineWidth = 2; g.beginPath(); g.arc(x, 64, r, 0, Math.PI * 2); g.stroke();
      g.globalAlpha = .5; g.lineWidth = 1;
      for (let a = 0; a < 24; a++) { const t = a / 24 * Math.PI * 2; g.beginPath(); g.moveTo(x + Math.cos(t) * r * .45, 64 + Math.sin(t) * r * .45); g.lineTo(x + Math.cos(t) * r * .9, 64 + Math.sin(t) * r * .9); g.stroke(); }
      g.globalAlpha = 1; g.font = `700 ${Math.round(r * .8)}px Georgia, serif`; g.fillText(label, x, 65);
    }
    g.font = `700 ${String(o.note).length > 2 ? 15 : 20}px Georgia, serif`;
    for (const [x, y] of [[30, 29], [270, 29], [30, 99], [270, 99]]) g.fillText(String(o.note), x, y);
    g.font = '700 11px Georgia, serif'; g.fillText('THE UNITED STATES OF AMERICA', 150, 21);
    g.font = '700 11px Georgia, serif'; g.fillText(word, 150, 110);
    g.font = '600 7px monospace'; g.fillText('B 03547211 A', 82, 36); g.fillText('B 03547211 A', 220, 94);
    const out = document.createElement('canvas');
    out.width = bw; out.height = bl;
    const c = out.getContext('2d', { willReadFrequently: true });
    c.imageSmoothingQuality = 'high';
    c.translate(bw, 0); c.rotate(Math.PI / 2); c.drawImage(src, 0, 0, bl, bw);
    const px = c.getImageData(0, 0, bw, bl).data, ink = new Float32Array(bw * bl);
    for (let i = 0; i < ink.length; i++) ink[i] = px[i * 4] / 255;
    return ink;
  }

  let w = 0, h = 0, fw = 0, fh = 0, bw = 0, bl = 0, img, pix, F, P, M, ink;
  let heat = o.still ? Math.max(o.heat, .72) : o.heat, hot = false, forced = 0, ph = .8, ang = o.tilt, lean = 0, t = 0;
  let px = -1, py = -1, inside = false, last = 0, raf = 0, visible = true, readT = 0, fireAcc = 0;

  function dress() {
    if (lutFor !== o.palette) buildLut();
    art.hidden = !o.painting || !media.painting;
    if (!art.hidden && art.getAttribute('src') !== media.painting) art.src = media.painting;
    root.classList.toggle('bare', art.hidden);
    cap.textContent = o.caption;
    cap.hidden = !o.captionOn || !o.caption;
    left.textContent = `$${o.note} · Thermal`;
    left.hidden = right.hidden = !o.readout;
  }
  function layout() {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    w = r.width; h = r.height;
    const scale = Math.max(1.6, Math.sqrt(w * h / (o.still ? 16000 : 56000)));
    fw = Math.max(16, Math.round(w / scale)); fh = Math.max(12, Math.round(h / scale));
    cvs.width = fw; cvs.height = fh;
    img = ctx.createImageData(fw, fh); pix = new Uint32Array(img.data.buffer);
    F = new Float32Array(fw * fh); P = new Float32Array(fw * fh); M = new Float32Array(fw * fh);
    bl = Math.max(8, Math.round(Math.min(fh * .56, fw * 1.05) * o.size)); bw = Math.max(4, Math.round(bl * .425));
    ink = drawBill(bw, bl);
    root.style.setProperty('--fdl-cap', `${Math.max(10, Math.min(44, w * .046)).toFixed(1)}px`);
    root.style.setProperty('--fdl-meta', `${Math.max(8, Math.min(12, w * .016)).toFixed(1)}px`);
    root.style.setProperty('--fdl-soft', `${(scale * .28).toFixed(2)}px`);
    if (o.still) stillFrame(); else render();
  }

  // a warm mark where the pointer is, like a hand on a thermal camera
  function stamp(x, y, amt) {
    const rr = Math.max(1.5, Math.min(fw, fh) * (.035 + .07 * o.touch)), r2 = rr * rr, lim = Math.ceil(rr * 2);
    const x0 = Math.max(0, Math.floor(x - lim)), x1 = Math.min(fw - 1, Math.ceil(x + lim)), y0 = Math.max(0, Math.floor(y - lim)), y1 = Math.min(fh - 1, Math.ceil(y + lim));
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
      const d2 = (xx - x) * (xx - x) + (yy - y) * (yy - y);
      if (d2 < r2 * 4) { const i = yy * fw + xx; P[i] = Math.min(1, P[i] + amt * Math.exp(-d2 / r2)); }
    }
  }
  // flames: heat rises a row at a time, drifting and cooling as it goes, fed by the bill itself
  function fire(dt) {
    fireAcc += dt * 60;
    const n = Math.min(3, Math.floor(fireAcc));
    fireAcc -= n;
    if (o.flame <= 0) { F.fill(0); return; }
    const src = .5 + .5 * heat, tall = Math.max(1.5, fh * (.025 + .42 * heat ** 1.5) * o.flame), decay = src / tall;
    const wind = Math.sin(t * .8) * .3 + Math.sin(t * 2.3) * .12, edge = fw - 1;
    for (let s = 0; s < n; s++) {
      for (let y = 0; y < fh - 1; y++) {
        const row = y * fw, below = row + fw, sway = wind + Math.sin(y * .21 - t * 4.1) * .35;
        for (let x = 0; x < fw; x++) {
          // each row takes the heat from just below, carried sideways by a swaying wind and spread a little
          let fx = x + sway + Math.sin(x * .17 + y * .09 + t * 3.3) * .25;
          fx = fx < 0 ? 0 : fx > edge ? edge : fx;
          const x0 = fx | 0, f = fx - x0, x1 = x0 < edge ? x0 + 1 : x0;
          const c = F[below + x0] * (1 - f) + F[below + x1] * f;
          const spread = c * .7 + (F[below + (x0 > 0 ? x0 - 1 : 0)] + F[below + (x1 < edge ? x1 + 1 : x1)]) * .15;
          // and cools unevenly: a noise field rising with the flames carves them into tongues
          const nz = noise(x * .13, (y + t * 55) * .13);
          const v = spread - decay * (.2 + 2.2 * nz * nz + Math.random() * .3);
          F[row + x] = v > 0 ? v : 0;
        }
      }
      F.fill(0, (fh - 1) * fw);
      for (let i = 0; i < M.length; i++) if (M[i] > 0) { const v = src * M[i] * (.82 + Math.random() * .18); if (F[i] < v) F[i] = v; }
    }
  }
  function render() {
    if (!fw) return;
    const cx = fw * .5, cy = fh * (.57 - .035 * heat), a = ang * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    const flutter = reduce ? o.flutter * .3 : o.flutter;
    const R = Math.max(1.5, bw * .36 * o.halo), reach = R * 2.6, peak = .58;
    const grain = .1 * o.grain, base = .54 + .2 * heat;
    const b0 = Math.min(1, Math.max(0, (heat - .35) / .65)), burn = b0 * b0 * (3 - 2 * b0) * .9, side = burn * .95, lick = bw * .3;
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const i = y * fw + x, dx = x + .5 - cx, dy = y + .5 - cy;
      const along = -dx * sa + dy * ca, across = dx * ca + dy * sa;
      const s = along / bl * Math.PI * 1.6 + ph, wave = Math.sin(s), curl = Math.cos(s);
      const k = 1 - flutter * .14 * curl;
      const u = (across - flutter * bw * .22 * wave) / (bw * k), v = along / bl;
      const ou = Math.abs(u) - .5, ov = Math.abs(v) - .5;
      const g = (Math.random() - .5) * grain;
      if (ou <= 0 && ov <= 0) {
        M[i] = 1;
        const tx = Math.min(bw - 1, ((u + .5) * bw) | 0), ty = Math.min(bl - 1, ((v + .5) * bl) | 0), ik = ink[ty * bw + tx];
        const cool = lut[at255(base + ik * .11 + curl * flutter * .05 + P[i] * .2 + g)];
        // as it heats up the bill itself starts to burn
        pix[i] = burn > 0 ? mix(cool, flut[at255(.42 + .5 * heat + ik * .12 + curl * .04 + P[i] * .15 + g)], burn) : cool;
      } else {
        const d = Math.hypot(Math.max(ou, 0) * bw * k, Math.max(ov, 0) * bl);
        // once it's hot the air along its sides catches too, so flames lick up around it
        M[i] = d < lick ? side * (1 - d / lick) : 0;
        const q = d * (.8 + .4 * noise(x * .09, y * .09 + t * 1.3)) / R;
        let T = d < reach ? peak * Math.exp(-q * q) : 0;
        const p = P[i] * .6, f = F[i];
        if (p > T) T = p;
        const air = lut[at255(T > .03 ? T + g : T)];
        // flames over the halo, blended where they meet so there's no seam
        const w = f > .03 ? Math.min(1, Math.max(0, (f - T) / .16 + .5)) : 0;
        pix[i] = w > 0 ? mix(air, flut[at255(f + g)], w) : air;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  function readout() { right.textContent = `${(68 + 383 * heat ** 1.6 + (Math.random() - .5) * 3 * heat).toFixed(1)}°F`; }
  function step(dt) {
    if (!fw) return;
    const target = hot || forced > 0 ? 1 : o.heat;
    heat += (target - heat) * (1 - Math.exp(-dt / (target > heat ? .35 : Math.max(.1, o.cool / 3))));
    forced -= dt; t += dt;
    if (!reduce) ph += dt * (1.1 + 3.2 * heat);
    ang += (o.tilt + lean - ang) * (1 - Math.exp(-dt / .25));
    const fade = Math.exp(-dt / Math.max(.15, o.cool * .6));
    for (let i = 0; i < P.length; i++) P[i] *= fade;
    if (inside && px >= 0) stamp(px, py, dt * 2.2 * o.touch);
    fire(dt);
    render();
    if ((readT -= dt) <= 0) { readT = .12; readout(); }
  }
  function frame(now) {
    raf = 0;
    const dt = Math.min(.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    step(dt);
    if (visible) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  // a frozen moment for thumbnails: lit, with the flames already up
  function stillFrame() {
    render();
    for (let k = 0; k < 150; k++) fire(1 / 60);
    render(); readout();
  }

  const at = (e) => { const r = root.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  function enter(e) { if (e.pointerType === 'touch') return; const [a, b] = at(e); inside = hot = true; px = a * fw; py = b * fh; }
  function leave(e) { if (e.pointerType === 'touch') return; inside = hot = false; lean = 0; px = -1; }
  function move(e) {
    const [a, b] = at(e), nx = a * fw, ny = b * fh;
    if (px >= 0) {
      const n = Math.min(40, Math.ceil(Math.hypot(nx - px, ny - py) / Math.max(1, Math.min(fw, fh) * .02)));
      for (let k = 1; k <= n; k++) stamp(px + (nx - px) * k / n, py + (ny - py) * k / n, .07 * o.touch);
    }
    px = nx; py = ny;
    lean = (a - .5) * 2 * o.lean;
  }
  function down(e) { if (e.pointerType !== 'touch') return; const [a, b] = at(e); hot = inside = !hot; px = a * fw; py = b * fh; }
  function key(e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hot = !hot; root.setAttribute('aria-pressed', String(hot)); }
    else if (e.key === 'Escape') hot = false;
  }
  const focus = () => { if (root.matches(':focus-visible')) hot = true; };
  const blur = () => { hot = false; };

  const ro = new ResizeObserver(layout);
  const io = new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !raf && !o.still) { last = 0; raf = requestAnimationFrame(frame); }
  });
  dress();
  ro.observe(host);
  if (!o.still) {
    io.observe(root);
    root.addEventListener('pointerenter', enter);
    root.addEventListener('pointerleave', leave);
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerdown', down);
    root.addEventListener('keydown', key);
    root.addEventListener('focus', focus);
    root.addEventListener('blur', blur);
  }
  layout();
  return {
    set(p) {
      const before = o;
      o = { ...o, ...p };
      dress();
      if (before.note !== o.note || before.size !== o.size) layout();
      else if (o.still) stillFrame();
    },
    // lights it for a moment, then lets it cool unless the pointer is on it
    replay() { forced = 1.8; },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      root.remove();
    },
  };
}

// the painting behind it: Thomas Cole, "A View of the Mountain Pass Called the Notch of the White
// Mountains (Crawford Notch)", 1839, public domain. A local copy here, Wikimedia in the copied code.
const PAINTING = 'portfolio/media/crawford-notch.jpg';
const PAINTING_URL = 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Thomas_Cole%2C_A_View_of_the_Mountain_Pass_Called_the_Notch_of_the_White_Mountains_%28Crawford_Notch%29%2C_1839%2C_NGA_50727.jpg/1920px-Thomas_Cole%2C_A_View_of_the_Mountain_Pass_Called_the_Notch_of_the_White_Mountains_%28Crawford_Notch%29%2C_1839%2C_NGA_50727.jpg';
const media = () => ({ painting: PAINTING });

// ---- settings ----------------------------------------------------------------------------
const DEFAULTS = { palette: 'rainbow', note: '1', heat: 0.2, flame: 0.8, halo: 1, flutter: 0.6, tilt: 12, size: 1, touch: 0.6, cool: 1.6, grain: 0.5, lean: 8,
  painting: false, captionOn: false, readout: true, caption: 'Money has a temperature.' };
const SELECTS = [
  ['palette', 'Palette', [['rainbow', 'Rainbow'], ['iron', 'Ironbow'], ['white', 'White Hot']]],
  ['note', 'Bill', [['1', '$1'], ['20', '$20'], ['100', '$100']]],
];
const SLIDERS = [
  ['heat', 'Idle Heat', 0, 0.6, 0.01, (v) => `${Math.round(v * 100)}%`], ['flame', 'Flames', 0, 1.5, 0.05, (v) => `${v.toFixed(2)}×`],
  ['halo', 'Halo', 0.3, 2, 0.05, (v) => `${v.toFixed(2)}×`], ['flutter', 'Flutter', 0, 1.5, 0.05, (v) => v.toFixed(2)],
  ['tilt', 'Tilt', -30, 30, 1, (v) => `${v}°`], ['size', 'Bill Size', 0.6, 1.3, 0.02, (v) => `${Math.round(v * 100)}%`],
  ['touch', 'Hand Heat', 0, 1, 0.05, (v) => `${Math.round(v * 100)}%`], ['cool', 'Cool Down', 0.3, 5, 0.1, (v) => `${v.toFixed(1)}s`],
  ['grain', 'Grain', 0, 1, 0.05, (v) => v.toFixed(2)], ['lean', 'Lean', 0, 20, 1, (v) => `${v}°`],
];
const TOGGLES = [['painting', 'Painting'], ['captionOn', 'Caption'], ['readout', 'Readout']];
const clampN = (v, a, z) => Math.min(z, Math.max(a, +v || 0));
// whatever comes back from the AI (or storage) is forced into range before it's used
function sanitize(n) {
  const s = { ...DEFAULTS };
  for (const [k, , opts] of SELECTS) if (opts.some(([v]) => v === String(n[k]))) s[k] = String(n[k]);
  for (const [k, , min, max, step] of SLIDERS) if (n[k] != null) s[k] = +(Math.round(clampN(n[k], min, max) / step) * step).toFixed(3);
  for (const [k] of TOGGLES) if (typeof n[k] === 'boolean') s[k] = n[k];
  if (typeof n.caption === 'string') s.caption = n.caption.replace(/\s+/g, ' ').trim().slice(0, 80);
  return s;
}

// without the AI, the page reads the prompt for the settings it can recognise
function localFlaming(prompt, base) {
  const p = prompt.toLowerCase(), s = { ...base }, has = (re) => re.test(p);
  if (has(/iron|classic thermal|flir/)) s.palette = 'iron'; else if (has(/white hot|grey|gray|black and white|mono/)) s.palette = 'white'; else if (has(/rainbow/)) s.palette = 'rainbow';
  if (has(/\$?100|hundred/)) s.note = '100'; else if (has(/\$?20\b|twenty/)) s.note = '20'; else if (has(/\$1\b|\bone dollar/)) s.note = '1';
  if (has(/inferno|blaz|huge flame|engulf|raging|more fire|bigger flame/)) s.flame = 1.4; else if (has(/no flame|no fire/)) s.flame = 0; else if (has(/small flame|less fire|subtle/)) s.flame = 0.4;
  if (has(/still|no flutter|calm|flat/)) s.flutter = 0; else if (has(/wind|flutter|wav|flap/)) s.flutter = 1.2;
  if (has(/grain|film|noisy/)) s.grain = 0.9; else if (has(/clean|no grain|smooth/)) s.grain = 0;
  if (has(/no painting|transparent|no background/)) s.painting = false; else if (has(/painting|background/)) s.painting = true;
  if (has(/no caption|no text/)) s.captionOn = false;
  if (has(/hot(ter)?\b|warm(er)?/) && !has(/white hot/)) s.heat = 0.45; else if (has(/cold|cool(er)?\b|frozen|icy/)) s.heat = 0;
  if (has(/big(ger)? bill|large bill/)) s.size = 1.2; else if (has(/small(er)? bill|tiny bill/)) s.size = 0.7;
  const quoted = prompt.match(/["“]([^"”]{1,80})["”]/);
  if (quoted) { s.caption = quoted[1]; s.captionOn = true; }
  return sanitize(s);
}

// ---- the copied code ------------------------------------------------------------------------
function standalone(s) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Flaming Dollar</title>
<style>
body { margin: 0; min-height: 100vh; background: #f4f4f6; color: #18181b; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; }
.stage { position: relative; height: 100vh; overflow: hidden; }
${FDL_CSS}
</style>
</head>
<body>
<div class="stage"></div>
<script>
${mountFlamingDollar.toString()}
// painting: Thomas Cole, "A View of the Mountain Pass Called the Notch of the White Mountains (Crawford Notch)", 1839 (public domain)
mountFlamingDollar(document.querySelector('.stage'), ${JSON.stringify(s)}, {
  painting: '${PAINTING_URL}',
});
</script>
</body>
</html>
`;
}
function agentPrompt(s) {
  return `Build a "flaming dollar" component in exactly this style: a $${s.note} bill seen through a thermal camera, ${s.painting ? 'floating over a full-bleed landscape painting (Thomas Cole\'s Crawford Notch, 1839)' : 'on a transparent background'}${s.captionOn && s.caption ? `, with the caption "${s.caption}" centred over it in light white type` : ''}${s.readout ? `, and small labels in the bottom corners ("$${s.note} · Thermal" and a live temperature readout in °F)` : ''}.

How it looks:
- The bill is upright, tilted ${s.tilt}°, and flutters along its length like a banner. It is drawn in false colour from a ${s.palette === 'iron' ? 'black, purple, red, orange, yellow, white "ironbow"' : s.palette === 'white' ? 'grey to white "white hot"' : 'violet, magenta, orange, yellow, lime, green, sky blue, lavender, white "rainbow"'} thermal palette: its ink reads a little hotter than the paper, so the portrait, seals and border show through.
- A soft heat halo surrounds it, shimmering with rising noise, and fading to transparent through the cold end of the palette. Film grain sits over everything warm.
- Small flames flicker off its top edge while idle.

On hover (a tap on touch screens, focus or Enter on the keyboard) it catches fire: its temperature climbs from ${Math.round(s.heat * 100)}% to full over about a second (the readout climbs toward 451°F), the bill itself starts to burn (${s.palette === 'rainbow' ? 'red-hot, its ink glowing pale pink' : 'toward the hot end of the palette'}), it flutters faster and lifts slightly, and flames lick up its sides and rise off the top as tongues drifting in a gentle wind${s.palette === 'rainbow' ? ', red where they leave the bill and cooling through orange, yellow and green to blue at the tips' : ''}. Model the flames as heat rising a row at a time, spreading a little and cooling unevenly through a rising noise field. The pointer is a heat source too: it leaves warm marks on the bill and in the air that cool over ${s.cool}s, and the bill leans up to ${s.lean}° toward it. Leaving lets everything cool back down.

Settings: idle heat ${s.heat}, flames ${s.flame}×, halo ${s.halo}×, flutter ${s.flutter}, bill size ${Math.round(s.size * 100)}% (56% of the area's height at 100%), hand heat ${s.touch}, cool-down ${s.cool}s, grain ${s.grain}. Render the heat field on a canvas at about a third of the display resolution and let the browser smooth it. Pause when offscreen and respect prefers-reduced-motion (no flutter). Respect the settings exactly; the look should match the reference.

Reference implementation (one self-contained file; split it into a component for my framework and turn the settings and the painting into props):

\`\`\`html
${standalone(s)}\`\`\`
`;
}

// ---- the lab ----------------------------------------------------------------------------------
const PROPS = [
  ['image', 'string', 'Crawford Notch, Thomas Cole', 'The painting behind the bill, as an image URL (passed as media.painting).'],
  ['painting', 'boolean', 'false', 'Show the painting behind the bill. Off, the background is transparent.'],
  ['caption', 'string', `'${DEFAULTS.caption}'`, 'The line of type centred over the bill.'],
  ['palette', "'rainbow' | 'iron' | 'white'", "'rainbow'", 'Thermal colours, cold to hot.'],
  ['note', "'1' | '20' | '100'", "'1'", 'Which bill: its numerals and wording.'],
  ['heat', 'number', '0.2', 'How warm it is while idle, from 0 to 0.6. Hover always takes it to full heat.'],
  ['flame', 'number', '0.8', 'Flame height, as a multiple. 0 turns the flames off.'],
  ['halo', 'number', '1', 'Size of the heat halo around the bill.'],
  ['flutter', 'number', '0.6', 'How much the bill waves along its length.'],
  ['tilt', 'number', '12', 'Resting angle of the bill in degrees.'],
  ['size', 'number', '1', "Bill size; at 1 it's 56% of the area's height."],
  ['touch', 'number', '0.6', 'How much heat the pointer leaves behind, from 0 to 1.'],
  ['cool', 'number', '1.6', 'Seconds to cool down after the pointer leaves.'],
  ['grain', 'number', '0.5', 'Film grain over the warm areas, from 0 to 1.'],
  ['lean', 'number', '8', 'How far, in degrees, the bill leans toward the pointer.'],
  ['captionOn', 'boolean', 'false', 'Show the caption over the bill.'],
  ['readout', 'boolean', 'true', 'Show the corner labels and the live °F readout.'],
];

// the component as an agent gets it, the same as "Copy for AI" (the MCP server serves this)
export function flamingSource(settings = {}) {
  const s = sanitize(settings);
  return { settings: s, html: standalone(s), prompt: agentPrompt(s), props: PROPS, files: { js: `export ${mountFlamingDollar.toString()}\n`, css: FDL_CSS } };
}

// the component as its React version sees it (kit/react.js): the painting is an `image` prop,
// passed to the mount function as media.painting (the `painting` prop is the on/off switch)
export function flamingReactSpec(settings = {}) {
  const keys = Object.keys(DEFAULTS);
  return {
    id: 'flaming-dollar', name: 'Flaming Dollar', fills: true, css: FDL_CSS, mount: mountFlamingDollar, settings: sanitize(settings),
    desc: 'A dollar bill seen through a thermal camera. Hover and it catches fire: the heat climbs to 451°F, flames rise off the bill, and your pointer leaves warm marks that slowly cool.',
    props: PROPS.filter(([k]) => keys.includes(k)).map(([k, t, , about]) => [k, t, about]),
    media: [['image', 'string', 'The painting behind the bill, as an image URL (shown when painting is on).', PAINTING_URL, 'painting']],
  };
}

function injectStyle() {
  if (document.getElementById('fdl-style')) return;
  const st = document.createElement('style');
  st.id = 'fdl-style'; st.textContent = FDL_CSS;
  document.head.append(st);
}
const saved = () => sanitize(store.get('flaming-settings-2') || {});
const rows = (s) => SLIDERS.slice(0, 3).map(([k, label, min, max, , fmt]) => [label, (s[k] - min) / (max - min), fmt(+s[k])]);

// a live bill for the home page card (or a still one when the box is tiny); returns slider values for the hover peek
export function flamingPreview(stage, width) {
  injectStyle();
  stage._fdl?.destroy();
  stage.replaceChildren();
  const s = saved();
  stage._fdl = mountFlamingDollar(stage, { ...s, still: !!width && width < 80 }, media());
  return rows(s);
}

// a small still picture of it, lit, as it was (for the conversation and search)
export function flamingThumb(box, snap) {
  injectStyle();
  box._fdl?.destroy();
  box.replaceChildren();
  box._fdl = mountFlamingDollar(box, { ...sanitize(snap.base?.settings || {}), still: true, captionOn: false, readout: false }, media());
}

export function initFlamingLab(section, { detail = false, compact = null } = {}) {
  injectStyle();
  let s = saved(), fdl = null, view = 'preview';

  const lab = mountLab(section, {
    id: 'flaming-dollar', detail, compact: !!compact, ask: compact?.ask,
    placeholder: 'Describe the heat… try “ironbow inferno on a $100”',
    working: 'Heating it up…',
    stageClass: 'fdl-stage',
    thumb: flamingThumb,
    stageHTML: '',
    panelHTML: `
      ${SELECTS.map(([k, label, opts]) => `<label class="cl-row cl-select"><span>${label}</span><select data-k="${k}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`).join('')}
      ${SLIDERS.map(([k, label, min, max, step]) => `<label class="cl-row cl-slider"><span>${label}</span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" /><i class="cl-fill"></i><output></output></label>`).join('')}
      ${TOGGLES.map(([k, label]) => `<label class="cl-row cl-toggle"><span>${label}</span><input type="checkbox" data-k="${k}" /><i></i></label>`).join('')}`,
    props: PROPS,
    react: {
      install: (variant) => installCommand(location.origin, 'flaming-dollar', Object.fromEntries(Object.entries(s).filter(([k, v]) => v !== DEFAULTS[k])), variant),
      usage: () => usageSnippet(flamingReactSpec(s)),
    },
    filename: () => 'flaming-dollar.html',
    standalone: () => standalone(s),
    agentPrompt: () => agentPrompt(s),
    files: () => ({
      usage: `<link rel="stylesheet" href="flaming-dollar.css" />

<!-- any positioned element works as the area; the bill fills it -->
<div class="stage" style="position: relative; height: 560px"></div>

<script type="module">
  import { mountFlamingDollar } from './flaming-dollar.js';
  const bill = mountFlamingDollar(document.querySelector('.stage'), ${JSON.stringify(s, null, 2).replace(/\n/g, '\n  ')}, {
    painting: '/images/crawford-notch.jpg',
  });
  // later: bill.set({ palette: 'iron' }), bill.replay() or bill.destroy()
</script>
`,
      js: `// flaming-dollar.js: a dollar bill through a thermal camera that catches fire on hover\nexport ${mountFlamingDollar.toString()}\n`,
      css: FDL_CSS + '\n',
    }),
    onView(v) { view = v; mount(); },
    onCustom() { mount(); },
    restart() { fdl?.replay(); },
    settings: () => ({ ...s }),
    snapshot: () => ({ settings: { ...s } }),
    restore(b) { s = sanitize({ ...b.settings }); syncControls(); apply(); },
    applySettings(p) { s = sanitize({ ...s, ...p }); syncControls(); apply(); },
    offline(prompt) {
      s = localFlaming(prompt, s); syncControls(); apply();
      fdl?.replay();
      return 'Set it up here in the page from your words. Connect the AI (ANTHROPIC_API_KEY on the server) to change anything about it.';
    },
    cleanup() { fdl?.destroy(); fdl = null; },
  });
  const { $ } = lab;
  const stage = $('.fdl-stage');

  function mount() {
    fdl?.destroy();
    fdl = view === 'preview' && !lab?.isCustom() ? mountFlamingDollar(stage, s, media()) : null;
  }
  function apply() {
    fdl?.set(s);
    lab.renderCode();
    store.set('flaming-settings-2', s);
  }
  function syncControls() {
    for (const [k] of SELECTS) $(`[data-k="${k}"]`).value = s[k];
    for (const [k, , min, max, , fmt] of SLIDERS) {
      const inp = $(`[data-k="${k}"]`), row = inp.parentElement;
      inp.value = s[k]; row.querySelector('output').textContent = fmt(+s[k]);
      row.querySelector('.cl-fill').style.width = `${((s[k] - min) / (max - min)) * 100}%`;
    }
    for (const [k] of TOGGLES) $(`[data-k="${k}"]`).checked = s[k];
  }

  $('.cl-grid').addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    s[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value;
    syncControls(); apply();
  });
  syncControls(); mount();
}
