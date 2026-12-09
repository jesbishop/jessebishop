// Blue/white pixel dither wave — UX Pilot lightwave vibe (Bayer cells +
// expanding rings) remapped to whites/cobalt instead of rainbow. Plays when
// agent / project / appearance popups open.

const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

// whites → ice → cobalt → deep blue
const HUES = [
  [255, 255, 255],
  [232, 244, 255],
  [196, 222, 255],
  [140, 186, 255],
  [88, 148, 255],
  [56, 112, 230],
  [36, 78, 190],
  [24, 52, 140],
];
const LEAD = [255, 255, 255];
const TRAIL = [64, 110, 210];
const CORE = [236, 246, 255];

const CELL = 4;
const DURATION = 1.05;

function mix(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function hueAt(t) {
  const x = ((t % 1) + 1) % 1 * HUES.length;
  const i = Math.floor(x);
  return mix(HUES[i], HUES[(i + 1) % HUES.length], x - i);
}

function ease(t) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

/**
 * Run a blue/white dither wave across `host`. Resolves when the pass settles.
 * @param {HTMLElement} host
 * @returns {Promise<void>}
 */
export function playDitherWave(host) {
  if (!host || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return Promise.resolve();
  }

  host.querySelectorAll('.dither-wave').forEach((n) => {
    n._cancel?.();
    n.remove();
  });

  const canvas = document.createElement('canvas');
  canvas.className = 'dither-wave';
  canvas.setAttribute('aria-hidden', 'true');
  const prev = getComputedStyle(host).position;
  if (prev === 'static') host.style.position = 'relative';
  host.append(canvas);

  const ctx = canvas.getContext('2d', { alpha: true });
  const dpr = Math.min(2, Math.max(1, Math.round(devicePixelRatio || 1)));

  function size() {
    const r = host.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  let { w, h } = size();
  const cols = Math.ceil(w / CELL);
  const rows = Math.ceil(h / CELL);
  // origin near bottom-center — matches the UX Pilot arc sweep
  const cx = w * 0.5;
  const cy = h * 0.92;
  const reach = Math.hypot(w, h) * 1.15;
  const start = performance.now();
  let raf = 0;
  let settled = false;

  const finish = () => {
    if (settled) return;
    settled = true;
    cancelAnimationFrame(raf);
    canvas.remove();
    if (prev === 'static') host.style.position = '';
  };

  return new Promise((resolve) => {
    const done = () => {
      finish();
      resolve();
    };

    canvas._cancel = done;

    const paint = (now) => {
      const t = (now - start) / 1000;
      if (t > DURATION + 0.4) {
        done();
        return;
      }

      const front = ease(Math.min(1, t / DURATION)) * reach;
      // wide band so the card fills with concentric dither like the reference
      const band = 70 + 36 * Math.sin(t * 2.6);
      ctx.clearRect(0, 0, w, h);

      const fadeOut = t > DURATION * 0.72 ? 1 - ease((t - DURATION * 0.72) / (DURATION * 0.28 + 0.4)) : 1;

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const px = (x + 0.5) * CELL;
          const py = (y + 0.5) * CELL;
          const dist = Math.hypot(px - cx, py - cy);
          const ahead = dist - front;
          if (ahead > band * 0.65) continue;

          // secondary rings behind the front (tunnel look from the recording)
          const ring = Math.abs(((dist - front * 0.55) % 28) - 14) / 14;
          const ringLit = 1 - ring;

          const along = Math.atan2(py - cy, px - cx) / (Math.PI * 2) + t * 0.1;
          let rgb;
          let lit = 0;

          if (ahead < -14) {
            const kept = Math.max(0, 1 - (-ahead - 14) / 110);
            if (kept < 0.06) continue;
            const edge = Math.min(px, py, w - px, h - py);
            // keep a soft fringe + faint interior rings after the front passes
            const interior = edge > CELL * 2.4 ? ringLit * 0.35 : 1;
            if (interior < 0.08 && edge > CELL * 2.4) continue;
            rgb = mix(TRAIL, LEAD, 0.3 + 0.45 * Math.sin(along * 5 + t * 3.5));
            lit = kept * (0.4 + interior * 0.45) * fadeOut;
          } else {
            const u = ahead < 0 ? 1 + ahead / (band * 0.65) : 1 - ahead / (band * 0.65);
            const strength = ease(Math.max(0, u));
            if (strength < 0.03) continue;
            const lead = ahead > -8 && ahead < 16 ? ease(1 - Math.abs(ahead - 3) / 16) : 0;
            const core = ahead > -5 && ahead < 10 ? Math.exp(-(((ahead - 1) / 8) ** 2)) : 0;
            rgb = hueAt(along * 0.85 + ahead * 0.0015 + ring * 0.08);
            if (lead > 0.15) rgb = mix(rgb, LEAD, lead * 0.9);
            if (core > 0.12) rgb = mix(rgb, CORE, core * 0.75);
            // punch up ring density inside the wave
            lit = Math.min(1, strength * (0.75 + ringLit * 0.45)) * fadeOut;
          }

          const thresh = (BAYER[y & 3][x & 3] + 0.5) / 16;
          const on = lit >= thresh * 0.88 + 0.03;
          if (!on) continue;

          const levels = 6;
          const q = Math.min(levels, Math.floor(lit * levels + thresh)) / levels;
          const shade = 0.5 + 0.5 * q;
          ctx.fillStyle = `rgb(${Math.round(rgb[0] * shade)},${Math.round(rgb[1] * shade)},${Math.round(rgb[2] * shade)})`;
          ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        }
      }

      // bright white sparks riding the front
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2 + t * 1.5;
        const r = front + Math.sin(i * 2.1 + t * 4.5) * 8;
        const sx = cx + Math.cos(a) * r;
        const sy = cy + Math.sin(a) * r * 0.7;
        if (sx < 0 || sy < 0 || sx > w || sy > h) continue;
        const gx = Math.floor(sx / CELL);
        const gy = Math.floor(sy / CELL);
        const spark = Math.max(0, 1 - Math.abs(r - front) / 22) * fadeOut;
        if (spark < 0.3) continue;
        if (BAYER[gy & 3][gx & 3] / 16 > spark) continue;
        ctx.fillStyle = `rgba(255,255,255,${0.5 + spark * 0.5})`;
        ctx.fillRect(gx * CELL, gy * CELL, CELL, CELL);
      }

      raf = requestAnimationFrame(paint);
    };

    raf = requestAnimationFrame(paint);
  });
}
