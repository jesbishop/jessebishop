// Pressing things: buttons with consequences.
// Every mount function is self-contained (it's copied out as-is) and returns { set, replay, destroy }.

// ---- Fuse Button ----------------------------------------------------------------------------
function mountFuseButton(host, o) {
  const root = document.createElement('div');
  root.className = 'fz';
  root.innerHTML = `<button type="button" class="fz-btn"><span class="fz-labels"><span class="fz-a"><svg viewBox="0 0 24 24"><path d="M4 7h16v3H4zM5.5 10v8.5h13V10M10 13.5h4"/></svg><span></span></span>
    <span class="fz-b"><svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg><span></span></span>
    <span class="fz-c"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg><span></span></span></span>
    <svg class="fz-fuse" aria-hidden="true"><path class="fz-ash"/><path class="fz-wick"/></svg><i class="fz-spark"></i></button>`;
  host.append(root);
  const btn = root.firstElementChild, labels = root.querySelector('.fz-labels'), svg = root.querySelector('.fz-fuse');
  const ash = root.querySelector('.fz-ash'), wick = root.querySelector('.fz-wick'), spark = root.querySelector('.fz-spark');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let state = 'idle', left = 1, raf = 0, last = 0, hovering = false, len = 0, sparks = [], resetT = 0;

  function text() {
    root.querySelector('.fz-a span').textContent = o.label;
    root.querySelector('.fz-b span').textContent = o.undoLabel;
    root.querySelector('.fz-c span').textContent = o.doneLabel;
    root.style.setProperty('--fz-c', o.color);
    fit(false);
  }
  // the pill animates its width to the label that's showing, and the fuse is redrawn around it
  function fit(animate) {
    const shown = labels.querySelector(state === 'armed' ? '.fz-b' : state === 'done' ? '.fz-c' : '.fz-a');
    labels.style.transition = animate && !reduce ? '' : 'none';
    labels.style.width = `${shown.offsetWidth}px`;
    requestAnimationFrame(trace);
  }
  function trace() {
    const w = btn.offsetWidth, h = btn.offsetHeight, r = h / 2, i = 1.25;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    // a pill outline starting at the top middle, going clockwise
    const d = `M${w / 2} ${i}H${w - r}A${r - i} ${r - i} 0 0 1 ${w - r} ${h - i}H${r}A${r - i} ${r - i} 0 0 1 ${r} ${i}Z`;
    ash.setAttribute('d', d); wick.setAttribute('d', d);
    len = wick.getTotalLength();
    burn();
  }
  function burn() {
    wick.style.strokeDasharray = `${len * left} ${len}`;
    wick.style.strokeDashoffset = `${-len * (1 - left)}`;
    const p = wick.getPointAtLength(len * (1 - left));
    spark.style.transform = `translate(${p.x}px, ${p.y}px)`;
    return p;
  }
  function frame(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    if (state === 'armed' && !hovering) left -= dt / o.seconds;
    if (state === 'armed') {
      const p = burn();
      if (o.sparks && !hovering && !reduce && Math.random() < 0.7) {
        const s = document.createElement('i');
        s.className = 'fz-bit';
        btn.append(s);
        sparks.push({ el: s, x: p.x, y: p.y, vx: (Math.random() - 0.5) * 90, vy: -40 - Math.random() * 70, life: 0.35 + Math.random() * 0.3 });
      }
      if (left <= 0) finish();
    }
    for (const s of sparks) { s.life -= dt; s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.el.style.transform = `translate(${s.x}px, ${s.y}px)`; s.el.style.opacity = Math.max(0, s.life * 2.4); }
    sparks = sparks.filter((s) => s.life > 0 || (s.el.remove(), false));
    raf = state === 'armed' || sparks.length ? requestAnimationFrame(frame) : 0;
  }
  function set(next) {
    state = next;
    root.dataset.state = next;
    btn.setAttribute('aria-label', next === 'armed' ? `${o.undoLabel}, ${Math.ceil(left * o.seconds)} seconds left` : next === 'done' ? o.doneLabel : o.label);
    fit(true);
  }
  function arm() { left = 1; set('armed'); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function finish() { set('done'); clearTimeout(resetT); resetT = setTimeout(() => root.isConnected && set('idle'), 2200); }
  function click() {
    if (state === 'idle') arm();
    else if (state === 'armed') { set('idle'); if (!reduce) btn.animate([{ rotate: '0deg' }, { rotate: '-4deg' }, { rotate: '3deg' }, { rotate: '0deg' }], { duration: 360 }); }
  }
  if (o.still) { btn.style.pointerEvents = 'none'; btn.tabIndex = -1; left = 0.62; set('armed'); requestAnimationFrame(() => requestAnimationFrame(burn)); }
  else {
    btn.addEventListener('click', click);
    btn.addEventListener('pointerenter', () => { hovering = !!o.pause; root.classList.toggle('held', hovering && state === 'armed'); });
    btn.addEventListener('pointerleave', () => { hovering = false; root.classList.remove('held'); });
    set('idle');
  }
  text();
  return {
    set(p) { o = { ...o, ...p }; text(); },
    replay() { clearTimeout(resetT); arm(); },
    destroy() { cancelAnimationFrame(raf); clearTimeout(resetT); root.remove(); },
  };
}

export const fuseButton = {
  id: 'fuse-button', name: 'Fuse Button', category: 'Buttons', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Action button whose done state carries an undo on a burning fuse: sparks fly off the tip, hovering pinches it out, and it lands on a quiet confirmation.',
  about: 'a pill button ("Archive" with a box icon). Pressing it swaps to "Undo" and a fuse lights around the pill\'s outline from the top middle, burning clockwise: the unburnt wick is coloured, the burnt part a faint ash line, a glowing spark rides the tip and throws off little falling sparks. Hovering the button pinches the fuse so it waits. Pressing Undo puts it back; if the fuse runs out it settles on "Archived" with a check, then resets.',
  feel: (s) => `The fuse takes ${s.seconds}s. The pill resizes smoothly between labels (Archive, ${s.undoLabel}, ${s.doneLabel}) and the fuse path is rebuilt to match. Hover ${s.pause ? 'pauses' : 'does not pause'} it; sparks are ${s.sparks ? 'on' : 'off'}. The button's aria-label says how long is left.`,
  css: `.fz { font-family: inherit; }
.fz-btn { position: relative; appearance: none; margin: 0; border: 0; display: inline-flex; align-items: center; padding: 10px 18px; border-radius: 999px; font: inherit; font-size: 14px; font-weight: 500; color: inherit;
  background: color-mix(in srgb, currentColor 8%, transparent); cursor: pointer; transition: background-color .25s; -webkit-tap-highlight-color: transparent; }
.fz-btn:hover { background: color-mix(in srgb, currentColor 12%, transparent); } .fz-btn:active { scale: .97; }
.fz-btn:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.fz-labels { display: grid; overflow: hidden; white-space: nowrap; transition: width .4s cubic-bezier(.3,1.3,.5,1); }
.fz-labels > span { grid-area: 1 / 1; display: inline-flex; align-items: center; gap: 7px; justify-self: start; opacity: 0; filter: blur(3px); translate: 0 8px; transition: opacity .25s, filter .25s, translate .35s; }
.fz:not([data-state]) .fz-a, .fz[data-state="idle"] .fz-a, .fz[data-state="armed"] .fz-b, .fz[data-state="done"] .fz-c { opacity: 1; filter: none; translate: 0 0; }
.fz-labels svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.fz-fuse { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; opacity: 0; transition: opacity .2s; }
.fz[data-state="armed"] .fz-fuse { opacity: 1; }
.fz-fuse path { fill: none; stroke-width: 2.5; stroke-linecap: round; }
.fz-ash { stroke: currentColor; opacity: .14; } .fz-wick { stroke: var(--fz-c, #f76b15); }
.fz-spark { position: absolute; left: -4px; top: -4px; width: 8px; height: 8px; border-radius: 50%; background: #fff6d6; pointer-events: none; opacity: 0;
  box-shadow: 0 0 6px 2px #ffd166, 0 0 14px 5px color-mix(in srgb, var(--fz-c, #f76b15) 70%, transparent); }
.fz[data-state="armed"] .fz-spark { opacity: 1; animation: fz-flicker .12s steps(2) infinite; }
.fz.held .fz-spark { animation: none; opacity: .45; box-shadow: 0 0 4px 1px #ffd166; }
.fz-bit { position: absolute; left: -1.5px; top: -1.5px; width: 3px; height: 3px; border-radius: 50%; background: #ffcf70; pointer-events: none; }
@keyframes fz-flicker { 50% { scale: .7; } }`,
  mount: mountFuseButton,
  defaults: { label: 'Archive', undoLabel: 'Undo', doneLabel: 'Archived', seconds: 5, color: '#f76b15', sparks: true, pause: true },
  controls: [
    ['seconds', 'Fuse', 'range', 2, 12, 0.5, 's'], ['sparks', 'Sparks', 'toggle'], ['pause', 'Hover Pauses', 'toggle'], ['color', 'Fuse Colour', 'color'],
    ['label', 'Label', 'text', 24], ['undoLabel', 'Undo Label', 'text', 24], ['doneLabel', 'Done Label', 'text', 24],
  ],
  props: { seconds: 'How long the fuse burns before the action sticks.', pause: 'Hovering the button pinches the fuse so it waits.', sparks: 'Throw sparks off the burning tip.', color: 'The wick colour.' },
};

// ---- Pulse Heart ----------------------------------------------------------------------------
function mountPulseHeart(host, o) {
  const root = document.createElement('button');
  root.type = 'button';
  root.className = 'phb';
  root.innerHTML = `<span class="phb-icon"><i class="phb-ring"></i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-7.5-10.1A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.8c0 5.5-7.5 10.1-7.5 10.1z"/></svg></span><span class="phb-count" aria-hidden="true"></span>`;
  host.append(root);
  const icon = root.querySelector('svg'), ring = root.querySelector('.phb-ring'), count = root.querySelector('.phb-count'), box = root.querySelector('.phb-icon');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let liked = false, n = o.count;
  const fmt = (x) => x.toLocaleString('en-US');
  function digits(next, dir) {
    const old = [...count.children].map((s) => s.dataset.c), chars = [...fmt(next)];
    // only the digits that change roll, like an odometer
    count.replaceChildren(...chars.map((c, i) => {
      const slot = document.createElement('span');
      slot.className = 'phb-slot'; slot.dataset.c = c;
      const now = document.createElement('span'); now.textContent = c; slot.append(now);
      const before = old[i - (chars.length - old.length)];
      if (dir && before !== undefined && before !== c && !reduce) {
        const prev = document.createElement('span'); prev.textContent = before; slot.append(prev);
        prev.animate([{ translate: '0 0' }, { translate: `0 ${dir > 0 ? -100 : 100}%` }], { duration: 300, easing: 'cubic-bezier(.5,0,.5,1)', fill: 'forwards' }).onfinish = () => prev.remove();
        now.animate([{ translate: `0 ${dir > 0 ? 100 : -100}%` }, { translate: '0 0' }], { duration: 300, delay: 40 * (chars.length - i), easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' });
      }
      return slot;
    }));
    root.setAttribute('aria-label', `${liked ? 'Unlike' : 'Like'}, ${fmt(next)} likes`);
  }
  function burst() {
    if (!o.burst || reduce) return;
    const k = Math.round(o.particles);
    for (let i = 0; i < k; i++) {
      const p = document.createElement('i');
      p.className = 'phb-dot';
      const a = (i / k) * Math.PI * 2 - Math.PI / 2 + (Math.random() - 0.5) * 0.4, d = 18 + Math.random() * 10;
      p.style.background = i % 2 ? o.color : `color-mix(in srgb, ${o.color} 55%, #ffd166)`;
      box.append(p);
      p.animate([{ translate: '0 0', scale: 1, opacity: 1 }, { translate: `${Math.cos(a) * d}px ${Math.sin(a) * d}px`, scale: 0.2, opacity: 0 }], { duration: 520 + Math.random() * 200, delay: 120, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }).onfinish = () => p.remove();
    }
  }
  function toggle() {
    liked = !liked;
    n += liked ? 1 : -1;
    root.classList.toggle('on', liked);
    root.setAttribute('aria-pressed', String(liked));
    digits(n, liked ? 1 : -1);
    if (reduce) return;
    if (liked) {
      // contracts to a dot, flips colour at its smallest, then pulses back past full size
      icon.animate([{ scale: 1, fill: 'transparent' }, { scale: 0.18, offset: 0.28 }, { scale: o.pulse, offset: 0.62 }, { scale: 0.94, offset: 0.82 }, { scale: 1 }], { duration: o.duration * 1000, easing: 'ease-in-out' });
      ring.animate([{ scale: 0.2, opacity: 0, borderWidth: '6px' }, { scale: 0.2, opacity: 1, offset: 0.25 }, { scale: 1.6, opacity: 0, borderWidth: '0px' }], { duration: o.duration * 1000, easing: 'ease-out' });
      burst();
    } else icon.animate([{ scale: 1 }, { scale: 0.82 }, { scale: 1 }], { duration: 280, easing: 'ease-out' });
  }
  function style() { root.style.setProperty('--ph-c', o.color); }
  if (o.still) { root.style.pointerEvents = 'none'; root.tabIndex = -1; liked = true; n = o.count + 1; root.classList.add('on'); }
  else root.addEventListener('click', toggle);
  style(); digits(n, 0);
  return {
    set(p) { o = { ...o, ...p }; if ('count' in p) { n = o.count + (liked ? 1 : 0); digits(n, 0); } style(); },
    replay() { if (liked) toggle(); setTimeout(() => root.isConnected && toggle(), liked ? 400 : 0); },
    destroy() { root.remove(); },
  };
}

export const pulseHeart = {
  id: 'pulse-heart', name: 'Pulse Heart', category: 'Buttons', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Like button that contracts to a dot, flips colour and pulses back with a ring and a burst, while only the digits that change roll over.',
  about: 'a like pill with an outline heart and a count ("1,204"). Pressing it squeezes the heart down to a dot, flips it to a filled colour at its smallest, then pulses it back past full size while a ring expands from it and small dots burst outward. The count ticks over like an odometer: only the digits that change roll, right to left. Pressing again unlikes with a small deflate and the count rolls back down.',
  feel: (s) => `The like animation takes ${s.duration}s and peaks at ${s.pulse}×; ${s.burst ? `${s.particles} particles burst out` : 'no burst'}. The heart colour is ${s.color}. It's a button with aria-pressed and an aria-label carrying the count.`,
  css: `.phb { appearance: none; margin: 0; border: 0; display: inline-flex; align-items: center; gap: 8px; padding: 9px 16px 9px 12px; border-radius: 999px; font: inherit; font-size: 14px; font-weight: 600; color: inherit;
  background: color-mix(in srgb, currentColor 8%, transparent); cursor: pointer; transition: background-color .25s; -webkit-tap-highlight-color: transparent; }
.phb:hover { background: color-mix(in srgb, currentColor 12%, transparent); } .phb:active { scale: .96; }
.phb:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.phb-icon { position: relative; display: grid; place-items: center; width: 22px; height: 22px; }
.phb-icon svg { width: 22px; height: 22px; fill: transparent; stroke: currentColor; stroke-width: 1.8; stroke-linejoin: round; overflow: visible; transition: fill .15s .1s, stroke .15s .1s; }
.phb.on .phb-icon svg { fill: var(--ph-c, #e5484d); stroke: var(--ph-c, #e5484d); }
.phb-ring { position: absolute; inset: -6px; border-radius: 50%; border: 0 solid var(--ph-c, #e5484d); opacity: 0; pointer-events: none; }
.phb-dot { position: absolute; left: 50%; top: 50%; width: 5px; height: 5px; margin: -2.5px; border-radius: 50%; pointer-events: none; }
.phb-count { display: inline-flex; font-variant-numeric: tabular-nums; }
.phb-slot { display: grid; overflow: hidden; } .phb-slot > span { grid-area: 1 / 1; }`,
  mount: mountPulseHeart,
  defaults: { count: 1204, color: '#e5484d', pulse: 1.3, duration: 0.6, burst: true, particles: 8 },
  controls: [
    ['count', 'Count', 'range', 0, 99999, 1], ['pulse', 'Pulse', 'range', 1, 1.6, 0.02, '×'], ['duration', 'Duration', 'range', 0.3, 1.2, 0.05, 's'],
    ['particles', 'Particles', 'range', 3, 16, 1], ['burst', 'Burst', 'toggle'], ['color', 'Heart', 'color'],
  ],
  props: { count: 'Likes before this person\'s.', pulse: 'How far past full size the heart pulses.', burst: 'Throw a ring of dots out when liked.' },
};

// ---- Hold Button ----------------------------------------------------------------------------
function mountHoldButton(host, o) {
  const root = document.createElement('button');
  root.type = 'button';
  root.className = 'hdb';
  const face = (cls) => `<span class="${cls}"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4.5h4V7M6.5 7l1 12.5h9l1-12.5M10.5 11v5M13.5 11v5"/></svg><span class="hdb-t"></span></span>`;
  root.innerHTML = `${face('hdb-face')}<span class="hdb-fill">${face('hdb-face')}</span>`;
  host.append(root);
  const fill = root.querySelector('.hdb-fill');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let p = 0, held = false, done = false, raf = 0, last = 0, t = 0, resetT = 0;
  function text(s) { root.querySelectorAll('.hdb-t').forEach((el) => { el.textContent = s; }); }
  function style() { root.style.setProperty('--hb-c', o.color); if (!done) text(o.label); }
  function paint() {
    const W = root.offsetWidth, H = root.offsetHeight, x = p * W, amp = p > 0 && p < 1 ? Math.min(5, W * 0.02) * o.wave : 0, pts = ['0 0'];
    // the fill's front edge is a little wave
    for (let i = 0; i <= 8; i++) { const y = (i / 8) * H; pts.push(`${(x + Math.sin(i / 8 * Math.PI * 2 + t * 9) * amp).toFixed(1)}px ${y.toFixed(1)}px`); }
    pts.push(`0 ${H}px`);
    fill.style.clipPath = p >= 1 ? 'none' : `polygon(${pts.join(',')})`;
    const shake = held && !reduce ? Math.pow(p, 3) * o.shake * 2.2 : 0;
    root.style.translate = shake ? `${((Math.random() - 0.5) * shake).toFixed(2)}px ${((Math.random() - 0.5) * shake * 0.5).toFixed(2)}px` : '';
    root.setAttribute('aria-valuenow', String(Math.round(p * 100)));
  }
  function frame(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now; t += dt;
    if (held) p = Math.min(1, p + dt / o.duration);
    else p = Math.max(0, p - dt / (o.duration * 0.28));
    paint();
    if (held && p >= 1) complete();
    raf = (held || p > 0) && !done ? requestAnimationFrame(frame) : 0;
  }
  function start() { if (done) return; held = true; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { held = false; }
  function complete() {
    done = true; held = false; root.classList.add('done'); text(o.doneLabel); paint();
    navigator.vibrate?.(30);
    if (!reduce) root.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 320, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    clearTimeout(resetT);
    resetT = setTimeout(() => { if (!root.isConnected) return; done = false; p = 0; root.classList.remove('done'); text(o.label); paint(); }, 1800);
  }
  function key(e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } }
  function keyUp(e) { if (e.key === ' ' || e.key === 'Enter') stop(); }
  root.setAttribute('role', 'button');
  root.setAttribute('aria-valuemin', '0'); root.setAttribute('aria-valuemax', '100');
  if (o.still) { root.style.pointerEvents = 'none'; root.tabIndex = -1; p = 0.62; requestAnimationFrame(paint); }
  else {
    root.addEventListener('pointerdown', (e) => { root.setPointerCapture(e.pointerId); start(); });
    root.addEventListener('pointerup', stop); root.addEventListener('pointercancel', stop); root.addEventListener('lostpointercapture', stop);
    root.addEventListener('keydown', key); root.addEventListener('keyup', keyUp); root.addEventListener('blur', stop);
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  style(); paint();
  return {
    set(q) { o = { ...o, ...q }; style(); paint(); },
    replay() { start(); setTimeout(() => { if (!done) stop(); }, o.duration * 1000 + 80); },
    destroy() { cancelAnimationFrame(raf); clearTimeout(resetT); root.remove(); },
  };
}

export const holdButton = {
  id: 'hold-button', name: 'Hold Button', category: 'Buttons', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Hold to delete: a wavy fill sweeps across, the button trembles harder as it nears the end, and letting go early drains it back.',
  about: 'a "Hold to delete" pill with a trash icon. Pressing and holding fills it from the left with the accent colour; the fill\'s front edge is a gentle wave and the label switches to white wherever the fill covers it. As it nears the end the button trembles more and more. Letting go early drains the fill back quickly. Completing it pulses the button, vibrates on phones and reads "Deleted" before resetting.',
  feel: (s) => `It takes ${s.duration}s of holding; releasing drains it about 3.5× faster. Shake ${s.shake} grows with the cube of the progress; wave ${s.wave}. Works with Space or Enter held down, and it reports its progress through aria-valuenow.`,
  css: `.hdb { position: relative; appearance: none; margin: 0; border: 0; padding: 0; border-radius: 999px; font: inherit; font-size: 14px; font-weight: 600; color: inherit; cursor: pointer; user-select: none; -webkit-user-select: none; touch-action: none;
  background: color-mix(in srgb, currentColor 8%, transparent); overflow: hidden; -webkit-tap-highlight-color: transparent; }
.hdb:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.hdb-face { display: inline-flex; align-items: center; gap: 8px; padding: 11px 20px 11px 16px; white-space: nowrap; }
.hdb-face svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.hdb-fill { position: absolute; inset: 0; display: flex; color: #fff; background: var(--hb-c, #5b2bff); }
.hdb.done { box-shadow: 0 8px 24px -6px color-mix(in srgb, var(--hb-c, #5b2bff) 60%, transparent); }`,
  mount: mountHoldButton,
  defaults: { label: 'Hold to delete', doneLabel: 'Deleted', duration: 1.4, shake: 0.6, wave: 0.6, color: '#5b2bff' },
  controls: [
    ['duration', 'Hold Time', 'range', 0.4, 4, 0.1, 's'], ['shake', 'Tremble', 'range', 0, 1, 0.05], ['wave', 'Wave', 'range', 0, 1, 0.05],
    ['color', 'Fill', 'color'], ['label', 'Label', 'text', 30], ['doneLabel', 'Done Label', 'text', 30],
  ],
  props: { duration: 'Seconds of holding needed.', shake: 'How hard it trembles near the end.', wave: 'How wavy the fill\'s front edge is.' },
};

// ---- Sling Button ---------------------------------------------------------------------------
function mountSlingButton(host, o) {
  const root = document.createElement('div');
  root.className = 'sl';
  root.innerHTML = `<svg class="sl-bands" aria-hidden="true"><line class="sl-band"/><line class="sl-band"/><g class="sl-path"></g></svg>
    <i class="sl-post l"></i><i class="sl-post r"></i><span class="sl-sent" aria-live="polite"></span>
    <button type="button" class="sl-btn" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>`;
  host.append(root);
  const btn = root.querySelector('.sl-btn'), bands = root.querySelectorAll('.sl-band'), pathG = root.querySelector('.sl-path'), sent = root.querySelector('.sl-sent');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let drag = false, sx = 0, sy = 0, px = 0, py = 0, raf = 0, flying = false;
  const W = 280, H = 240, hx = W / 2, hy = H * 0.62;
  root.style.width = `${W}px`; root.style.height = `${H}px`;
  root.querySelector('.sl-bands').setAttribute('viewBox', `0 0 ${W} ${H}`);
  function place() {
    btn.style.transform = `translate(${hx + px - 24}px, ${hy + py - 24}px) rotate(${px || py ? Math.atan2(-px, py) * 180 / Math.PI : 0}deg)`;
    const posts = [[hx - 34, hy - 6], [hx + 34, hy - 6]], len = Math.hypot(px, py), tension = Math.min(1, len / o.reach);
    bands.forEach((b, i) => {
      b.setAttribute('x1', posts[i][0]); b.setAttribute('y1', posts[i][1]); b.setAttribute('x2', hx + px); b.setAttribute('y2', hy + py);
      b.style.strokeWidth = String(3 - tension * 1.8);
      b.style.opacity = String(0.25 + tension * 0.5);
    });
    // a dotted preview of where it will fly
    const dots = Math.round(tension * 7);
    pathG.innerHTML = '';
    for (let i = 1; i <= dots; i++) {
      const f = i / 7, gx = hx - px * f * 2.4, gy = hy - py * f * 2.4 + f * f * 40 * (1 - tension);
      pathG.insertAdjacentHTML('beforeend', `<circle cx="${gx.toFixed(1)}" cy="${gy.toFixed(1)}" r="${(2.2 - f).toFixed(2)}" opacity="${(1 - f * 0.7).toFixed(2)}"/>`);
    }
    root.style.setProperty('--sl-t', tension.toFixed(3));
  }
  function spring(done) {
    let vx = 0, vy = 0, last = performance.now();
    const k = 380, c = 2 * Math.sqrt(k) * (1 - o.bounce * 0.8);
    const step = (now) => {
      const dt = Math.min(1 / 30, (now - last) / 1000); last = now;
      vx += (-k * px - c * vx) * dt; vy += (-k * py - c * vy) * dt; px += vx * dt; py += vy * dt;
      place();
      if (Math.abs(px) + Math.abs(py) + Math.abs(vx) * 0.02 + Math.abs(vy) * 0.02 > 0.15) raf = requestAnimationFrame(step); else { px = py = 0; place(); raf = 0; done?.(); }
    };
    raf = requestAnimationFrame(step);
  }
  function fire(power) {
    flying = true;
    const len = Math.hypot(px, py) || 1, dx = -px / len, dy = -py / len || -1, dist = 260 * power + 120;
    pathG.innerHTML = '';
    bands.forEach((b) => b.animate([{ opacity: b.style.opacity }, { opacity: 0.25 }], { duration: 200 }));
    const from = btn.style.transform;
    px = 0; py = 0;
    if (!reduce) {
      // the bands snap back while the button flies off and shrinks away
      const end = `translate(${hx - 24 + dx * dist}px, ${hy - 24 + dy * dist}px) rotate(${Math.atan2(dx, -dy) * 180 / Math.PI}deg) scale(.4)`;
      btn.animate([{ transform: from, opacity: 1 }, { transform: end, opacity: 0 }], { duration: 360 + 200 * (1 - power), easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
    }
    place();
    sent.textContent = o.sentLabel;
    root.classList.add('sent');
    setTimeout(() => {
      if (!root.isConnected) return;
      root.classList.remove('sent');
      btn.getAnimations().forEach((a) => a.cancel());
      if (!reduce) btn.animate([{ scale: '0', opacity: 0 }, { scale: '1.15', opacity: 1, offset: 0.6 }, { scale: '1', opacity: 1 }], { duration: 420, easing: 'ease-out' });
      flying = false;
    }, 1300);
  }
  function down(e) { if (flying) return; drag = true; btn.setPointerCapture(e.pointerId); sx = e.clientX; sy = e.clientY; cancelAnimationFrame(raf); root.classList.add('pull'); }
  function move(e) {
    if (!drag) return;
    let dx = e.clientX - sx, dy = e.clientY - sy;
    const len = Math.hypot(dx, dy), max = o.reach;
    // the band gets stiffer the further it's pulled
    if (len > 0) { const k = max * (1 - Math.exp(-len / max)) / len; dx *= k; dy *= k; }
    px = dx; py = dy; place();
  }
  function up() {
    if (!drag) return;
    drag = false; root.classList.remove('pull');
    const power = Math.min(1, Math.hypot(px, py) / o.reach);
    if (power > 0.3) fire(power);
    else if (power < 0.04) { py = -1; fire(0.35); }
    else spring();
  }
  if (o.still) { root.style.pointerEvents = 'none'; px = -22; py = 48; }
  else { btn.addEventListener('pointerdown', down); btn.addEventListener('pointermove', move); btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); }
  function style() { root.classList.toggle('tint', o.color !== '#000000'); root.style.setProperty('--sl-c', o.color); }
  style(); place();
  return {
    set(p) { o = { ...o, ...p }; style(); place(); },
    replay() {
      if (flying) return;
      const t0 = performance.now();
      const pull = (now) => {
        if (!root.isConnected) return;
        const f = Math.min(1, (now - t0) / 700), e = 1 - (1 - f) ** 3;
        px = -18 * e; py = o.reach * 0.9 * e; place();
        if (f < 1) requestAnimationFrame(pull); else setTimeout(() => fire(0.9), 160);
      };
      requestAnimationFrame(pull);
    },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const slingButton = {
  id: 'sling-button', name: 'Sling Button', category: 'Buttons', added: '2026-11-11', ratio: '1 / 1',
  desc: 'Send button you pull back like a slingshot: the bands stretch, a dotted arc shows the shot, and letting go fires it off. A click sends a small hop.',
  about: 'a round send button (an up arrow) held between two small posts by two elastic bands. Drag it back and the bands stretch thinner and darker, the button turns to aim the opposite way, and a dotted arc previews the shot. Let go far enough and it fires off in that direction, shrinking away as the bands snap back, a "Sent" label appears, and a new button pops in. A short pull springs back; a plain click fires a small hop straight up.',
  feel: (s) => `The pull gives more resistance the further it goes, approaching ${s.reach}px. Over 30% of that it fires; less springs back with bounce ${s.bounce}. The button colour is ${s.color}.`,
  css: `.sl { position: relative; font-family: inherit; user-select: none; }
.sl-bands { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.sl-band { stroke: currentColor; stroke-linecap: round; }
.sl-path circle { fill: currentColor; }
.sl-post { position: absolute; top: calc(62% - 12px); width: 6px; height: 18px; border-radius: 3px; background: currentColor; opacity: .3; }
.sl-post.l { left: calc(50% - 37px); } .sl-post.r { left: calc(50% + 31px); }
.sl-btn { position: absolute; left: 0; top: 0; width: 48px; height: 48px; display: grid; place-items: center; appearance: none; margin: 0; padding: 0; border: 0; border-radius: 50%;
  background: currentColor; color: inherit; cursor: grab; touch-action: none; box-shadow: 0 6px 16px -4px rgb(0 0 0 / .35); -webkit-tap-highlight-color: transparent; }
.sl.pull .sl-btn { cursor: grabbing; }
.sl-btn:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.sl.tint .sl-btn { background: var(--sl-c); }
.sl-btn svg { width: 20px; height: 20px; fill: none; stroke: var(--kit-bg, #fff); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.sl.tint .sl-btn svg { stroke: #fff; }
.sl-sent { position: absolute; left: 50%; top: 18%; translate: -50% 6px; font-size: 13px; font-weight: 600; opacity: 0; transition: opacity .25s, translate .3s; }
.sl.sent .sl-sent { opacity: .7; translate: -50% 0; }`,
  mount: mountSlingButton,
  defaults: { reach: 80, bounce: 0.6, color: '#000000', sentLabel: 'Sent' },
  controls: [['reach', 'Reach', 'range', 40, 120, 2, 'px'], ['bounce', 'Bounce', 'range', 0, 1, 0.05], ['color', 'Button', 'color'], ['sentLabel', 'Sent Label', 'text', 20]],
  props: { color: 'Button colour; black (#000000) follows the text colour.', reach: 'How far the band can be pulled, roughly.', bounce: 'How much a short pull wobbles as it springs back.' },
};

// ---- Slide Commit ---------------------------------------------------------------------------
function mountSlideCommit(host, o) {
  const root = document.createElement('div');
  root.className = 'scm';
  root.innerHTML = `<div class="scm-track"><span class="scm-label"></span><span class="scm-result"><svg viewBox="0 0 24 24"><path class="ok" d="m5 12.5 4.5 4.5L19 7.5"/><path class="no" d="M7 7l10 10M17 7 7 17"/></svg><span></span></span>
    <button type="button" class="scm-knob" aria-label=""><svg viewBox="0 0 24 24"><path class="arrow" d="M5 12h14M13 6l6 6-6 6"/><circle class="spin" cx="12" cy="12" r="7"/></svg></button></div>`;
  host.append(root);
  const track = root.firstElementChild, knob = root.querySelector('.scm-knob'), label = root.querySelector('.scm-label'), result = root.querySelector('.scm-result span');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let x = 0, sx = 0, drag = false, max = 0, state = 'idle', sprint = null, timer = 0;
  function style() {
    root.style.setProperty('--scm-w', `${o.width}px`);
    root.style.setProperty('--scm-track', o.track === '#000000' ? 'color-mix(in srgb, currentColor 8%, transparent)' : o.track);
    label.textContent = o.label;
    knob.setAttribute('aria-label', o.label);
    max = o.width - 48;
  }
  function place() { knob.style.transform = `translateX(${x}px)`; label.style.opacity = String(Math.max(0, 1 - x / (max * 0.6))); }
  function back() {
    if (reduce) { x = 0; place(); return; }
    const from = x;
    knob.animate([{ transform: `translateX(${from}px)` }, { transform: 'translateX(0)' }], { duration: 420, easing: 'cubic-bezier(.3,1.5,.5,1)' });
    x = 0; place();
  }
  function commit() {
    state = 'run'; root.dataset.state = 'run';
    x = max; place();
    // the knob sprints back and forth while the action runs
    if (!reduce) sprint = knob.animate([{ transform: `translateX(${max}px)` }, { transform: 'translateX(0px)' }], { duration: 520, direction: 'alternate', iterations: Infinity, easing: 'cubic-bezier(.6,0,.4,1)' });
    const ok = o.outcome === 'resolve' || (o.outcome === 'random' && Math.random() > 0.35);
    timer = setTimeout(() => finish(ok), o.latency);
  }
  function finish(ok) {
    sprint?.cancel(); sprint = null;
    state = ok ? 'done' : 'fail'; root.dataset.state = state;
    result.textContent = ok ? o.doneLabel : o.errorLabel;
    if (!ok && !reduce) track.animate([0, -8, 7, -5, 3, 0].map((d) => ({ translate: `${d}px 0` })), { duration: 420 });
    timer = setTimeout(reset, ok ? 2200 : 1800);
  }
  function reset() { if (!root.isConnected) return; state = 'idle'; delete root.dataset.state; x = 0; place(); }
  function down(e) { if (state !== 'idle') return; drag = true; knob.setPointerCapture(e.pointerId); sx = e.clientX - x; }
  function move(e) { if (!drag) return; const raw = e.clientX - sx; x = raw > max ? max + (raw - max) * 0.12 : Math.max(raw < 0 ? raw * 0.12 : raw, -6); place(); }
  function up() { if (!drag) return; drag = false; if (x >= max * 0.9) commit(); else back(); }
  function key(e) { if ((e.key === 'Enter' || e.key === ' ') && state === 'idle') { e.preventDefault(); commit(); } }
  if (o.still) { root.style.pointerEvents = 'none'; knob.tabIndex = -1; x = 0; }
  else { knob.addEventListener('pointerdown', down); knob.addEventListener('pointermove', move); knob.addEventListener('pointerup', up); knob.addEventListener('pointercancel', up); knob.addEventListener('keydown', key); }
  style(); place();
  return {
    set(p) { o = { ...o, ...p }; style(); if (state === 'idle') place(); },
    replay() {
      if (state !== 'idle') return;
      const t0 = performance.now();
      const step = (now) => { if (!root.isConnected) return; const f = Math.min(1, (now - t0) / 650); x = max * (1 - (1 - f) ** 3); place(); if (f < 1) requestAnimationFrame(step); else commit(); };
      requestAnimationFrame(step);
    },
    destroy() { clearTimeout(timer); sprint?.cancel(); root.remove(); },
  };
}

export const slideCommit = {
  id: 'slide-commit', name: 'Slide Commit', category: 'Buttons', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Slide-to-confirm handle that sprints back and forth while your action runs, then collapses into a done pill, or shakes with the error.',
  about: 'a "Slide to pay" track with a round arrow knob at its left end and a shimmering label. Dragging the knob fades the label; past the end it gives with rubber-band resistance, and letting go short springs it back. Reaching the end commits: the knob sprints back and forth along the track (its arrow turning into a spinner) while the action runs, then the track collapses into a compact pill with a check and the done label, or shakes and shows the error label in red, before resetting.',
  feel: (s) => `The action takes ${s.latency}ms and ${s.outcome === 'resolve' ? 'succeeds' : s.outcome === 'reject' ? 'fails' : 'succeeds about two times in three'}. Labels: "${s.label}", "${s.doneLabel}", "${s.errorLabel}". The track is ${s.width}px wide. Enter or Space on the knob commits it.`,
  css: `.scm { font-family: inherit; font-size: 14px; }
.scm-track { position: relative; display: flex; align-items: center; justify-content: center; width: var(--scm-w, 240px); height: 48px; border-radius: 999px; background: var(--scm-track); overflow: hidden;
  transition: width .5s cubic-bezier(.3,1.2,.5,1), background-color .3s; }
.scm-label { padding-left: 34px; font-weight: 500; opacity: .55; background: linear-gradient(90deg, currentColor 40%, color-mix(in srgb, currentColor 30%, transparent) 50%, currentColor 60%) 0 0 / 300% 100%;
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: scm-shine 2.4s linear infinite; }
@keyframes scm-shine { from { background-position: 100% 0; } to { background-position: -50% 0; } }
.scm-knob { position: absolute; left: 4px; top: 4px; width: 40px; height: 40px; display: grid; place-items: center; appearance: none; margin: 0; padding: 0; border: 0; border-radius: 50%;
  color: inherit; background: currentColor; cursor: grab; touch-action: none; -webkit-tap-highlight-color: transparent; }
.scm-knob:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.scm-knob svg { width: 18px; height: 18px; fill: none; stroke: var(--kit-bg, #fff); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.scm-knob .spin { opacity: 0; stroke-dasharray: 30 50; transform-origin: center; }
.scm[data-state="run"] .scm-knob .arrow { opacity: 0; }
.scm[data-state="run"] .scm-knob .spin { opacity: 1; animation: scm-spin .7s linear infinite; }
@keyframes scm-spin { to { rotate: 360deg; } }
.scm[data-state="run"] .scm-label { opacity: 0; }
.scm-result { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 6px; font-weight: 600; opacity: 0; scale: .8; transition: opacity .25s .15s, scale .4s .15s cubic-bezier(.3,1.5,.5,1); }
.scm-result svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.scm-result path { display: none; }
.scm[data-state="done"] .scm-track { width: 132px; color: var(--kit-bg, #fff); background: #30a46c; }
.scm[data-state="fail"] .scm-track { width: 190px; color: #fff; background: #e5484d; }
.scm[data-state="done"] .ok, .scm[data-state="fail"] .no { display: block; }
.scm:is([data-state="done"], [data-state="fail"]) .scm-result { opacity: 1; scale: 1; }
.scm:is([data-state="done"], [data-state="fail"]) :is(.scm-knob, .scm-label) { opacity: 0; scale: .4; transition: opacity .2s, scale .3s; }`,
  mount: mountSlideCommit,
  defaults: { outcome: 'resolve', latency: 1800, label: 'Slide to pay', doneLabel: 'Paid', errorLabel: 'Payment failed', width: 240, track: '#000000' },
  controls: [
    ['outcome', 'Outcome', 'select', [['resolve', 'Resolve'], ['reject', 'Reject'], ['random', 'Random']]],
    ['latency', 'Latency', 'range', 300, 5000, 100, 'ms'], ['width', 'Width', 'range', 200, 340, 2, 'px'], ['track', 'Track', 'color'],
    ['label', 'Label', 'text', 30], ['doneLabel', 'Done Label', 'text', 24], ['errorLabel', 'Error Label', 'text', 30],
  ],
  props: { outcome: 'Whether the action succeeds, fails, or either.', latency: 'How long the action runs.', track: 'Track colour; black (#000000) is a faint tint of the text colour.' },
};

// ---- Dodge Field ----------------------------------------------------------------------------
function mountDodgeField(host, o) {
  const root = document.createElement('div');
  root.className = 'dg';
  root.innerHTML = '<button type="button" class="dg-btn"></button><span class="dg-note" aria-live="polite"></span>';
  host.append(root);
  const btn = root.firstElementChild, note = root.lastElementChild;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, raf = 0, last = 0, dodges = 0, awayT = 0, caught = false;
  const W = 300, H = 220;
  root.style.width = `${W}px`; root.style.height = `${H}px`;
  function style() { const s = document.createElement('span'); s.textContent = o.label; btn.replaceChildren(s); root.classList.toggle('tint', o.color !== '#000000'); root.style.setProperty('--dg-c', o.color); }
  function paint() {
    const sp = Math.hypot(vx, vy), q = Math.min(0.25, sp / 3000 * o.squash), a = Math.atan2(vy, vx);
    btn.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${a}rad) scale(${1 + q}, ${1 - q}) rotate(${-a}rad) rotate(${(vx * 0.01).toFixed(2)}deg)`;
  }
  function tick(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    const k = tx || ty ? 240 : 90, c = 2 * Math.sqrt(k) * (tx || ty ? 0.75 : 0.55);
    vx += (-k * (x - tx) - c * vx) * dt; vy += (-k * (y - ty) - c * vy) * dt; x += vx * dt; y += vy * dt;
    paint();
    raf = Math.abs(x - tx) + Math.abs(y - ty) > 0.2 || Math.hypot(vx, vy) > 2 ? requestAnimationFrame(tick) : 0;
  }
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function ghost() {
    if (!o.trail || reduce) return;
    const g = btn.cloneNode(true);
    g.className = 'dg-btn dg-ghost'; g.removeAttribute('id'); g.tabIndex = -1; g.setAttribute('aria-hidden', 'true');
    root.insertBefore(g, btn);
    g.animate([{ opacity: 0.35 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' }).onfinish = () => g.remove();
  }
  // the first reaches (up to the dodge count) make it slip away from the pointer, then it glides home
  function near(e) {
    if (caught || dodges >= o.dodges || reduce) return;
    const r = btn.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = cx - e.clientX, dy = cy - e.clientY, d = Math.hypot(dx, dy);
    if (d > o.reach) return;
    dodges++;
    const ux = dx / (d || 1), uy = dy / (d || 1), side = Math.random() < 0.5 ? -1 : 1;
    tx = Math.max(-W / 2 + 50, Math.min(W / 2 - 50, x + (ux + side * uy * 0.6) * o.distance));
    ty = Math.max(-H / 2 + 24, Math.min(H / 2 - 24, y + (uy - side * ux * 0.6) * o.distance));
    ghost(); run();
    note.textContent = dodges >= o.dodges ? 'Okay, okay.' : ['Nope.', 'Not yet.', 'Too slow.', 'Missed.'][dodges % 4];
    clearTimeout(awayT);
    awayT = setTimeout(() => { tx = 0; ty = 0; run(); }, o.wait);
  }
  function click() {
    caught = true;
    note.textContent = o.caughtLabel;
    if (!reduce) btn.animate([{ scale: 1 }, { scale: 0.9 }, { scale: 1.08 }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
    setTimeout(() => { if (!root.isConnected) return; caught = false; dodges = 0; note.textContent = ''; }, 2000);
  }
  if (o.still) { root.style.pointerEvents = 'none'; btn.tabIndex = -1; x = 46; y = -28; paint(); }
  else {
    root.addEventListener('pointermove', near);
    btn.addEventListener('click', click);
    // keyboard people can always press it: focus doesn't dodge
  }
  style();
  return {
    set(p) { o = { ...o, ...p }; style(); },
    replay() { dodges = 0; caught = false; const r = btn.getBoundingClientRect(); near({ clientX: r.left + r.width / 2 - 30, clientY: r.top + r.height / 2 + 12 }); },
    destroy() { cancelAnimationFrame(raf); clearTimeout(awayT); root.remove(); },
  };
}

export const dodgeField = {
  id: 'dodge-field', name: 'Dodge Field', category: 'Buttons', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Wrapper that makes any child dodge the pointer\'s first reaches, leaving an afterimage, then glide home. After a few tries it gives in.',
  about: 'a playful wrapper: a button ("Nope") that slips away when the pointer first reaches for it. It darts away from the approach with a little sideways swerve, squashing along its direction of travel and leaving a fading afterimage, says something cheeky under itself, then glides back home on a soft spring. After a set number of dodges it gives in and can be pressed. Keyboard focus never dodges, so it always stays reachable.',
  feel: (s) => `It dodges when the pointer comes within ${s.reach}px, moving about ${s.distance}px, up to ${s.dodges} times, and heads home after ${s.wait}ms. Squash ${s.squash}; afterimage ${s.trail ? 'on' : 'off'}.`,
  css: `.dg { position: relative; display: grid; place-items: center; font-family: inherit; }
.dg-btn { grid-area: 1 / 1; appearance: none; margin: 0; border: 0; padding: 10px 22px; border-radius: 999px; font: inherit; font-size: 14px; font-weight: 600; color: inherit; background: currentColor;
  cursor: pointer; will-change: transform; -webkit-tap-highlight-color: transparent; }
.dg-btn > span { color: var(--kit-bg, #fff); }
.dg.tint .dg-btn { background: var(--dg-c); } .dg.tint .dg-btn > span { color: #fff; }
.dg-btn:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.dg-ghost { pointer-events: none; }
.dg-note { position: absolute; left: 0; right: 0; bottom: 8px; text-align: center; font-size: 12px; opacity: .5; min-height: 1em; }`,
  mount: mountDodgeField,
  defaults: { label: 'Nope', caughtLabel: 'Fine, you got me.', dodges: 3, reach: 70, distance: 90, wait: 900, squash: 0.6, trail: true, color: '#000000' },
  controls: [
    ['dodges', 'Dodges', 'range', 1, 8, 1], ['reach', 'Reach', 'range', 30, 140, 2, 'px'], ['distance', 'Distance', 'range', 30, 140, 2, 'px'], ['wait', 'Wait', 'range', 200, 3000, 50, 'ms'],
    ['squash', 'Squash', 'range', 0, 1, 0.05], ['trail', 'Afterimage', 'toggle'], ['color', 'Button', 'color'], ['label', 'Label', 'text', 20], ['caughtLabel', 'Caught Label', 'text', 40],
  ],
  props: { color: 'Button colour; black (#000000) follows the text colour.', dodges: 'How many times it slips away before giving in.', reach: 'How close the pointer gets before it dodges.', distance: 'How far it darts.', wait: 'How long it stays away before gliding home.' },
};

export const BUTTONS = [fuseButton, pulseHeart, holdButton, slingButton, slideCommit, dodgeField];
