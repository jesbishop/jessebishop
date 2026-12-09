// Choosing things: radio chips, a segmented control, a switch, a toggle and a select.
// Every mount function is self-contained (it's copied out as-is) and returns { set, replay, destroy }.

// ---- Jelly Radio ----------------------------------------------------------------------------
function mountJellyRadio(host, o) {
  const root = document.createElement('div');
  root.className = 'jr';
  root.setAttribute('role', 'radiogroup');
  root.setAttribute('aria-label', 'Level');
  host.append(root);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let chips = [], st = [], pick = -1, raf = 0, last = 0;

  function build() {
    const labels = String(o.options).split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8);
    if (pick < 0 || pick >= labels.length) pick = Math.max(0, labels.length - 2);
    root.replaceChildren(...labels.map((t, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'jr-chip'; b.setAttribute('role', 'radio');
      const s = document.createElement('span'); s.textContent = t; b.append(s);
      return b;
    }));
    chips = [...root.children];
    st = chips.map(() => ({ x: 0, vx: 0, s: 1, vs: 0 }));
    mark(); style(); settle(true);
  }
  function style() {
    const size = { sm: [12, 6, 11], md: [13, 8, 14], lg: [15, 10, 17] }[o.size] || [13, 8, 14];
    root.style.cssText = `--jr-fs:${size[0]}px;--jr-py:${size[1]}px;--jr-px:${size[2]}px;--jr-gap:${o.gap}px;--jr-tint:${o.tint ? o.color : 'currentColor'}`;
    root.classList.toggle('tinted', !!o.tint);
  }
  function mark() {
    chips.forEach((c, j) => { c.setAttribute('aria-checked', String(j === pick)); c.tabIndex = j === pick ? 0 : -1; });
  }
  // the chosen chip swells; its neighbours are shoved outward, less the further away they are
  function targets() {
    const w = chips[pick]?.offsetWidth || 60, push = w * (o.swell - 1) / 2 + o.barge;
    return chips.map((c, i) => { const d = i - pick; return { s: d ? 1 : o.swell, x: d ? Math.sign(d) * push * Math.pow(0.6, Math.abs(d) - 1) : 0 }; });
  }
  function paint(p, el) {
    const q = Math.max(-0.14, Math.min(0.14, p.vs * 0.018 * o.squash));
    el.style.transform = `translateX(${p.x.toFixed(2)}px) scale(${(p.s + q).toFixed(4)}, ${(p.s - q).toFixed(4)})`;
  }
  function settle(now) {
    if (now || reduce || o.still) {
      const tg = targets();
      st.forEach((p, i) => { Object.assign(p, { x: tg[i].x, s: tg[i].s, vx: 0, vs: 0 }); paint(p, chips[i]); });
      return;
    }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function tick(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    const k = 520, c = 2 * Math.sqrt(k) * (1 - o.bounce * 0.85), tg = targets();
    let moving = false;
    st.forEach((p, i) => {
      p.vx += (-k * (p.x - tg[i].x) - c * p.vx) * dt; p.x += p.vx * dt;
      p.vs += (-k * (p.s - tg[i].s) - c * p.vs) * dt; p.s += p.vs * dt;
      if (Math.abs(p.x - tg[i].x) > 0.05 || Math.abs(p.vx) > 0.5 || Math.abs(p.s - tg[i].s) > 0.0005 || Math.abs(p.vs) > 0.01) moving = true;
      paint(p, chips[i]);
    });
    raf = moving ? requestAnimationFrame(tick) : 0;
  }
  function choose(i, focus) {
    if (i === pick) st[i].vs += 3; else { pick = i; mark(); }
    if (focus) chips[i].focus();
    settle();
  }
  function click(e) { const i = chips.indexOf(e.target.closest('.jr-chip')); if (i >= 0) choose(i); }
  function down(e) { const i = chips.indexOf(e.target.closest('.jr-chip')); if (i >= 0 && !reduce) { st[i].vs -= 2.2; settle(); } }
  function key(e) {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    choose((pick + d + chips.length) % chips.length, true);
  }
  if (o.still) root.style.pointerEvents = 'none';
  else { root.addEventListener('click', click); root.addEventListener('pointerdown', down); root.addEventListener('keydown', key); }
  build();
  return {
    set(p) { const rebuild = p.options !== o.options; o = { ...o, ...p }; if (rebuild) build(); else { style(); settle(); } },
    replay() { let i = 0; const walk = () => { if (!root.isConnected || i >= chips.length) return; choose(i++); setTimeout(walk, 260); }; walk(); },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const jellyRadio = {
  id: 'jelly-radio', name: 'Jelly Radio', category: 'Controls', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Radio chips where the chosen one swells like jelly and barges its neighbours outward, then everything wobbles back into line.',
  about: 'a row of pill-shaped radio chips (Off, Low, Medium, High, Max). The chosen chip fills with ink and swells, shoving its neighbours outward (less the further away they are) on springs, so the row wobbles like jelly; it squashes and stretches while it grows, and dips when pressed.',
  feel: (s) => `Each chip's scale and sideways offset run on their own spring (stiffness 520, bounce ${s.bounce}). The chosen chip grows to ${s.swell}× and its neighbours move out by half its growth plus ${s.barge}px, falling off by 0.6× per chip. While a chip's scale is changing it stretches wide and short (squash ${s.squash}). Arrow keys move the choice; it's a proper radiogroup.`,
  css: `.jr { display: flex; align-items: center; gap: var(--jr-gap, 6px); font-family: inherit; }
.jr-chip { appearance: none; margin: 0; border: 0; border-radius: 999px; padding: var(--jr-py, 8px) var(--jr-px, 14px); font: inherit; font-size: var(--jr-fs, 13px); font-weight: 500; line-height: 1;
  color: inherit; background: color-mix(in srgb, currentColor 8%, transparent); cursor: pointer; will-change: transform; transition: background-color .25s; -webkit-tap-highlight-color: transparent; }
.jr-chip:hover { background: color-mix(in srgb, currentColor 13%, transparent); }
.jr-chip > span { transition: color .25s; }
.jr-chip[aria-checked="true"] { background: currentColor; }
.jr-chip[aria-checked="true"] > span { color: var(--kit-bg, #fff); }
.jr.tinted .jr-chip[aria-checked="true"] { background: var(--jr-tint); }
.jr.tinted .jr-chip[aria-checked="true"] > span { color: #fff; }
.jr-chip:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }`,
  mount: mountJellyRadio,
  defaults: { options: 'Off, Low, Medium, High, Max', size: 'md', swell: 1.14, barge: 6, bounce: 0.55, squash: 0.6, gap: 6, tint: false, color: '#6e56cf' },
  controls: [
    ['size', 'Size', 'select', [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']]],
    ['swell', 'Swell', 'range', 1, 1.4, 0.01, '×'], ['barge', 'Barge', 'range', 0, 24, 1, 'px'], ['bounce', 'Jelly', 'range', 0, 1, 0.05],
    ['squash', 'Squash', 'range', 0, 1, 0.05], ['gap', 'Gap', 'range', 0, 16, 1, 'px'],
    ['tint', 'Tinted', 'toggle'], ['color', 'Tint', 'color'], ['options', 'Options', 'text', 80],
  ],
  props: { options: 'The choices, comma separated.', swell: 'How much the chosen chip grows.', barge: 'Extra px the neighbours are shoved by.', bounce: 'How jelly-like the springs are, 0 to 1.', squash: 'Squash and stretch while a chip changes size.', tint: 'Fill the chosen chip with the tint instead of the text colour.' },
  words: [[/no squash/, { squash: 0 }], [/tint|colou?r/, { tint: true }]],
};

// ---- Rubber Segment -------------------------------------------------------------------------
function mountRubberSegment(host, o) {
  const root = document.createElement('div');
  root.className = 'rs';
  root.setAttribute('role', 'tablist');
  root.innerHTML = '<i class="rs-thumb"></i>';
  host.append(root);
  const thumb = root.firstElementChild;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let segs = [], pick = 1, raf = 0, last = 0, dragging = false;
  const L = { x: 0, v: 0 }, R = { x: 0, v: 0 };

  function build() {
    const labels = String(o.options).split(',').map((t) => t.trim()).filter(Boolean).slice(0, 6);
    segs.forEach((s) => s.remove());
    segs = labels.map((t) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'rs-seg'; b.setAttribute('role', 'tab'); b.textContent = t;
      root.append(b);
      return b;
    });
    pick = Math.min(pick, segs.length - 1);
    style(); mark(); settle(true);
  }
  function style() {
    root.style.cssText = `--rs-r:${o.radius}px;--rs-fs:${o.size === 'lg' ? 15 : o.size === 'sm' ? 12 : 13}px`;
  }
  function mark() { segs.forEach((s, i) => { s.setAttribute('aria-selected', String(i === pick)); s.tabIndex = i === pick ? 0 : -1; }); }
  const goal = () => { const s = segs[pick]; return [s.offsetLeft, s.offsetLeft + s.offsetWidth]; };
  function paint() {
    const [gl, gr] = goal(), w = Math.max(4, R.x - L.x), tw = gr - gl;
    // wider than its slot means it's stretching across the gap: thin it out; narrower means it's squashing in
    const sy = Math.max(0.6, Math.min(1.25, 1 - ((w - tw) / tw) * 0.35 * o.stretch));
    thumb.style.transform = `translateX(${L.x.toFixed(2)}px) scaleY(${sy.toFixed(3)})`;
    thumb.style.width = `${w.toFixed(2)}px`;
  }
  function settle(now) {
    if (now || reduce || o.still) { const [gl, gr] = goal(); L.x = gl; R.x = gr; L.v = R.v = 0; paint(); return; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function tick(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    const [gl, gr] = goal(), right = gl > L.x;
    // the leading edge is stiff, the trailing one lags: the thumb stretches like rubber
    const lead = 900, trail = 900 * (1 - o.stretch * 0.82), damp = (k) => 2 * Math.sqrt(k) * (1 - o.bounce * 0.8);
    const kl = right ? trail : lead, kr = right ? lead : trail;
    L.v += (-kl * (L.x - gl) - damp(kl) * L.v) * dt; L.x += L.v * dt;
    R.v += (-kr * (R.x - gr) - damp(kr) * R.v) * dt; R.x += R.v * dt;
    paint();
    const moving = Math.abs(L.x - gl) + Math.abs(R.x - gr) > 0.1 || Math.abs(L.v) + Math.abs(R.v) > 1;
    raf = moving ? requestAnimationFrame(tick) : 0;
    if (!moving) { L.x = gl; R.x = gr; paint(); }
  }
  function choose(i, focus) { if (i < 0 || i >= segs.length) return; pick = i; mark(); if (focus) segs[i].focus(); settle(); }
  const under = (x) => segs.findIndex((s) => { const r = s.getBoundingClientRect(); return x >= r.left && x <= r.right; });
  function down(e) {
    const i = segs.indexOf(e.target.closest('.rs-seg'));
    if (i < 0) return;
    dragging = true; root.setPointerCapture(e.pointerId); choose(i);
  }
  function move(e) { if (dragging) { const i = under(e.clientX); if (i >= 0 && i !== pick) choose(i); } }
  function up() { dragging = false; }
  function key(e) {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); choose((pick + d + segs.length) % segs.length, true); }
  }
  if (o.still) root.style.pointerEvents = 'none';
  else {
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move);
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('keydown', key);
  }
  const ro = new ResizeObserver(() => settle(true));
  ro.observe(root);
  build();
  return {
    set(p) { const rebuild = p.options !== o.options || p.size !== o.size; o = { ...o, ...p }; if (rebuild) build(); else { style(); settle(true); } },
    replay() { const seq = [segs.length - 1, 0, 2 % segs.length, 1]; seq.forEach((i, n) => setTimeout(() => root.isConnected && choose(i), n * 520)); },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); root.remove(); },
  };
}

export const rubberSegment = {
  id: 'rubber-segment', name: 'Rubber Segment', category: 'Controls', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Segmented control whose rubber thumb stretches across the gap, thins as it goes and squashes into place. Drag across it to scrub.',
  about: 'a segmented control (Day, Week, Month, Year) with an ink thumb behind the chosen label. When the choice changes, the thumb\'s leading edge springs ahead and the trailing edge lags, so it stretches across the gap like rubber, thinning while it is long and squashing as it lands. You can drag across the control to scrub between segments.',
  feel: (s) => `The thumb's left and right edges are two springs: the leading one stiff (900), the trailing one ${Math.round((1 - s.stretch * 0.82) * 100)}% as stiff, bounce ${s.bounce}. Its height scales inversely to how much wider than its slot it is (stretch ${s.stretch}). Arrow keys move it; pointer drag scrubs.`,
  css: `.rs { position: relative; display: inline-flex; padding: 3px; border-radius: calc(var(--rs-r, 10px) + 3px); background: color-mix(in srgb, currentColor 7%, transparent); font-family: inherit; touch-action: none; user-select: none; }
.rs-thumb { position: absolute; left: 0; top: 3px; bottom: 3px; border-radius: var(--rs-r, 10px); background: currentColor; transform-origin: left center; will-change: transform, width; }
.rs-seg { position: relative; appearance: none; margin: 0; border: 0; background: none; color: inherit; font: inherit; font-size: var(--rs-fs, 13px); font-weight: 500; line-height: 1;
  padding: 8px 16px; border-radius: var(--rs-r, 10px); cursor: pointer; opacity: .6; transition: opacity .2s, color .2s; -webkit-tap-highlight-color: transparent; }
.rs-seg:hover { opacity: .85; }
.rs-seg[aria-selected="true"] { opacity: 1; color: var(--kit-bg, #fff); }
.rs-seg:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }`,
  mount: mountRubberSegment,
  defaults: { options: 'Day, Week, Month, Year', size: 'md', stretch: 0.7, bounce: 0.45, radius: 9 },
  controls: [
    ['size', 'Size', 'select', [['sm', 'Small'], ['md', 'Medium'], ['lg', 'Large']]],
    ['stretch', 'Stretch', 'range', 0, 1, 0.05], ['bounce', 'Bounce', 'range', 0, 1, 0.05], ['radius', 'Radius', 'range', 0, 20, 1, 'px'],
    ['options', 'Segments', 'text', 60],
  ],
  props: { options: 'The segments, comma separated (up to 6).', stretch: 'How far the trailing edge lags, so how rubbery the thumb is.', bounce: 'Overshoot as it lands.', radius: 'Corner radius of the thumb.' },
};

// ---- Square Switch --------------------------------------------------------------------------
function mountSquareSwitch(host, o) {
  const root = document.createElement('label');
  root.className = 'sq';
  root.innerHTML = '<input type="checkbox" role="switch"><span class="sq-track"><span class="sq-thumb"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="sq-plane" d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg></span></span><span class="sq-label"></span>';
  host.append(root);
  const input = root.querySelector('input'), thumb = root.querySelector('.sq-thumb'), label = root.querySelector('.sq-label');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let anim = null;
  function style() {
    root.style.cssText = `--sq-r:${o.radius}px;--sq-on:${o.color === '#000000' ? 'currentColor' : o.color};--sq-dur:${o.duration}s;--sq-ease:cubic-bezier(.3,${(1 + o.bounce * 0.9).toFixed(2)},.5,1)`;
    label.textContent = o.label;
    root.classList.toggle('icon', !!o.icon);
  }
  // the thumb stretches toward where it's going, then lands with a squash
  function stretch(on) {
    if (reduce || o.still) return;
    anim?.cancel();
    thumb.style.transformOrigin = on ? 'left center' : 'right center';
    const s = 1 + 0.5 * o.stretch, q = 1 - 0.14 * o.stretch;
    anim = thumb.animate([{ scale: '1 1' }, { scale: `${s} ${q}`, offset: 0.35 }, { scale: `${2 - q} ${1 + (1 - q) * 0.6}`, offset: 0.75 }, { scale: '1 1' }], { duration: o.duration * 1000, easing: 'ease-out' });
  }
  input.addEventListener('change', () => stretch(input.checked));
  input.checked = !!o.on;
  if (o.still) root.style.pointerEvents = 'none';
  style();
  return {
    set(p) { o = { ...o, ...p }; style(); },
    replay() { input.checked = !input.checked; stretch(input.checked); setTimeout(() => { if (root.isConnected) { input.checked = !input.checked; stretch(input.checked); } }, o.duration * 1000 + 500); },
    destroy() { root.remove(); },
  };
}

export const squareSwitch = {
  id: 'square-switch', name: 'Square Switch', category: 'Controls', added: '2026-11-11', ratio: '4 / 3',
  desc: 'A squarish switch whose thumb stretches toward where it\'s going, lands with a squash, and carries a little icon across.',
  about: 'a toggle switch with a rounded-square thumb and track, labelled "Airplane mode". Flipping it slides the thumb across with a springy overshoot while it stretches toward the side it is heading to and lands with a squash; the track fills with the on colour and a small plane icon rides on the thumb.',
  feel: (s) => `The slide takes ${s.duration}s with an overshooting ease (bounce ${s.bounce}); the thumb stretches to ${(1 + 0.5 * s.stretch).toFixed(2)}× wide from its trailing edge, then squashes on landing. It's a real checkbox with role="switch", so the keyboard (Space) and the label work.`,
  css: `.sq { display: inline-flex; align-items: center; gap: 12px; font-family: inherit; font-size: 14px; font-weight: 500; cursor: pointer; user-select: none; -webkit-tap-highlight-color: transparent; }
.sq input { position: absolute; opacity: 0; width: 1px; height: 1px; pointer-events: none; }
.sq-track { position: relative; width: 52px; height: 30px; border-radius: var(--sq-r, 8px); background: color-mix(in srgb, currentColor 14%, transparent); transition: background-color var(--sq-dur, .45s); }
.sq-thumb { position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; display: grid; place-items: center; border-radius: calc(var(--sq-r, 8px) - 2px); background: var(--kit-bg, #fff);
  box-shadow: 0 1px 3px rgb(0 0 0 / .18), 0 0 0 .5px rgb(0 0 0 / .06); transition: translate var(--sq-dur, .45s) var(--sq-ease, ease); }
.sq-thumb svg { width: 14px; height: 14px; fill: currentColor; opacity: 0; scale: .4; rotate: -40deg; transition: opacity .25s, scale var(--sq-dur, .45s) var(--sq-ease, ease), rotate var(--sq-dur, .45s) var(--sq-ease, ease); }
.sq input:checked + .sq-track { background: var(--sq-on, #111); }
.sq input:checked + .sq-track .sq-thumb { translate: 22px 0; }
.sq.icon input:checked + .sq-track svg { opacity: 1; scale: 1; rotate: 90deg; color: var(--sq-on, #111); }
.sq input:focus-visible + .sq-track { outline: 2px solid currentColor; outline-offset: 3px; }
.sq:active .sq-thumb { scale: .92; }`,
  mount: mountSquareSwitch,
  defaults: { label: 'Airplane mode', color: '#000000', radius: 8, duration: 0.45, bounce: 0.5, stretch: 0.6, icon: true, on: true },
  controls: [
    ['radius', 'Radius', 'range', 2, 15, 1, 'px'], ['duration', 'Duration', 'range', 0.2, 1, 0.05, 's'], ['bounce', 'Bounce', 'range', 0, 1, 0.05],
    ['stretch', 'Stretch', 'range', 0, 1, 0.05], ['icon', 'Icon', 'toggle'], ['on', 'Starts On', 'toggle'], ['color', 'On Colour', 'color'], ['label', 'Label', 'text', 40],
  ],
  props: { radius: 'Corner radius; 15 is a pill, 2 is nearly square.', stretch: 'How much the thumb stretches toward where it is going.', icon: 'Carry a small plane icon on the thumb when on.', on: 'Whether it starts switched on.' },
};

// ---- Bell Toggle ----------------------------------------------------------------------------
function mountBellToggle(host, o) {
  const root = document.createElement('button');
  root.type = 'button';
  root.className = 'bt';
  root.innerHTML = `<span class="bt-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><g class="bt-bell"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><g class="bt-clap"><circle cx="12" cy="20.5" r="1.8"/></g></g>
    <path class="bt-wave l" d="M3.5 7.5a9 9 0 0 1 2.5-3.5"/><path class="bt-wave r" d="M20.5 7.5a9 9 0 0 0-2.5-3.5"/><path class="bt-slash" d="M4 4l16 16"/></svg></span>
    <span class="bt-labels"><span class="bt-a"></span><span class="bt-b"></span></span>`;
  host.append(root);
  const bell = root.querySelector('.bt-bell'), clap = root.querySelector('.bt-clap'), labels = root.querySelector('.bt-labels');
  const a = root.querySelector('.bt-a'), b = root.querySelector('.bt-b');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let on = false;
  function style() {
    root.style.setProperty('--bt-tint', o.color);
    a.textContent = o.offLabel; b.textContent = o.onLabel;
    sync(false);
  }
  // the pill animates its width to the label that's showing
  function sync(animate) {
    root.classList.toggle('on', on);
    root.setAttribute('aria-pressed', String(on));
    const w = (on ? b : a).offsetWidth;
    labels.style.transition = animate && !reduce ? '' : 'none';
    labels.style.width = `${w}px`;
  }
  function ring() {
    if (reduce || o.still) return;
    const amp = o.ring, frames = [0, 1, -0.8, 0.6, -0.4, 0.22, -0.1, 0].map((f) => ({ rotate: `${(f * amp).toFixed(1)}deg` }));
    bell.animate(frames, { duration: o.duration * 1000, easing: 'ease-out' });
    clap.animate(frames.map((f, i) => ({ translate: `${(-[0, 1, -0.8, 0.6, -0.4, 0.22, -0.1, 0][i] * amp * 0.09).toFixed(2)}px 0` })), { duration: o.duration * 1000, delay: 40, easing: 'ease-out' });
    if (o.waves) root.querySelectorAll('.bt-wave').forEach((w, i) => w.animate([{ opacity: 0, scale: '.6' }, { opacity: 1, scale: '1', offset: 0.3 }, { opacity: 0, scale: '1.25' }], { duration: 650, delay: 60 + i * 40, easing: 'ease-out' }));
  }
  let muteT = 0;
  function toggle() {
    on = !on; sync(true);
    clearTimeout(muteT);
    root.classList.toggle('muted', !on);
    if (on) ring();
    else {
      if (!reduce) bell.animate([{ rotate: '0deg' }, { rotate: '-8deg' }, { rotate: '0deg' }], { duration: 300 });
      muteT = setTimeout(() => root.classList.remove('muted'), 1400);
    }
  }
  if (o.still) { root.style.pointerEvents = 'none'; root.tabIndex = -1; }
  else root.addEventListener('click', toggle);
  style();
  requestAnimationFrame(() => sync(false));
  return {
    set(p) { o = { ...o, ...p }; style(); },
    replay() { toggle(); setTimeout(() => root.isConnected && toggle(), 1600); },
    destroy() { root.remove(); },
  };
}

export const bellToggle = {
  id: 'bell-toggle', name: 'Bell Toggle', category: 'Controls', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Pill toggle where a press rings the bell, sends out sound waves, crossfades the label and untints the pill. Press again and it mutes.',
  about: 'a pill toggle reading "Notify me" with a bell, tinted to invite a press. Pressing it rings the bell (a decaying swing from its top, the clapper lagging behind), two little sound waves pulse out, the label crossfades with a blur to "Notifying you" while the pill smoothly resizes to fit, and the tint drains to a quiet neutral. Pressing again shows a mute slash and goes back.',
  feel: (s) => `The ring swings ±${s.ring}° and decays over ${s.duration}s; the clapper follows 40ms later. Labels crossfade with a 4px blur; the pill's width animates to the new label. It's a button with aria-pressed.`,
  css: `.bt { appearance: none; margin: 0; border: 0; display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px 9px 13px; border-radius: 999px; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer;
  color: var(--bt-tint, #6e56cf); background: color-mix(in srgb, var(--bt-tint, #6e56cf) 14%, transparent); transition: color .35s, background-color .35s; -webkit-tap-highlight-color: transparent; }
.bt:hover { background: color-mix(in srgb, var(--bt-tint, #6e56cf) 20%, transparent); }
.bt.on { color: inherit; background: color-mix(in srgb, currentColor 8%, transparent); }
.bt:active { scale: .97; } .bt:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.bt-icon svg { display: block; width: 18px; height: 18px; overflow: visible; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.bt-bell { transform-origin: 12px 4px; transform-box: view-box; } .bt-clap circle { fill: currentColor; stroke: none; }
.bt-wave { opacity: 0; transform-box: fill-box; transform-origin: center; }
.bt-slash { stroke-dasharray: 23; stroke-dashoffset: 23; transition: stroke-dashoffset .3s; }
.bt:not(.on).muted .bt-slash { stroke-dashoffset: 0; }
.bt-labels { position: relative; display: grid; overflow: hidden; white-space: nowrap; transition: width .35s cubic-bezier(.3,1.3,.5,1); }
.bt-labels > span { grid-area: 1 / 1; justify-self: start; transition: opacity .3s, filter .3s, translate .35s; }
.bt-b, .bt.on .bt-a { opacity: 0; filter: blur(4px); translate: 0 6px; }
.bt.on .bt-b { opacity: 1; filter: none; translate: 0 0; }
.bt.on .bt-a { translate: 0 -6px; }`,
  mount: mountBellToggle,
  defaults: { offLabel: 'Notify me', onLabel: 'Notifying you', color: '#6e56cf', ring: 16, duration: 0.9, waves: true },
  controls: [
    ['ring', 'Ring', 'range', 0, 30, 1, '°'], ['duration', 'Duration', 'range', 0.3, 1.6, 0.05, 's'], ['waves', 'Sound Waves', 'toggle'],
    ['color', 'Tint', 'color'], ['offLabel', 'Off Label', 'text', 30], ['onLabel', 'On Label', 'text', 30],
  ],
  props: { ring: 'How far the bell swings, in degrees.', duration: 'How long the ring takes to die down.', waves: 'Pulse two sound waves out of the bell.', offLabel: 'Label before it is pressed.', onLabel: 'Label once it is on.' },
};

// ---- Glide Select ---------------------------------------------------------------------------
function mountGlideSelect(host, o) {
  const root = document.createElement('div');
  root.className = 'gs';
  root.innerHTML = `<div class="gs-menu" role="listbox" tabindex="-1" hidden><i class="gs-hi"></i></div>
    <button type="button" class="gs-chip" aria-haspopup="listbox" aria-expanded="false"><span class="gs-val"><span></span></span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg></button>`;
  host.append(root);
  const menu = root.querySelector('.gs-menu'), hi = root.querySelector('.gs-hi'), chip = root.querySelector('.gs-chip'), val = root.querySelector('.gs-val');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let items = [], rows = [], pick = 0, at = -1, open = false, hy = 0, hh = 0, vy = 0, raf = 0, last = 0, typed = '', typedT = 0;

  function build() {
    items = String(o.items).split(',').map((t) => t.split(':').map((x) => x.trim())).filter(([n]) => n).slice(0, 8);
    pick = Math.min(pick, items.length - 1);
    rows.forEach((r) => r.remove());
    rows = items.map(([n, hint], i) => {
      const r = document.createElement('div');
      r.className = 'gs-row'; r.setAttribute('role', 'option'); r.id = `gs-${Math.random().toString(36).slice(2, 8)}-${i}`;
      const a = document.createElement('b'); a.textContent = n;
      const h = document.createElement('small'); h.textContent = hint || '';
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      c.setAttribute('viewBox', '0 0 16 16'); c.innerHTML = '<path d="m3.5 8.5 3 3 6-7"/>';
      r.append(a, h, c);
      menu.append(r);
      return r;
    });
    style(); mark(); label(false);
  }
  function style() {
    root.classList.toggle('up', o.direction === 'up');
    root.style.cssText = `--gs-dur:${o.duration}s;--gs-ease:cubic-bezier(.3,${(1 + o.bounce * 0.8).toFixed(2)},.5,1)`;
  }
  function mark() { rows.forEach((r, i) => r.setAttribute('aria-selected', String(i === pick))); }
  // the chip's value rolls: the old one leaves, the new one comes in from the other side
  function label(animate) {
    const old = val.firstElementChild, next = document.createElement('span');
    next.textContent = items[pick]?.[0] || '';
    if (!animate || reduce) { val.replaceChildren(next); return; }
    val.append(next);
    old.animate([{ translate: '0 0', opacity: 1 }, { translate: '0 -100%', opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }).onfinish = () => old.remove();
    next.animate([{ translate: '0 100%', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  }
  // the highlight glides between rows on a spring and stretches while it travels
  function glide(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    const r = rows[at];
    if (!r) { raf = 0; return; }
    const ty = r.offsetTop, k = 700, c = 2 * Math.sqrt(k) * (1 - o.bounce * 0.7);
    vy += (-k * (hy - ty) - c * vy) * dt; hy += vy * dt;
    const stretch = Math.min(14, Math.abs(vy) * 0.012 * o.stretch);
    hh = r.offsetHeight;
    hi.style.transform = `translateY(${(hy - stretch / 2).toFixed(2)}px)`;
    hi.style.height = `${(hh + stretch).toFixed(2)}px`;
    raf = Math.abs(hy - ty) > 0.1 || Math.abs(vy) > 1 ? requestAnimationFrame(glide) : 0;
  }
  function hover(i, jump) {
    if (i === at || i < 0) return;
    at = i;
    rows.forEach((r, j) => r.classList.toggle('at', j === i));
    menu.setAttribute('aria-activedescendant', rows[i].id);
    hi.style.opacity = '1';
    if (jump || reduce) { hy = rows[i].offsetTop; vy = 0; hi.style.transform = `translateY(${hy}px)`; hi.style.height = `${rows[i].offsetHeight}px`; return; }
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(glide); }
  }
  function setOpen(v) {
    if (open === v) return;
    open = v;
    chip.setAttribute('aria-expanded', String(v));
    root.classList.toggle('open', v);
    if (v) {
      menu.hidden = false;
      at = -1; hover(pick, true);
      if (!reduce) rows.forEach((r, i) => r.animate([{ opacity: 0, translate: `0 ${o.direction === 'up' ? 6 : -6}px` }, { opacity: 1, translate: '0 0' }], { duration: 240, delay: 30 + i * 22 * o.stagger, easing: 'ease-out', fill: 'backwards' }));
      menu.focus({ preventScroll: true });
    } else {
      setTimeout(() => { if (!open) menu.hidden = true; }, reduce ? 0 : o.duration * 600);
      chip.focus({ preventScroll: true });
    }
  }
  function choose(i) { if (i < 0) return; const changed = i !== pick; pick = i; mark(); setOpen(false); if (changed) label(true); }
  function keyMenu(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hover((Math.max(at, 0) + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(at); }
    else if (e.key === 'Escape' || e.key === 'Tab') setOpen(false);
    else if (e.key.length === 1) {
      clearTimeout(typedT); typed += e.key.toLowerCase(); typedT = setTimeout(() => { typed = ''; }, 600);
      const i = items.findIndex(([n]) => n.toLowerCase().startsWith(typed));
      if (i >= 0) hover(i);
    }
  }
  const outside = (e) => { if (open && !root.contains(e.target)) setOpen(false); };
  if (o.still) { root.style.pointerEvents = 'none'; chip.tabIndex = -1; }
  else {
    chip.addEventListener('click', () => setOpen(!open));
    chip.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setOpen(true); } });
    menu.addEventListener('pointermove', (e) => hover(rows.indexOf(e.target.closest('.gs-row'))));
    menu.addEventListener('click', (e) => choose(rows.indexOf(e.target.closest('.gs-row'))));
    menu.addEventListener('keydown', keyMenu);
    document.addEventListener('pointerdown', outside);
  }
  build();
  if (o.still && o.stillOpen) { menu.hidden = false; root.classList.add('open'); hover(pick, true); }
  return {
    set(p) { const rebuild = p.items !== o.items; o = { ...o, ...p }; if (rebuild) build(); else style(); },
    replay() {
      setOpen(true);
      const steps = [1, 2, 3, 2];
      steps.forEach((i, n) => setTimeout(() => open && hover(i % rows.length), 350 + n * 260));
      setTimeout(() => root.isConnected && choose(2 % rows.length), 350 + steps.length * 260 + 200);
    },
    destroy() { cancelAnimationFrame(raf); document.removeEventListener('pointerdown', outside); root.remove(); },
  };
}

export const glideSelect = {
  id: 'glide-select', name: 'Glide Select', category: 'Controls', added: '2026-11-11', ratio: '1 / 1',
  desc: 'Select chip whose menu pops from its corner, rows ripple in, and a highlight glides between them on a spring. The value rolls when it changes.',
  about: 'a small select chip ("PNG" with a chevron). Clicking it pops a menu out of the chip\'s corner with a springy scale, rows (format plus a quiet hint like "Lossless") ripple in, and one highlight pill glides between rows on a spring, stretching while it travels. Picking a row closes the menu and the chip\'s value rolls: the old text slides up and out, the new one springs in from below.',
  feel: (s) => `The menu scales from the chip's ${s.direction === 'up' ? 'top-left' : 'bottom-left'} corner over ${s.duration}s (bounce ${s.bounce}); rows stagger in. The highlight is a spring (stiffness 700) that stretches with its speed (stretch ${s.stretch}). Full keyboard: arrows, Enter, Escape, and typing a letter jumps to a row.`,
  css: `.gs { position: relative; display: inline-flex; flex-direction: column; align-items: flex-start; font-family: inherit; font-size: 13px; }
.gs.up { flex-direction: column-reverse; }
.gs-chip { appearance: none; margin: 0; border: 0; display: inline-flex; align-items: center; gap: 4px; padding: 7px 8px 7px 12px; border-radius: 10px; font: inherit; font-weight: 600; color: inherit;
  background: color-mix(in srgb, currentColor 8%, transparent); cursor: pointer; transition: background-color .2s; -webkit-tap-highlight-color: transparent; }
.gs-chip:hover, .gs.open .gs-chip { background: color-mix(in srgb, currentColor 13%, transparent); }
.gs-chip:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.gs-chip svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; opacity: .6; transition: rotate .3s; }
.gs.open .gs-chip svg { rotate: 180deg; }
.gs-val { position: relative; display: grid; overflow: hidden; } .gs-val > span { grid-area: 1 / 1; }
.gs-menu { position: absolute; left: 0; top: calc(100% + 6px); z-index: 5; min-width: 200px; padding: 4px; border-radius: 12px; outline: none;
  background: var(--kit-bg, #fff); box-shadow: 0 0 0 1px color-mix(in srgb, currentColor 10%, transparent), 0 12px 32px rgb(0 0 0 / .14), 0 2px 6px rgb(0 0 0 / .06);
  transform-origin: top left; scale: .6; opacity: 0; filter: blur(3px); transition: scale var(--gs-dur, .35s) var(--gs-ease, ease), opacity .2s, filter .25s; }
.gs.up .gs-menu { top: auto; bottom: calc(100% + 6px); transform-origin: bottom left; }
.gs.open .gs-menu { scale: 1; opacity: 1; filter: none; }
.gs-hi { position: absolute; left: 4px; right: 4px; top: 0; border-radius: 8px; background: color-mix(in srgb, currentColor 8%, transparent); opacity: 0; pointer-events: none; }
.gs-row { position: relative; display: grid; grid-template-columns: 1fr auto 16px; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 8px; cursor: pointer; }
.gs-row b { font-weight: 500; } .gs-row small { font-size: 12px; opacity: .5; }
.gs-row svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; opacity: 0; }
.gs-row[aria-selected="true"] svg { opacity: 1; }`,
  mount: mountGlideSelect,
  defaults: { items: 'PNG: Lossless, JPG: Smaller, WebP: Balanced, SVG: Vector, PDF: Print', direction: 'up', duration: 0.35, bounce: 0.5, stretch: 0.6, stagger: 1, stillOpen: true },
  controls: [
    ['direction', 'Opens', 'select', [['up', 'Up'], ['down', 'Down']]],
    ['duration', 'Pop Duration', 'range', 0.15, 0.8, 0.05, 's'], ['bounce', 'Bounce', 'range', 0, 1, 0.05], ['stretch', 'Glide Stretch', 'range', 0, 1, 0.05],
    ['stagger', 'Row Ripple', 'range', 0, 3, 0.1, '×'], ['stillOpen', 'Open In Thumbs', 'toggle'], ['items', 'Items', 'text', 160],
  ],
  props: { items: 'Rows as "Name: hint", comma separated.', direction: 'Whether the menu opens above or below the chip.', stretch: 'How much the highlight stretches while it glides.', stagger: 'How much the rows ripple in one after another.', stillOpen: 'Show the menu open in still pictures.' },
};

export const CHOICE = [jellyRadio, rubberSegment, squareSwitch, bellToggle, glideSelect];
