// A small dithered ripple where you click on the page: a ring of pixels in the
// page's ink that spreads a little and fades. Not on buttons, links, fields, the
// rail or the glass panels, which have their own feedback.
const PX = 3, SIZE = 40;                 // art px; the ripple's canvas is SIZE × SIZE of them
const LIFE = 520;                        // ms
const SKIP = 'a, button, input, textarea, select, label, [role="button"], #rail, .glass-pop, .glass-neck, #hover-card, .xh-stage, .rpo, .comp-card, #comp-peek, .sec-link';
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

export function initClickRipple() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest?.(SKIP)) return;
    const cv = document.createElement('canvas');
    cv.className = 'click-ripple';
    cv.width = cv.height = SIZE;
    cv.style.cssText = `left:${e.clientX - (SIZE * PX) / 2}px;top:${e.clientY - (SIZE * PX) / 2}px;width:${SIZE * PX}px;height:${SIZE * PX}px`;
    document.body.append(cv);
    const ctx = cv.getContext('2d'), img = ctx.createImageData(SIZE, SIZE), buf = new Uint32Array(img.data.buffer);
    const m = getComputedStyle(cv).color.match(/\d+/g) || [0, 0, 0];
    const ink = (0xff000000 | (m[2] << 16) | (m[1] << 8) | +m[0]) >>> 0;
    const t0 = performance.now(), c = SIZE / 2;
    const frame = (now) => {
      const t = Math.min(1, (now - t0) / LIFE), r = 2 + t * (SIZE / 2 - 3), fade = (1 - t) ** 1.4;
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          const k = 1 - Math.abs(Math.hypot(x - c, y - c) - r) / 2.2;
          buf[y * SIZE + x] = k > 0 && k * 1.1 * fade > BAYER[(y & 3) * 4 + (x & 3)] ? ink : 0;
        }
      }
      ctx.putImageData(img, 0, 0);
      if (t < 1) requestAnimationFrame(frame); else cv.remove();
    };
    requestAnimationFrame(frame);
  });
}
