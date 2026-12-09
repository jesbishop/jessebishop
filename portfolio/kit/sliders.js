// Picking a value: sliders, a dial, a scrubbable number and a tank gauge.
// Every mount function is self-contained (it's copied out as-is) and returns { set, replay, destroy }.

// ---- Wake Slider ----------------------------------------------------------------------------
function mountWakeSlider(host, o) {
  const root = document.createElement('div');
  root.className = 'wk';
  root.innerHTML = '<canvas></canvas><span class="wk-num"></span>';
  root.tabIndex = 0;
  root.setAttribute('role', 'slider');
  root.setAttribute('aria-label', o.label || 'Value');
  root.setAttribute('aria-valuemin', '0'); root.setAttribute('aria-valuemax', '100');
  host.append(root);
  const cvs = root.firstElementChild, out = root.lastElementChild, ctx = cvs.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let n = 0, h = [], vel = [], v = o.value, W = 0, H = 0, raf = 0, last = 0, drag = false, lastX = 0, lastT = 0, hoverX = -1;

  function size() {
    n = Math.round(o.bars);
    h = new Float32Array(n); vel = new Float32Array(n);
    W = n * (o.barWidth + o.gap) - o.gap; H = o.height + o.wakeHeight * 2;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cvs.width = W * dpr; cvs.height = H * dpr; cvs.style.width = `${W}px`; cvs.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  const idx = () => Math.min(n - 1, Math.max(0, Math.round(v / 100 * n) - 1));
  function draw() {
    ctx.clearRect(0, 0, W, H);
    const ink = getComputedStyle(root).color, lit = Math.round(v / 100 * n);
    for (let i = 0; i < n; i++) {
      const lens = hoverX >= 0 && !drag ? Math.max(0, 1 - Math.abs(i * (o.barWidth + o.gap) - hoverX) / 26) * 4 : 0;
      const bh = Math.max(2, Math.min(H, o.height + h[i] + lens)), x = i * (o.barWidth + o.gap);
      ctx.globalAlpha = i < lit ? 1 : 0.16;
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.roundRect(x, (H - bh) / 2, o.barWidth, bh, Math.min(o.barWidth / 2, 1.5));
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    out.textContent = Math.round(v);
    root.setAttribute('aria-valuenow', String(Math.round(v)));
  }
  // the bars are a damped string: a disturbance spreads to the neighbours and dies down
  function tick(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    const steps = 3, d = dt / steps, k = 900 * o.spread, damp = 9, pull = 120;
    let energy = 0;
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < n; i++) {
        const l = i > 0 ? h[i - 1] : 0, r = i < n - 1 ? h[i + 1] : 0;
        vel[i] += (k * (l + r - 2 * h[i]) - pull * h[i] - damp * vel[i]) * d;
      }
      for (let i = 0; i < n; i++) { h[i] += vel[i] * d; if (h[i] < 0) { h[i] *= 0.5; vel[i] *= -0.3; } if (h[i] > o.wakeHeight) { h[i] = o.wakeHeight; vel[i] = 0; } }
    }
    for (let i = 0; i < n; i++) energy += Math.abs(h[i]) + Math.abs(vel[i]) * 0.02;
    draw();
    raf = energy > 0.05 || drag || hoverX >= 0 ? requestAnimationFrame(tick) : 0;
  }
  const run = () => { if (!raf && !o.still) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function kick(speed) {
    if (reduce) return;
    const i = idx(), push = Math.min(o.wakeHeight * 6, speed * o.wake * 0.05);
    for (let j = -1; j <= 1; j++) if (vel[i + j] != null) vel[i + j] += push * (j ? 0.5 : 1);
    run();
  }
  function fromX(x) { const r = cvs.getBoundingClientRect(); return Math.min(100, Math.max(0, (x - r.left) / r.width * 100)); }
  function down(e) { drag = true; root.setPointerCapture(e.pointerId); lastX = e.clientX; lastT = e.timeStamp; v = fromX(e.clientX); kick(200); draw(); }
  function move(e) {
    const r = cvs.getBoundingClientRect();
    hoverX = (e.clientX - r.left) / (r.width / W);
    if (drag) {
      const dt = Math.max(1, e.timeStamp - lastT), speed = Math.abs(e.clientX - lastX) / dt * 1000;
      lastX = e.clientX; lastT = e.timeStamp;
      v = fromX(e.clientX); kick(speed);
    }
    run();
  }
  function up() { drag = false; }
  function leave() { hoverX = -1; run(); }
  function key(e) {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key] ?? (e.key === 'Home' ? -100 : e.key === 'End' ? 100 : 0);
    if (!d) return;
    e.preventDefault();
    v = Math.min(100, Math.max(0, Math.round(v) + d * (e.shiftKey ? 10 : 1)));
    kick(Math.abs(d) * 220); draw();
  }
  if (o.still) { root.style.pointerEvents = 'none'; root.tabIndex = -1; }
  else {
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move);
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('pointerleave', leave);
    root.addEventListener('keydown', key);
  }
  size();
  return {
    set(p) { o = { ...o, ...p }; if (!drag && 'value' in p) v = o.value; size(); },
    replay() {
      const from = v, to = v > 50 ? 12 : 88, t0 = performance.now(), dur = 900;
      const step = (now) => {
        if (!root.isConnected) return;
        const t = Math.min(1, (now - t0) / dur), e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        const nv = from + (to - from) * e;
        kick(Math.abs(nv - v) * 60 * 12); v = nv; draw();
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const wakeSlider = {
  id: 'wake-slider', name: 'Wake Slider', category: 'Controls', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Thumbless range slider of thin bars where drag speed raises a wake that ripples out along the bars. Hovering lifts them like a lens.',
  about: 'a thumbless range slider drawn as a row of thin vertical bars: the bars up to the value are ink, the rest faint, with the number beside it. Dragging sets the value, and the faster you drag the taller the wake you raise: the bars at the handle jump and the disturbance ripples outward along the row like a plucked string before settling. Hovering raises the bars near the pointer slightly, like a lens.',
  feel: (s) => `${s.bars} bars, ${s.barWidth}px wide with ${s.gap}px gaps, ${s.height}px tall. The wake is a damped wave on the bar heights (spread ${s.spread}), kicked in proportion to drag speed (wake ${s.wake}) and capped at ${s.wakeHeight}px. Keyboard: arrows ±1, Shift ×10, Page Up/Down, Home/End; role="slider" with aria values.`,
  css: `.wk { display: inline-flex; align-items: center; gap: 14px; font-family: inherit; touch-action: none; cursor: ew-resize; outline: none; border-radius: 6px; }
.wk:focus-visible { box-shadow: 0 0 0 2px currentColor; }
.wk canvas { display: block; }
.wk-num { min-width: 3ch; font-size: 12px; font-variant-numeric: tabular-nums; opacity: .55; }`,
  mount: mountWakeSlider,
  defaults: { value: 52, bars: 40, barWidth: 2, gap: 3, height: 16, wakeHeight: 18, wake: 0.6, spread: 0.6, label: 'Volume' },
  controls: [
    ['value', 'Value', 'range', 0, 100, 1], ['bars', 'Bars', 'range', 12, 72, 1], ['barWidth', 'Bar Width', 'range', 1, 5, 0.5, 'px'], ['gap', 'Gap', 'range', 1, 6, 0.5, 'px'],
    ['height', 'Height', 'range', 6, 32, 1, 'px'], ['wakeHeight', 'Wake Height', 'range', 0, 40, 1, 'px'], ['wake', 'Wake', 'range', 0, 1, 0.05], ['spread', 'Ripple', 'range', 0.1, 1, 0.05],
    ['label', 'Label', 'text', 30],
  ],
  props: { value: 'The value, 0 to 100.', wake: 'How much drag speed raises the bars.', wakeHeight: 'The tallest the wake can get.', spread: 'How far the wake ripples along the row.', label: 'Accessible name.' },
};

// ---- Water Slider ---------------------------------------------------------------------------
function mountWaterSlider(host, o) {
  const root = document.createElement('div');
  root.className = 'wa';
  root.tabIndex = 0;
  root.setAttribute('role', 'slider');
  root.setAttribute('aria-label', o.label || 'Value');
  root.setAttribute('aria-valuemin', '0'); root.setAttribute('aria-valuemax', '100');
  root.innerHTML = '<canvas></canvas>';
  host.append(root);
  const cvs = root.firstElementChild, ctx = cvs.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, v = o.value, x = 0, vx = 0, tilt = 0, vt = 0, wave = 0, ph = 0, raf = 0, last = 0, drag = false, bubbles = [], t = 0;

  function size() {
    W = o.width; H = o.height;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cvs.width = W * dpr; cvs.height = H * dpr; cvs.style.width = `${W}px`; cvs.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.style.borderRadius = `${o.radius}px`;
    if (!drag) x = v / 100 * W;
    draw();
  }
  function surface(y) { return x + tilt * (y - H / 2) + Math.sin(y / H * Math.PI * 2 + ph) * wave + Math.sin(y / H * Math.PI * 5 - ph * 1.7) * wave * 0.35; }
  function draw() {
    const ink = getComputedStyle(root).color;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(0, 0, W, H, o.radius); ctx.clip();
    ctx.fillStyle = ink; ctx.globalAlpha = 0.08; ctx.fillRect(0, 0, W, H);
    // the water: up to a wavy front that leans with the drag
    ctx.globalAlpha = 1; ctx.fillStyle = o.color;
    ctx.beginPath(); ctx.moveTo(0, 0);
    for (let y = 0; y <= H; y += 2) ctx.lineTo(Math.max(0, surface(y)), y);
    ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    // a lighter band of foam just behind the front
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff';
    ctx.beginPath();
    for (let y = 0; y <= H; y += 2) ctx.lineTo(Math.max(0, surface(y)), y);
    for (let y = H; y >= 0; y -= 2) ctx.lineTo(Math.max(0, surface(y) - 3 - wave * 0.4), y);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.55;
    for (const b of bubbles) { if (b.x < surface(b.y) - 3) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); } }
    ctx.restore();
    // the number sits on top, white over the water and ink over the rest
    ctx.font = `600 ${Math.round(H * 0.32)}px system-ui, sans-serif`;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
    const label = `${Math.round(v)}%`, tx = W - 14, ty = H / 2 + 1;
    ctx.globalAlpha = 0.7; ctx.fillStyle = ink; ctx.fillText(label, tx, ty);
    ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0);
    for (let y = 0; y <= H; y += 2) ctx.lineTo(Math.max(0, surface(y)), y);
    ctx.lineTo(0, H); ctx.closePath(); ctx.clip();
    ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.fillText(label, tx, ty);
    ctx.restore();
    ctx.globalAlpha = 1;
    root.setAttribute('aria-valuenow', String(Math.round(v)));
  }
  function tick(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now; t += dt;
    const target = v / 100 * W, k = 160, c = 2 * Math.sqrt(k) * (1 - o.slosh * 0.75);
    const ax = -k * (x - target) - c * vx;
    vx += ax * dt; x += vx * dt;
    // the front leans against the motion and wobbles back
    vt += (-220 * tilt - 9 * vt - vx * 0.004 * o.slosh) * dt; tilt += vt * dt;
    wave += (Math.min(9, Math.abs(vx) * 0.012 * o.slosh) - wave) * Math.min(1, dt * 3);
    ph += dt * (4 + Math.abs(vx) * 0.02);
    if (o.bubbles && Math.random() < dt * 6 * o.bubbles && x > 12) bubbles.push({ x: Math.random() * (x - 8), y: H + 3, r: 0.8 + Math.random() * 1.6, s: 10 + Math.random() * 18 });
    bubbles = bubbles.filter((b) => (b.y -= b.s * dt) > -4);
    draw();
    const busy = Math.abs(x - target) > 0.2 || Math.abs(vx) > 0.5 || Math.abs(tilt) > 0.001 || wave > 0.1 || bubbles.length || drag || o.bubbles;
    raf = busy && !reduce ? requestAnimationFrame(tick) : 0;
  }
  const run = () => { if (!raf && !o.still) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function fromX(cx) { const r = cvs.getBoundingClientRect(); return Math.min(100, Math.max(0, (cx - r.left) / r.width * 100)); }
  function down(e) { drag = true; root.setPointerCapture(e.pointerId); v = fromX(e.clientX); run(); }
  function move(e) { if (drag) { v = fromX(e.clientX); run(); } }
  function up() { drag = false; run(); }
  function key(e) {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    v = Math.min(100, Math.max(0, Math.round(v) + d * (e.shiftKey ? 10 : 2)));
    if (reduce) { x = v / 100 * W; draw(); } else run();
  }
  if (o.still) { root.style.pointerEvents = 'none'; root.tabIndex = -1; }
  else {
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move);
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('keydown', key);
  }
  size(); run();
  return {
    set(p) { o = { ...o, ...p }; if ('value' in p && !drag) v = o.value; size(); run(); },
    replay() { v = v > 50 ? 15 : 85; run(); setTimeout(() => { if (root.isConnected) { v = 52; run(); } }, 1300); },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const waterSlider = {
  id: 'water-slider', name: 'Water Slider', category: 'Controls', added: '2026-11-11', ratio: '4 / 3',
  desc: 'A slider filled with water: the front sloshes and leans as you drag, bubbles drift up, and the number turns white where the water covers it.',
  about: 'a wide rounded slider whose fill is water. The fill chases the pointer on a spring, and its front edge is a liquid surface that leans back against the motion, wobbles in waves while it settles and has a light band of foam. Small bubbles drift up through the water. The percentage sits at the right end and is drawn white wherever the water covers it, ink elsewhere.',
  feel: (s) => `${s.width}×${s.height}px, radius ${s.radius}px, water ${s.color}. The front follows the value on a spring (slosh ${s.slosh}): it leans against the motion and grows waves with speed, then settles. Bubbles ${s.bubbles ? 'rise continuously' : 'are off'}. Arrow keys step it (Shift ×5); role="slider".`,
  css: `.wa { display: inline-block; line-height: 0; font-family: inherit; touch-action: none; cursor: ew-resize; outline: none; }
.wa:focus-visible { box-shadow: 0 0 0 2px var(--kit-bg, #fff), 0 0 0 4px currentColor; }
.wa canvas { display: block; }`,
  mount: mountWaterSlider,
  defaults: { value: 52, width: 260, height: 44, radius: 14, slosh: 0.7, bubbles: 0.6, color: '#0090ff', label: 'Fill' },
  controls: [
    ['value', 'Value', 'range', 0, 100, 1], ['width', 'Width', 'range', 140, 360, 2, 'px'], ['height', 'Height', 'range', 24, 72, 1, 'px'],
    ['radius', 'Radius', 'range', 0, 36, 1, 'px'], ['slosh', 'Slosh', 'range', 0, 1, 0.05], ['bubbles', 'Bubbles', 'range', 0, 1, 0.05],
    ['color', 'Water', 'color'], ['label', 'Label', 'text', 30],
  ],
  props: { slosh: 'How much the front leans and waves while it moves.', bubbles: 'How many bubbles drift up through the water.', color: 'The water colour.' },
};

// ---- Comet Dial -----------------------------------------------------------------------------
function mountCometDial(host, o) {
  const root = document.createElement('div');
  root.className = 'cd';
  root.tabIndex = 0;
  root.setAttribute('role', 'slider');
  root.setAttribute('aria-label', o.label || 'Value');
  root.setAttribute('aria-valuemin', '0'); root.setAttribute('aria-valuemax', '100');
  root.innerHTML = '<canvas></canvas><span class="cd-num"><b></b><small>%</small></span>';
  host.append(root);
  const cvs = root.querySelector('canvas'), ctx = cvs.getContext('2d'), num = root.querySelector('b');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let S = 0, v = o.value, w = 0, raf = 0, last = 0, drag = false, prevA = 0, glow = [];
  const TAU = Math.PI * 2;

  function size() {
    S = o.size;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cvs.width = S * dpr; cvs.height = S * dpr; cvs.style.width = cvs.style.height = `${S}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.style.width = root.style.height = `${S}px`;
    root.style.setProperty('--cd-fs', `${Math.round(S * 0.16)}px`);
    glow = new Float32Array(Math.round(o.ticks));
    draw();
  }
  const angleOf = (val) => -Math.PI / 2 + val / 100 * TAU;
  function draw() {
    const ink = getComputedStyle(root).color, comet = o.color === '#000000' ? ink : o.color, n = glow.length, c = S / 2, r = S / 2 - 10, head = angleOf(v);
    ctx.clearRect(0, 0, S, S);
    ctx.strokeStyle = ink; ctx.lineCap = 'round';
    // the tick ring: lit up to the value, and ticks the comet just passed still glow a little
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i / n * TAU, lit = i / n * 100 <= v;
      ctx.globalAlpha = lit ? 0.85 : 0.14 + glow[i] * 0.6;
      ctx.lineWidth = i % 5 ? 1.4 : 2;
      const r0 = r - (i % 5 ? 6 : 9);
      ctx.beginPath(); ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); ctx.stroke();
    }
    // the comet: a tapering arc behind the head, longer the faster it spins
    const tail = Math.min(TAU * 0.85, 0.08 + Math.abs(w) * 0.0045 * o.tail), dir = w >= 0 ? 1 : -1, seg = 28, rr = r + 6;
    for (let k = 0; k < seg; k++) {
      const f0 = k / seg, f1 = (k + 1) / seg;
      ctx.globalAlpha = f1 * f1 * 0.9;
      ctx.lineWidth = 1 + f1 * 3.5;
      ctx.strokeStyle = comet;
      ctx.beginPath(); ctx.arc(c, c, rr, head - dir * tail * (1 - f0), head - dir * tail * (1 - f1), dir < 0); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.fillStyle = comet;
    ctx.beginPath(); ctx.arc(c + Math.cos(head) * rr, c + Math.sin(head) * rr, 5.5, 0, TAU); ctx.fill();
    num.textContent = Math.round(v);
    root.setAttribute('aria-valuenow', String(Math.round(v)));
  }
  function tick(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    if (!drag) {
      // a flick keeps spinning and slows down; the ends bounce it back
      const before = v;
      v += w / 360 * 100 * dt;
      w *= Math.exp(-dt * (1.2 + o.friction * 5));
      if (v < 0 || v > 100) { v = v < 0 ? 0 : 100; w = -w * 0.35; }
      if (Math.round(before) !== Math.round(v)) passed(before, v);
    } else w *= Math.exp(-dt * 8);
    for (let i = 0; i < glow.length; i++) glow[i] *= Math.exp(-dt * 2.5);
    draw();
    const busy = drag || Math.abs(w) > 2 || glow.some((g) => g > 0.02);
    raf = busy ? requestAnimationFrame(tick) : 0;
    if (!busy) { w = 0; draw(); }
  }
  function passed(a, b) { const n = glow.length; for (let i = Math.floor(Math.min(a, b) / 100 * n); i <= Math.ceil(Math.max(a, b) / 100 * n) && i < n; i++) if (i >= 0) glow[i] = 1; }
  const run = () => { if (!raf && !o.still && !reduce) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const pointerAngle = (e) => { const r = cvs.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
  let lastT = 0;
  function down(e) { drag = true; root.setPointerCapture(e.pointerId); prevA = pointerAngle(e); lastT = e.timeStamp; w = 0; run(); }
  function move(e) {
    if (!drag) return;
    const a = pointerAngle(e);
    let d = a - prevA;
    if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
    prevA = a;
    const before = v, dt = Math.max(1, e.timeStamp - lastT) / 1000;
    lastT = e.timeStamp;
    v = Math.min(100, Math.max(0, v + d / TAU * 100));
    w = w * 0.6 + (d * 180 / Math.PI / dt) * 0.4;
    passed(before, v);
    if (reduce) draw();
  }
  function up() { drag = false; run(); }
  function key(e) {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const before = v;
    v = Math.min(100, Math.max(0, Math.round(v) + d * (e.shiftKey ? 10 : 1)));
    passed(before, v); w = d * 40; run(); draw();
  }
  if (o.still) { root.style.pointerEvents = 'none'; root.tabIndex = -1; }
  else {
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move);
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('keydown', key);
  }
  size();
  return {
    set(p) { o = { ...o, ...p }; if ('value' in p && !drag) v = o.value; size(); },
    replay() { w = v > 50 ? -620 : 620; run(); },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const cometDial = {
  id: 'comet-dial', name: 'Comet Dial', category: 'Controls', added: '2026-11-11', ratio: '1 / 1',
  desc: 'Tick-ring dial you turn or flick by angle: a comet streaks behind its lit head, ticks it passes keep glowing, and a flick spins on and bounces off the ends.',
  about: 'a round dial: a ring of ticks (every fifth one longer) lit in ink up to the value, the number in the middle. A coloured head sits on the ring at the value with a comet tail behind it that grows with the spin speed. You turn it by dragging around the centre; flick it and it keeps spinning, slowing with friction and bouncing off 0 and 100. Ticks the head passes over glow briefly and fade.',
  feel: (s) => `${s.size}px across with ${s.ticks} ticks. The tail length is proportional to angular speed (tail ${s.tail}); after a flick the speed decays with friction ${s.friction} and reverses at the ends with 35% bounce. Arrow keys step it; role="slider".`,
  css: `.cd { position: relative; display: grid; place-items: center; font-family: inherit; touch-action: none; cursor: grab; outline: none; border-radius: 50%; }
.cd:active { cursor: grabbing; } .cd:focus-visible { box-shadow: 0 0 0 2px currentColor; }
.cd canvas { position: absolute; inset: 0; }
.cd-num { position: relative; display: flex; align-items: baseline; gap: 1px; font-variant-numeric: tabular-nums; pointer-events: none; }
.cd b { font-size: var(--cd-fs, 30px); font-weight: 600; letter-spacing: -.02em; } .cd small { font-size: 12px; opacity: .5; }`,
  mount: mountCometDial,
  defaults: { value: 62, size: 180, ticks: 60, tail: 0.6, friction: 0.35, color: '#000000', label: 'Level' },
  controls: [
    ['value', 'Value', 'range', 0, 100, 1], ['size', 'Size', 'range', 120, 280, 2, 'px'], ['ticks', 'Ticks', 'range', 24, 120, 4],
    ['tail', 'Comet Tail', 'range', 0, 1.5, 0.05], ['friction', 'Friction', 'range', 0, 1, 0.05], ['color', 'Comet', 'color'], ['label', 'Label', 'text', 30],
  ],
  props: { tail: 'How long the comet tail gets at speed.', friction: 'How quickly a flick slows down.', color: 'Colour of the head and its tail; black (#000000) follows the text colour.' },
};

// ---- Scrub Field ----------------------------------------------------------------------------
function mountScrubField(host, o) {
  const root = document.createElement('div');
  root.className = 'sf';
  root.innerHTML = `<span class="sf-badge" aria-hidden="true"><span></span></span><div class="sf-chip" tabindex="0" role="spinbutton"><span class="sf-label"></span><span class="sf-val"></span><input class="sf-input" inputmode="decimal" hidden></div><div class="sf-ruler" aria-hidden="true"></div>`;
  host.append(root);
  const chip = root.querySelector('.sf-chip'), label = root.querySelector('.sf-label'), val = root.querySelector('.sf-val'), input = root.querySelector('input');
  const badge = root.querySelector('.sf-badge > span'), ruler = root.querySelector('.sf-ruler');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  o = { ...o, step: +o.step || 1 };
  let v = o.value, start = 0, sx = 0, moved = false, drag = false, over = 0, anim = null;
  const clamp = (x) => Math.min(o.max, Math.max(o.min, x));
  const fmt = (x) => `${+x.toFixed(o.step < 1 ? 1 : 0)}${o.unit}`;
  function render() {
    label.textContent = o.label; val.textContent = fmt(v);
    chip.setAttribute('aria-valuenow', String(v)); chip.setAttribute('aria-valuemin', String(o.min)); chip.setAttribute('aria-valuemax', String(o.max));
    chip.setAttribute('aria-label', o.label);
    // ruler ticks scroll under the chip with the value
    ruler.style.backgroundPosition = `${-(v / o.step) * 6}px 0`;
  }
  function down(e) {
    if (!input.hidden) return;
    drag = true; moved = false; sx = e.clientX; start = v; over = 0;
    chip.setPointerCapture(e.pointerId);
    anim?.cancel();
  }
  function move(e) {
    if (!drag) return;
    const dx = e.clientX - sx;
    if (!moved && Math.abs(dx) < 3) return;
    if (!moved) { moved = true; root.classList.add('scrub'); }
    const fine = e.altKey ? 0.2 : 1, raw = start + Math.round(dx / o.sensitivity * fine) * o.step;
    v = clamp(raw);
    // past a limit the chip stretches like a rubber band, with diminishing give
    const extra = (raw - v) / o.step * o.sensitivity / fine;
    over = Math.sign(extra) * 40 * (1 - Math.exp(-Math.abs(extra) / 80)) * o.rubber;
    chip.style.transform = `translateX(${over.toFixed(1)}px) scaleX(${(1 + Math.abs(over) / 400).toFixed(3)})`;
    chip.style.transformOrigin = over > 0 ? 'left center' : 'right center';
    const d = v - start;
    badge.textContent = d ? `${d > 0 ? '+' : '−'}${fmt(Math.abs(d)).replace(o.unit, '')}` : '0';
    render();
  }
  function up() {
    if (!drag) return;
    drag = false;
    root.classList.remove('scrub');
    if (!moved) { edit(); return; }
    if (over && !reduce) anim = chip.animate([{ transform: chip.style.transform }, { transform: `translateX(${(-over * 0.18).toFixed(1)}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    chip.style.transform = '';
    over = 0;
  }
  function edit() {
    input.hidden = false; val.hidden = true;
    input.value = +v.toFixed(o.step < 1 ? 1 : 0);
    input.focus(); input.select();
  }
  function commit(ok) {
    if (input.hidden) return;
    if (ok) { const n = parseFloat(input.value); if (Number.isFinite(n)) v = clamp(Math.round(n / o.step) * o.step); }
    input.hidden = true; val.hidden = false;
    render(); chip.focus();
  }
  function key(e) {
    if (e.target === input) {
      if (e.key === 'Enter') { e.preventDefault(); commit(true); } else if (e.key === 'Escape') commit(false);
      return;
    }
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); v = clamp(v + d * o.step * (e.shiftKey ? 10 : 1)); render(); }
    else if (e.key === 'Enter') { e.preventDefault(); edit(); }
  }
  if (o.still) { root.style.pointerEvents = 'none'; chip.tabIndex = -1; }
  else {
    chip.addEventListener('pointerdown', down); chip.addEventListener('pointermove', move);
    chip.addEventListener('pointerup', up); chip.addEventListener('pointercancel', up);
    chip.addEventListener('keydown', key); input.addEventListener('blur', () => commit(true));
  }
  render();
  return {
    set(p) { o = { ...o, ...p, step: +(p.step ?? o.step) || 1 }; v = clamp('value' in p ? o.value : v); render(); },
    replay() {
      const from = v, to = o.max + (o.max - o.min) * 0.25, t0 = performance.now();
      root.classList.add('scrub');
      const step = (now) => {
        if (!root.isConnected) return;
        const t = Math.min(1, (now - t0) / 1100), e = Math.sin(t * Math.PI);
        const raw = from + (to - from) * e;
        v = clamp(Math.round(raw / o.step) * o.step);
        const extra = (raw - v) / o.step * o.sensitivity;
        over = 40 * (1 - Math.exp(-Math.max(0, extra) / 80)) * o.rubber;
        chip.style.transform = `translateX(${over.toFixed(1)}px) scaleX(${(1 + over / 400).toFixed(3)})`; chip.style.transformOrigin = 'left center';
        badge.textContent = `+${fmt(v - from).replace(o.unit, '')}`;
        render();
        if (t < 1) requestAnimationFrame(step); else { chip.style.transform = ''; root.classList.remove('scrub'); v = from; render(); }
      };
      requestAnimationFrame(step);
    },
    destroy() { root.remove(); },
  };
}

export const scrubField = {
  id: 'scrub-field', name: 'Scrub Field', category: 'Controls', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Number chip you drag to scrub, with a delta badge, a ruler that slides underneath and rubber-band limits. Click to type.',
  about: 'a compact number field ("Radius 24px") styled as a chip. Dragging it sideways scrubs the value in steps; a small badge above shows the change ("+8") and a fine ruler slides underneath like a tape measure. Past the min or max the value stops and the chip stretches like a rubber band with diminishing give, springing back on release. A plain click turns it into a text input to type a number.',
  feel: (s) => `Range ${s.min} to ${s.max} in steps of ${s.step}, ${s.sensitivity}px of drag per step (hold Alt for 5× finer). Rubber ${s.rubber}: the overshoot eases toward 40px. Arrow keys step (Shift ×10), Enter edits, Escape cancels; role="spinbutton".`,
  css: `.sf { position: relative; display: inline-grid; justify-items: center; gap: 6px; font-family: inherit; font-size: 13px; }
.sf-chip { display: inline-flex; align-items: center; gap: 10px; min-width: 132px; justify-content: space-between; padding: 8px 12px; border-radius: 10px; background: color-mix(in srgb, currentColor 8%, transparent);
  cursor: ew-resize; user-select: none; touch-action: none; outline: none; transition: background-color .2s; }
.sf-chip:hover, .sf.scrub .sf-chip { background: color-mix(in srgb, currentColor 13%, transparent); }
.sf-chip:focus-visible { box-shadow: 0 0 0 2px currentColor; }
.sf-label { opacity: .55; } .sf-val { font-weight: 600; font-variant-numeric: tabular-nums; }
.sf-input { width: 6ch; margin: -2px 0; padding: 2px 4px; border: 0; border-radius: 5px; font: inherit; font-weight: 600; text-align: right; color: inherit; background: var(--kit-bg, #fff); outline: 2px solid currentColor; }
.sf-badge { position: absolute; bottom: calc(100% + 4px); padding: 3px 7px; border-radius: 999px; font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums;
  color: inherit; background: currentColor; opacity: 0; translate: 0 4px; scale: .8; transition: opacity .15s, translate .2s, scale .2s; pointer-events: none; }
.sf-ruler { width: 132px; height: 8px; opacity: 0; transition: opacity .2s; pointer-events: none;
  background-image: repeating-linear-gradient(90deg, currentColor 0 1px, transparent 1px 6px); -webkit-mask: linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent); mask: linear-gradient(90deg, transparent, #000 30%, #000 70%, transparent); }
.sf-badge > span { color: var(--kit-bg, #fff); }
.sf.scrub .sf-badge { opacity: 1; translate: 0 0; scale: 1; } .sf.scrub .sf-ruler { opacity: .35; }`,
  mount: mountScrubField,
  defaults: { label: 'Radius', value: 24, min: 0, max: 64, step: '1', unit: 'px', sensitivity: 4, rubber: 0.7 },
  controls: [
    ['value', 'Value', 'range', 0, 200, 1], ['min', 'Min', 'range', 0, 100, 1], ['max', 'Max', 'range', 10, 200, 1], ['step', 'Step', 'select', [['1', '1'], ['0.5', '0.5'], ['5', '5']]],
    ['sensitivity', 'Sensitivity', 'range', 1, 12, 0.5, 'px'], ['rubber', 'Rubber', 'range', 0, 1, 0.05], ['label', 'Label', 'text', 20], ['unit', 'Unit', 'text', 6],
  ],
  props: { sensitivity: 'Pixels of drag per step.', rubber: 'How much the chip stretches past a limit.', step: 'Step size.', unit: 'Text after the number.' },
};
// ---- Slosh Gauge ----------------------------------------------------------------------------
function mountSloshGauge(host, o) {
  const root = document.createElement('div');
  root.className = 'sg';
  root.innerHTML = '<div class="sg-tank" tabindex="0" role="meter" aria-valuemin="0" aria-valuemax="100"><canvas></canvas></div><div class="sg-steps"></div>';
  host.append(root);
  const tank = root.firstElementChild, cvs = tank.firstElementChild, ctx = cvs.getContext('2d'), steps = root.lastElementChild;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, target = o.value / 100, lv = target, vl = 0, tilt = 0, vt = 0, amp = 0, ph = 0, drops = [], raf = 0, last = 0, drag = false, full = target >= 0.995;

  function build() {
    const marks = String(o.steps).split(',').map((s) => s.trim()).filter(Boolean).slice(0, 5);
    steps.replaceChildren(...marks.map((m) => {
      const b = document.createElement('button');
      b.type = 'button';
      const n = parseFloat(m);
      b.textContent = n === 0 ? 'Empty' : n === 100 ? 'Full' : `${n}%`;
      b.addEventListener('click', () => go(n / 100));
      return b;
    }));
    size();
  }
  function size() {
    W = o.width; H = o.height;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cvs.width = W * dpr; cvs.height = H * dpr; cvs.style.width = `${W}px`; cvs.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tank.style.borderRadius = `${o.radius}px`;
    draw();
  }
  function surfaceY(x) { return H * (1 - lv) + tilt * (x - W / 2) + Math.sin(x / W * Math.PI * 2 + ph) * amp + Math.sin(x / W * Math.PI * 4.6 - ph * 1.4) * amp * 0.4; }
  function liquidPath() {
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 2) ctx.lineTo(x, surfaceY(x));
    ctx.lineTo(W, H); ctx.closePath();
  }
  function draw() {
    const ink = getComputedStyle(root).color, liquid = o.color === '#000000' ? ink : o.color;
    ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.roundRect(0, 0, W, H, o.radius); ctx.clip();
    ctx.globalAlpha = 0.07; ctx.fillStyle = ink; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1; ctx.fillStyle = liquid; liquidPath(); ctx.fill();
    for (const d of drops) { ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill(); }
    // a thin highlight along the surface
    ctx.globalAlpha = 0.25; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let x = 0; x <= W; x += 2) ctx.lineTo(x, surfaceY(x) + 1.5);
    ctx.stroke();
    ctx.restore();
    const label = `${Math.round(lv * 100)}%`;
    ctx.font = `600 ${Math.round(W * 0.13)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.75; ctx.fillStyle = ink; ctx.fillText(label, W / 2, H / 2);
    ctx.save(); liquidPath(); ctx.clip(); ctx.globalAlpha = 1; ctx.fillStyle = getComputedStyle(root).getPropertyValue('--kit-bg').trim() || '#fff'; ctx.fillText(label, W / 2, H / 2); ctx.restore();
    ctx.globalAlpha = 1;
    tank.setAttribute('aria-valuenow', String(Math.round(lv * 100)));
  }
  function tick(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    // the level chases the value; the surface tilts with the speed and sloshes back
    const k = 18 + 40 * o.speed, c = 2 * Math.sqrt(k) * 0.9;
    vl += (-k * (lv - target) - c * vl) * dt; lv += vl * dt;
    vt += (-140 * tilt - 5 * vt + vl * 0.35 * o.slosh) * dt; tilt += vt * dt;
    amp += (Math.min(10, Math.abs(vl) * 30 * o.slosh) - amp) * Math.min(1, dt * 2.5);
    ph += dt * 5;
    // splashes when it fills to the brim
    if (!full && lv > 0.985 && vl > 0.05 && o.splash) { full = true; for (let i = 0; i < 14; i++) drops.push({ x: W * (0.15 + Math.random() * 0.7), y: H * 0.04, vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 90, r: 1.5 + Math.random() * 2.5 }); }
    if (lv < 0.95) full = false;
    for (const d of drops) { d.vy += 420 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
    drops = drops.filter((d) => d.y < surfaceY(d.x) + 4 || d.vy < 0);
    draw();
    const busy = Math.abs(lv - target) > 0.0008 || Math.abs(vl) > 0.002 || Math.abs(tilt) > 0.001 || amp > 0.15 || drops.length || drag;
    raf = busy ? requestAnimationFrame(tick) : 0;
  }
  const run = () => { if (reduce) { lv = target; draw(); return; } if (!raf && !o.still) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function go(f) { target = Math.min(1, Math.max(0, f)); run(); }
  const fromY = (y) => { const r = cvs.getBoundingClientRect(); return 1 - (y - r.top) / r.height; };
  function down(e) { drag = true; tank.setPointerCapture(e.pointerId); go(fromY(e.clientY)); }
  function move(e) { if (drag) go(fromY(e.clientY)); }
  function up() { drag = false; }
  function key(e) { const d = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05 }[e.key]; if (d) { e.preventDefault(); go(target + d); } }
  if (o.still) root.style.pointerEvents = 'none';
  else { tank.addEventListener('pointerdown', down); tank.addEventListener('pointermove', move); tank.addEventListener('pointerup', up); tank.addEventListener('keydown', key); }
  build();
  return {
    set(p) { const rebuild = p.steps !== o.steps; o = { ...o, ...p }; if ('value' in p) target = o.value / 100; if (rebuild) build(); else size(); run(); },
    replay() { go(0.15); setTimeout(() => root.isConnected && go(1), 900); setTimeout(() => root.isConnected && go(o.value / 100), 2600); },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const sloshGauge = {
  id: 'slosh-gauge', name: 'Slosh Gauge', category: 'Feedback', added: '2026-11-11', ratio: '1 / 1',
  desc: 'Tank gauge whose liquid chases the value, tilts as it moves and splashes when it fills. Drag inside the tank to pour.',
  about: 'a tall rounded tank gauge with preset buttons underneath (Empty, 25%, 60%, Full). The liquid level chases the value on a spring; while it moves the surface tilts and sloshes in waves, and when it fills to the brim droplets splash up and fall back. The percentage sits in the middle, drawn in the background colour where the liquid covers it. You can also drag inside the tank to set the level.',
  feel: (s) => `${s.width}×${s.height}px tank, radius ${s.radius}px. Level spring speed ${s.speed}; tilt and waves scale with the level's speed (slosh ${s.slosh}). Splash ${s.splash ? 'on' : 'off'}. Arrow keys move it 5%; role="meter".`,
  css: `.sg { display: grid; justify-items: center; gap: 16px; font-family: inherit; }
.sg-tank { line-height: 0; cursor: ns-resize; touch-action: none; outline: none; }
.sg-tank:focus-visible { box-shadow: 0 0 0 2px var(--kit-bg, #fff), 0 0 0 4px currentColor; }
.sg-steps { display: flex; gap: 4px; }
.sg-steps button { appearance: none; margin: 0; border: 0; padding: 6px 10px; border-radius: 8px; font: inherit; font-size: 12px; font-weight: 500; color: inherit; background: none; opacity: .6; cursor: pointer; }
.sg-steps button:hover { opacity: 1; background: color-mix(in srgb, currentColor 8%, transparent); }`,
  mount: mountSloshGauge,
  defaults: { value: 41, width: 96, height: 150, radius: 22, speed: 0.4, slosh: 0.7, splash: true, color: '#000000', steps: '0, 25, 60, 100' },
  controls: [
    ['value', 'Value', 'range', 0, 100, 1], ['width', 'Width', 'range', 60, 160, 2, 'px'], ['height', 'Height', 'range', 100, 240, 2, 'px'], ['radius', 'Radius', 'range', 0, 48, 1, 'px'],
    ['speed', 'Speed', 'range', 0, 1, 0.05], ['slosh', 'Slosh', 'range', 0, 1, 0.05], ['splash', 'Splash', 'toggle'], ['color', 'Liquid', 'color'], ['steps', 'Presets', 'text', 30],
  ],
  props: { color: 'Liquid colour; black (#000000) follows the text colour.', speed: 'How quickly the level chases the value.', slosh: 'How much the surface tilts and waves while moving.', steps: 'Preset buttons as percentages, comma separated.' },
};

export const SLIDERS = [wakeSlider, waterSlider, cometDial, scrubField, sloshGauge];
