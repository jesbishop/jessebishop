// Agent UI: what an AI is doing, how long it's taking, and how you talk to it.
// Every mount function is self-contained (it's copied out as-is) and returns { set, replay, destroy }.

// ---- Lattice Loader -------------------------------------------------------------------------
function mountLatticeLoader(host, o) {
  const root = document.createElement('div');
  root.className = 'll';
  root.setAttribute('role', 'status');
  root.innerHTML = '<span class="ll-grid" aria-hidden="true"></span><span class="ll-label"></span><span class="ll-time"></span>';
  host.append(root);
  const grid = root.querySelector('.ll-grid'), label = root.querySelector('.ll-label'), time = root.querySelector('.ll-time');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let dots = [], n = 3, raf = 0, t0 = 0, state = 'think', loopT = 0, elapsed = 0;
  const CHECK = [[0.12, 0.55], [0.26, 0.68], [0.4, 0.82], [0.52, 0.7], [0.63, 0.57], [0.74, 0.44], [0.85, 0.31], [0.95, 0.18]];

  function build() {
    n = Math.round(o.grid);
    const S = 14 + n * 2;
    grid.style.width = grid.style.height = `${S}px`;
    dots = Array.from({ length: n * n }, (_, i) => {
      const d = document.createElement('i');
      d.dataset.x = String(i % n); d.dataset.y = String(Math.floor(i / n));
      return d;
    });
    grid.replaceChildren(...dots);
    home();
  }
  function home() {
    const S = 14 + n * 2, step = S / n;
    dots.forEach((d) => { d.style.transform = `translate(${(+d.dataset.x + 0.5) * step - 1.5}px, ${(+d.dataset.y + 0.5) * step - 1.5}px)`; });
  }
  // when it's done, the dots gather into a check mark
  function check() {
    const S = 14 + n * 2, pts = dots.map((_, i) => CHECK[Math.min(CHECK.length - 1, Math.floor(i / dots.length * CHECK.length))]);
    dots.forEach((d, i) => { d.style.opacity = '1'; d.style.transform = `translate(${pts[i][0] * S - 1.5}px, ${pts[i][1] * S - 1.5}px)`; });
  }
  function level(x, y, t) {
    const c = (n - 1) / 2, sp = o.speed * 3.2;
    if (o.pattern === 'spiral') { const a = Math.atan2(y - c, x - c); return 0.5 + 0.5 * Math.sin(a * 1 - t * sp + Math.hypot(x - c, y - c)); }
    if (o.pattern === 'pulse') return 0.5 + 0.5 * Math.sin(Math.hypot(x - c, y - c) * 1.6 - t * sp);
    if (o.pattern === 'rain') { const ph = (t * sp * 0.6 + Math.sin(x * 12.9898) * 43758.5453 % 1) % 1; return Math.max(0, 1 - Math.abs(y / n - ph) * 3.2); }
    return 0.5 + 0.5 * Math.sin((x + y) * 0.9 - t * sp);
  }
  function frame(now) {
    const t = (now - t0) / 1000;
    if (state === 'think') {
      elapsed = t;
      dots.forEach((d) => { const v = reduce ? 0.55 : level(+d.dataset.x, +d.dataset.y, t); d.style.opacity = (0.18 + 0.82 * v * v).toFixed(3); });
      time.textContent = `${t.toFixed(1)}s`;
      if (o.loop && t >= o.duration) finish();
    }
    raf = state === 'think' ? requestAnimationFrame(frame) : 0;
  }
  function start() {
    clearTimeout(loopT);
    state = 'think'; root.dataset.state = 'think';
    label.textContent = o.label; home();
    t0 = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function finish() {
    state = 'done'; root.dataset.state = 'done';
    label.textContent = o.doneLabel; time.textContent = `${elapsed.toFixed(1)}s`;
    check();
    if (o.loop) loopT = setTimeout(() => root.isConnected && start(), 2600);
  }
  build();
  if (o.still) { root.dataset.state = 'think'; label.textContent = o.label; time.textContent = '4.4s'; dots.forEach((d) => { d.style.opacity = (0.18 + 0.82 * level(+d.dataset.x, +d.dataset.y, 1.3) ** 2).toFixed(2); }); }
  else start();
  return {
    set(p) { const re = p.grid !== o.grid; o = { ...o, ...p }; if (re) build(); if (state === 'think') label.textContent = o.label; else { label.textContent = o.doneLabel; check(); } },
    replay() { cancelAnimationFrame(raf); raf = 0; start(); },
    destroy() { cancelAnimationFrame(raf); clearTimeout(loopT); root.remove(); },
  };
}

export const latticeLoader = {
  id: 'lattice-loader', name: 'Lattice Loader', category: 'AI', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Agent status row with a lattice of dots that brighten in a wave beside a stopwatch. When it\'s done, the dots gather into a check.',
  about: 'an agent status row: a tiny square lattice of dots, a shimmering "Thinking" label and a stopwatch counting up in tenths of a second. The dots brighten and dim in a travelling pattern (a diagonal wave, a spiral, a pulse from the centre or falling rain). When the work finishes, the dots glide together into a check mark, the label reads "Done" and the stopwatch freezes.',
  feel: (s) => `A ${s.grid}×${s.grid} lattice playing the ${s.pattern} pattern at speed ${s.speed}. ${s.loop ? `It finishes after ${s.duration}s and starts again 2.6s later (for a demo)` : 'It runs until told to finish'}. The row is role="status".`,
  css: `.ll { display: inline-flex; align-items: center; gap: 9px; font-family: inherit; font-size: 13px; }
.ll-grid { position: relative; flex: none; }
.ll-grid i { position: absolute; left: 0; top: 0; width: 3px; height: 3px; border-radius: 50%; background: currentColor; transition: transform .5s cubic-bezier(.3,1.4,.5,1), opacity .2s; }
.ll-label { font-weight: 500; }
.ll[data-state="think"] .ll-label { background: linear-gradient(90deg, currentColor 35%, color-mix(in srgb, currentColor 35%, transparent) 50%, currentColor 65%) 0 0 / 300% 100%;
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: ll-shine 1.8s linear infinite; }
@keyframes ll-shine { from { background-position: 100% 0; } to { background-position: -50% 0; } }
.ll-time { font-variant-numeric: tabular-nums; opacity: .45; }`,
  mount: mountLatticeLoader,
  defaults: { label: 'Thinking', doneLabel: 'Done', pattern: 'wave', grid: 3, speed: 1, duration: 4.4, loop: true },
  controls: [
    ['pattern', 'Pattern', 'select', [['wave', 'Wave'], ['spiral', 'Spiral'], ['pulse', 'Pulse'], ['rain', 'Rain']]],
    ['grid', 'Grid', 'range', 2, 5, 1], ['speed', 'Speed', 'range', 0.3, 2.5, 0.1, '×'], ['duration', 'Runs For', 'range', 1, 12, 0.2, 's'], ['loop', 'Loop Demo', 'toggle'],
    ['label', 'Label', 'text', 24], ['doneLabel', 'Done Label', 'text', 24],
  ],
  props: { pattern: 'How the light travels through the lattice.', grid: 'Dots per side.', duration: 'How long the demo thinks before it finishes.', loop: 'Start again after finishing, for a demo.' },
};

// ---- Status Mark ----------------------------------------------------------------------------
function mountStatusMark(host, o) {
  const root = document.createElement('ul');
  root.className = 'smk';
  host.append(root);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rows = [], raf = 0, t0 = 0, loopT = 0;
  const C = 2 * Math.PI * 7;
  function build() {
    const tasks = String(o.tasks).split(',').map((s) => s.trim()).filter(Boolean).slice(0, 5);
    root.replaceChildren(...tasks.map((t) => {
      const li = document.createElement('li');
      li.dataset.s = 'idle';
      li.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><circle class="smk-ring" cx="10" cy="10" r="7"/><circle class="smk-arc" cx="10" cy="10" r="7"/><path class="smk-check" d="m6.6 10.3 2.3 2.3 4.6-4.9"/><path class="smk-x" d="m7.5 7.5 5 5m0-5-5 5"/></svg><span></span>`;
      li.querySelector('span').textContent = t;
      return li;
    }));
    rows = [...root.children].map((el, i) => ({ el, arc: el.querySelector('.smk-arc'), i }));
    root.style.setProperty('--smk-c', o.color);
  }
  function show(r, s, p = 0) {
    r.el.dataset.s = s;
    r.el.setAttribute('aria-label', `${r.el.textContent}: ${s === 'run' ? `${Math.round(p * 100)}%` : s}`);
    r.arc.style.strokeDashoffset = String(C * (1 - (s === 'run' ? p : s === 'done' || s === 'fail' ? 1 : 0)));
  }
  // each task waits as a dashed ring, fills as an arc while it runs, then closes into a check
  function frame(now) {
    const t = (now - t0) / 1000, per = o.duration;
    let busy = false;
    rows.forEach((r) => {
      const start = r.i * per * o.overlap, p = (t - start) / per;
      const fail = o.failLast && r.i === rows.length - 1;
      if (p < 0) { show(r, 'idle'); busy = true; }
      else if (p < 1) { show(r, 'run', 1 - (1 - p) ** 1.6); busy = true; }
      else show(r, fail ? 'fail' : 'done');
    });
    if (busy) raf = requestAnimationFrame(frame);
    else { raf = 0; if (o.loop) loopT = setTimeout(() => root.isConnected && start(), 2400); }
  }
  function start() { clearTimeout(loopT); rows.forEach((r) => show(r, 'idle')); t0 = performance.now(); if (!raf) raf = requestAnimationFrame(frame); }
  build();
  if (o.still) rows.forEach((r, i) => show(r, i === 0 ? 'done' : i === 1 ? 'run' : 'idle', 0.6));
  else if (reduce) rows.forEach((r) => show(r, 'done'));
  else start();
  return {
    set(p) { const re = p.tasks !== o.tasks || p.color !== o.color; o = { ...o, ...p }; if (re) { build(); start(); } },
    replay() { cancelAnimationFrame(raf); raf = 0; start(); },
    destroy() { cancelAnimationFrame(raf); clearTimeout(loopT); root.remove(); },
  };
}

export const statusMark = {
  id: 'status-mark', name: 'Status Mark', category: 'AI', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Agent task list whose status glyphs morph from an idle ring to a filling progress arc, then close into a check (or an X).',
  about: 'a short list of agent tasks ("Draft supplier emails", "Check inventory", "Schedule follow-ups"), each with a small round status glyph. Waiting tasks show a slowly turning dashed ring; a running task\'s ring becomes a solid arc that fills clockwise as it progresses; a finished task\'s arc closes, the circle fills and a check draws itself in; a failed task fills red with an X. Done tasks\' labels fade back.',
  feel: (s) => `Each task takes ${s.duration}s and the next starts ${Math.round(s.overlap * 100)}% of the way through the previous. The check colour is ${s.color}. ${s.failLast ? 'The last task fails, to show the error state.' : ''} Each row carries an aria-label with its state and progress.`,
  css: `.smk { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; font-family: inherit; font-size: 14px; }
.smk li { display: flex; align-items: center; gap: 10px; transition: opacity .4s; }
.smk li[data-s="done"] span { opacity: .45; }
.smk svg { width: 20px; height: 20px; flex: none; overflow: visible; fill: none; stroke-linecap: round; stroke-linejoin: round; }
.smk-ring { stroke: currentColor; stroke-width: 1.6; opacity: .35; stroke-dasharray: 2.2 3.3; transform-origin: center; transform-box: fill-box; animation: smk-turn 6s linear infinite; transition: opacity .3s; }
.smk-arc { stroke: currentColor; stroke-width: 2; stroke-dasharray: 44 44; stroke-dashoffset: 44; rotate: -90deg; transform-origin: center; transform-box: fill-box; transition: fill .3s, stroke .3s; }
.smk li:not([data-s="idle"]) .smk-ring { opacity: .12; animation: none; stroke-dasharray: none; }
.smk-check, .smk-x { stroke: #fff; stroke-width: 2; stroke-dasharray: 12; stroke-dashoffset: 12; transition: stroke-dashoffset .35s .15s ease-out; }
.smk li[data-s="done"] .smk-arc { fill: var(--smk-c, #30a46c); stroke: var(--smk-c, #30a46c); }
.smk li[data-s="fail"] .smk-arc { fill: #e5484d; stroke: #e5484d; }
.smk li[data-s="done"] .smk-check, .smk li[data-s="fail"] .smk-x { stroke-dashoffset: 0; }
.smk li[data-s="done"] svg { animation: smk-pop .4s cubic-bezier(.3,1.6,.5,1); }
@keyframes smk-turn { to { rotate: 360deg; } }
@keyframes smk-pop { 50% { scale: 1.18; } }`,
  mount: mountStatusMark,
  defaults: { tasks: 'Draft supplier emails, Check inventory, Schedule follow-ups', duration: 2.2, overlap: 0.6, color: '#30a46c', failLast: false, loop: true },
  controls: [
    ['duration', 'Per Task', 'range', 0.6, 6, 0.1, 's'], ['overlap', 'Next Starts At', 'range', 0.2, 1.2, 0.05, '×'], ['failLast', 'Last One Fails', 'toggle'], ['loop', 'Loop Demo', 'toggle'],
    ['color', 'Done Colour', 'color'], ['tasks', 'Tasks', 'text', 160],
  ],
  props: { tasks: 'Task names, comma separated (up to 5).', overlap: 'When the next task starts, as a share of one task\'s time.', failLast: 'Make the last task fail.' },
};

// ---- Call Chip ------------------------------------------------------------------------------
function mountCallChip(host, o) {
  const root = document.createElement('button');
  root.type = 'button';
  root.className = 'cc2';
  root.innerHTML = `<i class="cc2-fill"></i><span class="cc2-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle class="look" cx="10.5" cy="10.5" r="5.5"/><path class="look" d="m15 15 4.5 4.5"/><path class="ok" d="m5 12.5 4.5 4.5L19 7.5"/><path class="no" d="M7 7l10 10M17 7 7 17"/></svg></span>
    <b class="cc2-tool"></b><span class="cc2-args"></span><span class="cc2-time"></span>`;
  host.append(root);
  const fill = root.querySelector('.cc2-fill'), time = root.querySelector('.cc2-time');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let state = 'idle', raf = 0, t0 = 0, took = 0, loopT = 0, ok = true;
  function text() {
    root.querySelector('.cc2-tool').textContent = o.tool;
    root.querySelector('.cc2-args').textContent = o.args;
    root.style.setProperty('--cc2-w', `${o.argsWidth}px`);
  }
  function frame(now) {
    const t = (now - t0) / 1000, expect = o.duration;
    took = t;
    // the fill eases toward the end but never quite gets there until the call returns
    const p = 1 - Math.exp(-t / expect * 1.6);
    fill.style.transform = `scaleX(${(p * 0.96).toFixed(4)})`;
    time.textContent = `${t.toFixed(1)}s`;
    if (t >= expect) return finish();
    raf = requestAnimationFrame(frame);
  }
  function run() {
    clearTimeout(loopT);
    state = 'run'; root.dataset.state = 'run';
    ok = o.outcome === 'success' || (o.outcome === 'random' && Math.random() > 0.4);
    root.setAttribute('aria-label', `${o.tool} ${o.args}: running`);
    t0 = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function finish() {
    raf = 0;
    state = ok ? 'ok' : 'fail'; root.dataset.state = state;
    fill.style.transform = 'scaleX(1)';
    time.textContent = `${took.toFixed(1)}s`;
    root.setAttribute('aria-label', `${o.tool} ${o.args}: ${ok ? 'done' : 'failed, press to retry'} in ${took.toFixed(1)} seconds`);
    if (!ok && !reduce) root.animate([0, -6, 5, -4, 3, -1, 0].map((d) => ({ translate: `${d}px 0` })), { duration: 420, easing: 'ease-out' });
    if (o.loop) loopT = setTimeout(() => root.isConnected && run(), ok ? 2600 : 3200);
  }
  root.addEventListener('click', () => { if (state !== 'run') run(); });
  text();
  if (o.still) { root.style.pointerEvents = 'none'; root.tabIndex = -1; root.dataset.state = 'run'; fill.style.transform = 'scaleX(.58)'; time.textContent = '1.4s'; }
  else run();
  return {
    set(p) { o = { ...o, ...p }; text(); },
    replay() { run(); },
    destroy() { cancelAnimationFrame(raf); clearTimeout(loopT); root.remove(); },
  };
}

export const callChip = {
  id: 'call-chip', name: 'Call Chip', category: 'AI', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Tool-call chip whose fill wipes across as a live timer ticks, ending green with a check, or shaking red with a retry.',
  about: 'a compact chip for an agent\'s tool call: a search icon, the tool name in bold, its arguments in quiet text that fades out when long, and a live timer. While the call runs, a tinted fill wipes across the chip behind its text, easing toward the end without reaching it until the call returns. On success the fill turns green, the icon becomes a check and the timer freezes; on failure it turns red, the icon an X, the chip shakes, and pressing it retries.',
  feel: (s) => `The demo call takes ${s.duration}s and ${s.outcome === 'success' ? 'succeeds' : s.outcome === 'fail' ? 'fails' : 'succeeds about 60% of the time'}${s.loop ? ', then runs again' : ''}. Arguments are cut off at ${s.argsWidth}px with a fade. Its aria-label reports the state and time.`,
  css: `.cc2 { position: relative; appearance: none; margin: 0; border: 0; display: inline-flex; align-items: center; gap: 7px; padding: 7px 12px 7px 9px; border-radius: 10px; overflow: hidden; font: inherit; font-size: 13px; color: inherit;
  background: color-mix(in srgb, currentColor 7%, transparent); cursor: default; -webkit-tap-highlight-color: transparent; }
.cc2[data-state="fail"] { cursor: pointer; }
.cc2:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.cc2-fill { position: absolute; inset: 0; transform-origin: left; transform: scaleX(0); background: color-mix(in srgb, currentColor 9%, transparent); transition: background-color .3s; }
.cc2[data-state="ok"] .cc2-fill { background: color-mix(in srgb, #30a46c 22%, transparent); }
.cc2[data-state="fail"] .cc2-fill { background: color-mix(in srgb, #e5484d 22%, transparent); }
.cc2 > :not(.cc2-fill) { position: relative; }
.cc2-icon svg { display: block; width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.cc2-icon .ok, .cc2-icon .no { display: none; }
.cc2[data-state="run"] .cc2-icon svg { animation: cc2-look 1.2s ease-in-out infinite; }
.cc2[data-state="ok"] .look, .cc2[data-state="fail"] .look { display: none; }
.cc2[data-state="ok"] .ok { display: block; stroke: #30a46c; } .cc2[data-state="fail"] .no { display: block; stroke: #e5484d; }
.cc2-tool { font-weight: 600; }
.cc2-args { max-width: var(--cc2-w, 120px); overflow: hidden; white-space: nowrap; opacity: .55; -webkit-mask: linear-gradient(90deg, #000 75%, transparent); mask: linear-gradient(90deg, #000 75%, transparent); }
.cc2-time { font-variant-numeric: tabular-nums; opacity: .45; font-size: 12px; }
@keyframes cc2-look { 50% { translate: 2px -1px; rotate: 8deg; } }`,
  mount: mountCallChip,
  defaults: { tool: 'Search', args: '"apple stock price today"', duration: 2.4, outcome: 'random', argsWidth: 130, loop: true },
  controls: [
    ['outcome', 'Outcome', 'select', [['success', 'Success'], ['fail', 'Failure'], ['random', 'Random']]],
    ['duration', 'Call Time', 'range', 0.5, 8, 0.1, 's'], ['argsWidth', 'Args Width', 'range', 60, 240, 2, 'px'], ['loop', 'Loop Demo', 'toggle'],
    ['tool', 'Tool', 'text', 24], ['args', 'Arguments', 'text', 80],
  ],
  props: { tool: 'The tool\'s name.', args: 'What it was called with.', outcome: 'How the demo call ends.', argsWidth: 'Where long arguments fade out.' },
};

// ---- Thought Line ---------------------------------------------------------------------------
function mountThoughtLine(host, o) {
  const root = document.createElement('div');
  root.className = 'tl';
  root.innerHTML = `<button type="button" class="tl-head" aria-expanded="true"><svg class="tl-spark" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c.6 4.7 2.3 6.4 7 7-4.7.6-6.4 2.3-7 7-.6-4.7-2.3-6.4-7-7 4.7-.6 6.4-2.3 7-7z"/></svg>
    <span class="tl-title"></span><svg class="tl-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg></button><div class="tl-body"><ol class="tl-steps"></ol></div>`;
  host.append(root);
  const head = root.querySelector('.tl-head'), title = root.querySelector('.tl-title'), body = root.querySelector('.tl-body'), list = root.querySelector('.tl-steps');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let steps = [], raf = 0, t0 = 0, open = true, done = false, took = 0, loopT = 0;
  function build() {
    const names = String(o.steps).split(',').map((s) => s.trim()).filter(Boolean).slice(0, 6);
    list.replaceChildren(...names.map((n) => {
      const li = document.createElement('li');
      li.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg><span></span>';
      li.querySelector('span').textContent = n;
      return li;
    }));
    steps = [...list.children];
  }
  function setOpen(v, animate = true) {
    open = v;
    head.setAttribute('aria-expanded', String(v));
    root.classList.toggle('open', v);
    const h = v ? list.scrollHeight : 0;
    body.style.transition = animate && !reduce ? '' : 'none';
    body.style.height = `${h}px`;
  }
  function frame(now) {
    const t = (now - t0) / 1000, per = o.stepTime, n = steps.length;
    took = t;
    title.textContent = `${o.label}… ${t.toFixed(1)}s`;
    steps.forEach((s, i) => { s.dataset.s = t > (i + 1) * per ? 'done' : t > i * per ? 'now' : 'wait'; });
    setOpen(true);
    if (t >= n * per + 0.3) return finish();
    raf = requestAnimationFrame(frame);
  }
  // when it's done the steps fold away into a single line you can open again
  function finish() {
    raf = 0; done = true;
    root.dataset.state = 'done';
    title.textContent = `${o.doneLabel} ${took.toFixed(1)}s`;
    setTimeout(() => { if (done && o.fold) setOpen(false); }, 500);
    if (o.loop) loopT = setTimeout(() => root.isConnected && start(), 4200);
  }
  function start() {
    clearTimeout(loopT);
    done = false; root.dataset.state = 'think';
    steps.forEach((s) => { s.dataset.s = 'wait'; });
    t0 = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  head.addEventListener('click', () => { if (done) setOpen(!open); });
  build();
  if (o.still) { root.style.pointerEvents = 'none'; head.tabIndex = -1; root.dataset.state = 'think'; title.textContent = `${o.label}… 2.4s`; steps.forEach((s, i) => { s.dataset.s = i < 2 ? 'done' : i === 2 ? 'now' : 'wait'; }); setOpen(true, false); }
  else start();
  return {
    set(p) { const re = p.steps !== o.steps; o = { ...o, ...p }; if (re) { build(); start(); } },
    replay() { start(); },
    destroy() { cancelAnimationFrame(raf); clearTimeout(loopT); root.remove(); },
  };
}

export const thoughtLine = {
  id: 'thought-line', name: 'Thought Line', category: 'AI', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Reasoning trace header with a live clock: steps tick off one by one, then fold up into a single "Thought for 4.1s" line you can reopen.',
  about: 'a reasoning trace for an AI answer. A header with a softly spinning sparkle reads "Thinking… 2.4s" with a live clock, and below it the steps appear in turn ("Reading the question", "Searching your notes", …): the current one shimmers, finished ones get a small check and dim. When it\'s done the header reads "Thought for 4.1s", the sparkle stops, and the steps fold up smoothly into that one line; clicking the header unfolds them again.',
  feel: (s) => `Each step takes ${s.stepTime}s. ${s.fold ? 'The steps fold away half a second after it finishes.' : 'The steps stay open when it finishes.'} The header is a button with aria-expanded.`,
  css: `.tl { width: 300px; font-family: inherit; font-size: 13px; }
.tl-head { appearance: none; margin: 0; border: 0; display: inline-flex; align-items: center; gap: 7px; padding: 4px 6px 4px 2px; border-radius: 8px; font: inherit; font-weight: 500; color: inherit; background: none; cursor: default; }
.tl[data-state="done"] .tl-head { cursor: pointer; } .tl[data-state="done"] .tl-head:hover { background: color-mix(in srgb, currentColor 7%, transparent); }
.tl-head:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.tl-spark { width: 15px; height: 15px; fill: currentColor; opacity: .7; }
.tl[data-state="think"] .tl-spark { animation: tl-spin 2.4s cubic-bezier(.6,0,.4,1) infinite; }
.tl[data-state="think"] .tl-title { background: linear-gradient(90deg, currentColor 35%, color-mix(in srgb, currentColor 35%, transparent) 50%, currentColor 65%) 0 0 / 300% 100%;
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: tl-shine 1.8s linear infinite; }
.tl-title { font-variant-numeric: tabular-nums; }
.tl-chev { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; opacity: .5; transition: rotate .3s; }
.tl.open .tl-chev { rotate: 180deg; }
.tl-body { overflow: hidden; height: 0; transition: height .45s cubic-bezier(.3,1,.4,1); }
.tl-steps { list-style: none; margin: 0; padding: 6px 0 2px 9px; border-left: 1px solid color-mix(in srgb, currentColor 14%, transparent); margin-left: 9px; display: grid; gap: 6px; }
.tl-steps li { display: flex; align-items: center; gap: 7px; transition: opacity .3s, filter .3s, translate .3s; }
.tl-steps li[data-s="wait"] { opacity: 0; translate: 0 4px; filter: blur(2px); }
.tl-steps li[data-s="done"] { opacity: .5; }
.tl-steps svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 14; stroke-dashoffset: 14; transition: stroke-dashoffset .3s; }
.tl-steps li[data-s="done"] svg { stroke-dashoffset: 0; }
.tl-steps li[data-s="now"] span { background: linear-gradient(90deg, currentColor 35%, color-mix(in srgb, currentColor 30%, transparent) 50%, currentColor 65%) 0 0 / 300% 100%;
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; animation: tl-shine 1.8s linear infinite; }
@keyframes tl-spin { to { rotate: 180deg; } }
@keyframes tl-shine { from { background-position: 100% 0; } to { background-position: -50% 0; } }`,
  mount: mountThoughtLine,
  defaults: { label: 'Thinking', doneLabel: 'Thought for', steps: 'Reading the question, Searching your notes, Comparing two approaches, Writing the answer', stepTime: 1, fold: true, loop: true },
  controls: [['stepTime', 'Per Step', 'range', 0.3, 3, 0.1, 's'], ['fold', 'Fold When Done', 'toggle'], ['loop', 'Loop Demo', 'toggle'], ['label', 'Label', 'text', 24], ['doneLabel', 'Done Label', 'text', 24], ['steps', 'Steps', 'text', 200]],
  props: { steps: 'The steps, comma separated (up to 6).', stepTime: 'How long each step takes in the demo.', fold: 'Fold the steps away when it finishes.' },
};

// ---- Voice Pill -----------------------------------------------------------------------------
function mountVoicePill(host, o) {
  const root = document.createElement('div');
  root.className = 'vp';
  root.innerHTML = `<button type="button" class="vp-mic" aria-label="Start recording"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button>
    <span class="vp-bars" aria-hidden="true"></span><span class="vp-time">0:00</span><button type="button" class="vp-stop" aria-label="Stop recording"><i></i></button>`;
  host.append(root);
  const mic = root.querySelector('.vp-mic'), bars = root.querySelector('.vp-bars'), time = root.querySelector('.vp-time'), stop = root.querySelector('.vp-stop');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rec = false, raf = 0, t0 = 0, hist = [], els = [], stream = null, analyser = null, buf = null, ctx = null, lastPush = 0;
  function build() {
    const n = Math.round(o.bars);
    els = Array.from({ length: n }, () => document.createElement('i'));
    bars.replaceChildren(...els);
    hist = new Array(n).fill(0.08);
    root.style.setProperty('--vp-c', o.color);
    root.style.setProperty('--n', String(n));
  }
  // a stand-in for a voice: syllables come and go, with pauses between words
  function fakeLevel(t) {
    const word = Math.sin(t * 2.1) * 0.5 + Math.sin(t * 0.7 + 1) * 0.5, syl = Math.abs(Math.sin(t * 11 + Math.sin(t * 3)));
    return Math.max(0.06, Math.min(1, (word > -0.2 ? 0.25 + syl * 0.75 : 0.08) * (0.7 + Math.random() * 0.3)));
  }
  function micLevel() {
    analyser.getByteTimeDomainData(buf);
    let s = 0;
    for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; }
    return Math.min(1, Math.sqrt(s / buf.length) * 4.5);
  }
  function frame(now) {
    const t = (now - t0) / 1000;
    if (now - lastPush > 1000 / o.rate) {
      lastPush = now;
      hist.push(analyser ? micLevel() : fakeLevel(t));
      hist.shift();
    }
    // the newest sample enters on the right and the history scrolls left
    els.forEach((el, i) => { el.style.transform = `scaleY(${(0.12 + hist[i] * 0.88 * o.gain).toFixed(3)})`; });
    const s = Math.floor(t);
    time.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    raf = rec ? requestAnimationFrame(frame) : 0;
  }
  async function start() {
    if (rec) return;
    rec = true; root.classList.add('rec');
    mic.setAttribute('aria-pressed', 'true');
    t0 = performance.now(); lastPush = 0;
    if (o.useMic && navigator.mediaDevices?.getUserMedia) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        ctx = new AudioContext();
        analyser = ctx.createAnalyser(); analyser.fftSize = 512;
        buf = new Uint8Array(analyser.fftSize);
        ctx.createMediaStreamSource(stream).connect(analyser);
      } catch { analyser = null; }
    }
    if (!rec) return end();
    if (!reduce) raf = requestAnimationFrame(frame);
    stop.focus({ preventScroll: true });
  }
  function end() {
    rec = false; root.classList.remove('rec');
    mic.setAttribute('aria-pressed', 'false');
    stream?.getTracks().forEach((tr) => tr.stop()); stream = null;
    ctx?.close(); ctx = null; analyser = null;
    hist.fill(0.08);
    els.forEach((el) => { el.style.transform = ''; });
  }
  mic.addEventListener('click', start);
  stop.addEventListener('click', () => { end(); mic.focus({ preventScroll: true }); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && rec) { end(); mic.focus({ preventScroll: true }); } });
  build();
  if (o.still) { root.style.pointerEvents = 'none'; root.classList.add('rec'); time.textContent = '0:03'; els.forEach((el, i) => { el.style.transform = `scaleY(${(0.15 + Math.abs(Math.sin(i * 0.7) * Math.sin(i * 0.23)) * 0.85).toFixed(2)})`; }); }
  return {
    set(p) { const re = p.bars !== o.bars; o = { ...o, ...p }; if (re) build(); root.style.setProperty('--vp-c', o.color); },
    replay() { if (rec) end(); start(); setTimeout(() => { if (root.isConnected && rec) end(); }, 4200); },
    destroy() { cancelAnimationFrame(raf); end(); root.remove(); },
  };
}

export const voicePill = {
  id: 'voice-pill', name: 'Voice Pill', category: 'AI', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Mic button that swells into a capsule of live equalizer bars, a scrolling level history and a timer while recording. Can listen to your real mic.',
  about: 'a round mic button that, when pressed, swells sideways into a capsule: a row of thin rounded bars showing the voice level as a history that scrolls left (newest on the right), a running timer, and a round stop button with a square. Stopping (or Escape) shrinks it back into the mic. It can use the real microphone; otherwise it plays a convincing stand-in voice with words and pauses.',
  feel: (s) => `${s.bars} bars sampled ${s.rate} times a second, gain ${s.gain}, tinted ${s.color}. ${s.useMic ? 'It asks for the microphone and shows the real level.' : 'It shows a simulated voice.'} The capsule grows with a springy width transition.`,
  css: `.vp { display: inline-flex; align-items: center; gap: 10px; height: 44px; padding: 0; border-radius: 999px; font-family: inherit; font-size: 13px; background: color-mix(in srgb, currentColor 0%, transparent);
  transition: background-color .3s, padding .45s cubic-bezier(.3,1.3,.5,1); }
.vp.rec { padding: 0 6px 0 4px; background: color-mix(in srgb, currentColor 8%, transparent); }
.vp button { appearance: none; margin: 0; border: 0; padding: 0; display: grid; place-items: center; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.vp button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.vp-mic { width: 44px; height: 44px; border-radius: 50%; background: color-mix(in srgb, currentColor 8%, transparent); transition: width .45s cubic-bezier(.3,1.3,.5,1), height .45s, background-color .3s; }
.vp-mic:hover { background: color-mix(in srgb, currentColor 13%, transparent); }
.vp.rec .vp-mic { width: 36px; height: 36px; background: none; color: var(--vp-c, #e5484d); pointer-events: none; }
.vp-mic svg { width: 19px; height: 19px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
.vp.rec .vp-mic svg rect { fill: currentColor; animation: vp-blink 1.2s ease-in-out infinite; }
.vp-bars { display: flex; align-items: center; gap: 2px; height: 26px; width: 0; overflow: hidden; transition: width .45s cubic-bezier(.3,1.3,.5,1); }
.vp.rec .vp-bars { width: calc(var(--n, 24) * 4px); }
.vp-bars i { flex: none; width: 2px; height: 100%; border-radius: 2px; background: currentColor; transform: scaleY(.12); transition: transform .08s linear; }
.vp-time, .vp-stop { width: 0; opacity: 0; overflow: hidden; transition: width .4s, opacity .25s; }
.vp-time { font-variant-numeric: tabular-nums; opacity: 0; }
.vp.rec .vp-time { width: 2.8em; opacity: .6; }
.vp-stop { height: 32px; border-radius: 50%; background: currentColor !important; }
.vp.rec .vp-stop { width: 32px; opacity: 1; }
.vp-stop i { width: 10px; height: 10px; border-radius: 2px; background: var(--kit-bg, #fff); }
@keyframes vp-blink { 50% { opacity: .35; } }`,
  mount: mountVoicePill,
  defaults: { bars: 24, rate: 14, gain: 1, color: '#e5484d', useMic: false },
  controls: [['bars', 'Bars', 'range', 8, 40, 1], ['rate', 'Scroll Rate', 'range', 4, 30, 1, '/s'], ['gain', 'Gain', 'range', 0.3, 1.5, 0.05, '×'], ['useMic', 'Real Microphone', 'toggle'], ['color', 'Record Colour', 'color']],
  props: { bars: 'How many level bars show.', rate: 'Samples per second; how fast the history scrolls.', useMic: 'Listen to the real microphone instead of a simulated voice.' },
};
// ---- Prompt Bar -----------------------------------------------------------------------------
function mountPromptBar(host, o) {
  const root = document.createElement('div');
  root.className = 'pb';
  root.innerHTML = `<div class="pb-chips"></div><textarea rows="1" aria-label="Message"></textarea>
    <div class="pb-pop" role="listbox" hidden></div>
    <div class="pb-row"><button type="button" class="pb-add" aria-label="Attach a file"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>
      <button type="button" class="pb-model" aria-haspopup="listbox"><span></span><svg viewBox="0 0 16 16"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg></button>
      <button type="button" class="pb-effort"><svg viewBox="0 0 24 24"><path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/></svg><span></span></button>
      <span class="pb-gap"></span>
      <button type="button" class="pb-dict" aria-label="Dictate"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button>
      <button type="button" class="pb-send" aria-label="Send" disabled><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button></div>`;
  host.append(root);
  const $ = (s) => root.querySelector(s);
  const ta = $('textarea'), pop = $('.pb-pop'), chips = $('.pb-chips'), send = $('.pb-send'), model = $('.pb-model span'), effort = $('.pb-effort span');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SOURCES = ['Docs', 'Notion', 'Gmail', 'Calendar', 'Web', 'GitHub'];
  const COMMANDS = [['summarize', 'Summarize a page or thread'], ['translate', 'Translate into another language'], ['explain', 'Explain like I\'m new'], ['image', 'Make an image']];
  const EFFORTS = ['Low', 'Medium', 'High'];
  let mode = null, items = [], at = 0, m = 0, e = 2, dictT = 0;
  const list = (s) => String(s).split(',').map((x) => x.trim()).filter(Boolean);
  function text() { ta.placeholder = o.placeholder; model.textContent = list(o.models)[m] || 'Model'; effort.textContent = EFFORTS[e]; root.style.setProperty('--pb-r', `${o.radius}px`); }
  function grow() { ta.style.height = 'auto'; ta.style.height = `${Math.min(120, ta.scrollHeight)}px`; send.disabled = !ta.value.trim() && !chips.children.length; }
  function chip(label, kind) {
    const c = document.createElement('span');
    c.className = `pb-chip ${kind}`;
    c.innerHTML = '<b></b><button type="button" aria-label="Remove">×</button>';
    c.querySelector('b').textContent = label;
    c.querySelector('button').addEventListener('click', () => { c.remove(); grow(); ta.focus(); });
    chips.append(c);
    if (!reduce) c.animate([{ scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.3,1.5,.5,1)' });
    grow();
  }
  // "@" offers sources and "/" offers commands, filtered by what follows
  function open(kind, q) {
    mode = kind;
    const all = kind === '@' ? SOURCES.map((s) => [s, 'Source']) : kind === '/' ? COMMANDS.map(([c, d]) => [`/${c}`, d]) : list(o.models).map((x) => [x, '']);
    items = all.filter(([n]) => n.toLowerCase().replace('/', '').startsWith(q.toLowerCase()));
    if (!items.length) return close();
    at = Math.min(at, items.length - 1);
    pop.replaceChildren(...items.map(([n, d], i) => {
      const r = document.createElement('div');
      r.className = 'pb-opt'; r.setAttribute('role', 'option'); r.setAttribute('aria-selected', String(i === at));
      r.innerHTML = '<b></b><small></small>';
      r.querySelector('b').textContent = n; r.querySelector('small').textContent = d;
      r.addEventListener('pointerdown', (ev) => { ev.preventDefault(); pick(i); });
      return r;
    }));
    pop.classList.toggle('model', kind === 'model');
    pop.hidden = false;
  }
  function close() { mode = null; pop.hidden = true; }
  function pick(i) {
    const [n] = items[i] || [];
    if (!n) return;
    if (mode === 'model') { m = list(o.models).indexOf(n); text(); close(); return; }
    // the typed trigger becomes a chip
    ta.value = ta.value.replace(/[@/][\w-]*$/, '');
    chip(mode === '@' ? `@${n}` : n, mode === '@' ? 'src' : 'cmd');
    close(); ta.focus();
  }
  function input() {
    grow();
    const word = ta.value.slice(0, ta.selectionStart).match(/(^|\s)([@/])([\w-]*)$/);
    // commands only make sense at the start of the message
    const atStart = word && !ta.value.slice(0, word.index).trim();
    if (word && (word[2] === '@' || atStart)) { at = 0; open(word[2], word[3]); } else close();
  }
  function key(ev) {
    if (!pop.hidden && ['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(ev.key)) {
      ev.preventDefault();
      if (ev.key === 'Escape') return close();
      if (ev.key === 'Enter' || ev.key === 'Tab') return pick(at);
      at = (at + (ev.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      [...pop.children].forEach((r, i) => r.setAttribute('aria-selected', String(i === at)));
      return;
    }
    if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); submit(); }
  }
  function submit() {
    if (send.disabled) return;
    // the message lifts away and the bar clears
    const ghost = document.createElement('div');
    ghost.className = 'pb-sent';
    ghost.textContent = [...chips.children].map((c) => c.querySelector('b').textContent).concat(ta.value.trim()).join(' ');
    root.append(ghost);
    if (!reduce) ghost.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -40px' }], { duration: 650, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => ghost.remove();
    else ghost.remove();
    ta.value = ''; chips.replaceChildren(); grow();
  }
  function dictate() {
    if (root.classList.contains('dict')) { clearInterval(dictT); root.classList.remove('dict'); return; }
    root.classList.add('dict');
    const words = o.dictation.split(' ');
    let i = 0;
    dictT = setInterval(() => {
      if (!root.isConnected || i >= words.length) { clearInterval(dictT); root.classList.remove('dict'); return; }
      ta.value += (ta.value && !ta.value.endsWith(' ') ? ' ' : '') + words[i++]; grow();
    }, 180);
  }
  ta.addEventListener('input', input); ta.addEventListener('keydown', key); ta.addEventListener('blur', () => setTimeout(close, 120));
  $('.pb-model').addEventListener('click', () => { if (mode === 'model') close(); else { at = m; open('model', ''); } });
  $('.pb-effort').addEventListener('click', () => { e = (e + 1) % 3; text(); });
  $('.pb-add').addEventListener('click', () => chip(['brief.pdf', 'moodboard.png', 'notes.md'][chips.querySelectorAll('.file').length % 3], 'file'));
  $('.pb-dict').addEventListener('click', dictate);
  send.addEventListener('click', submit);
  text(); grow();
  if (o.still) { root.style.pointerEvents = 'none'; ta.tabIndex = -1; chip('@Docs', 'src'); ta.value = 'What changed in the Q3 plan?'; grow(); }
  return {
    set(p) { o = { ...o, ...p }; m = Math.min(m, list(o.models).length - 1); text(); },
    replay() {
      ta.value = ''; chips.replaceChildren(); ta.focus({ preventScroll: true });
      const script = ['@', 'D', 'o'];
      script.forEach((c, i) => setTimeout(() => { ta.value += c; ta.selectionStart = ta.value.length; input(); }, 300 + i * 220));
      setTimeout(() => { pick(0); dictate(); }, 300 + script.length * 220 + 500);
    },
    destroy() { clearInterval(dictT); root.remove(); },
  };
}

export const promptBar = {
  id: 'prompt-bar', name: 'Prompt Bar', category: 'AI', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Chat composer with @ sources and / commands that turn into chips, a model picker, an effort switch, dictation and attachments.',
  about: 'a chat composer card: a growing text area ("Ask anything") and a row of tools: + to attach a file (it appears as a removable chip), a model picker ("Nova 3" with a chevron) that opens a small list, an effort switch (a bolt and "High") that cycles Low, Medium, High, a dictation mic, and a round send button that only wakes up when there\'s something to send. Typing @ opens a filtered list of sources and / at the start opens commands; picking one turns the typed text into a chip. Sending lifts the message away and clears the bar.',
  feel: (s) => `Models: ${s.models}. Corner radius ${s.radius}px. Arrow keys, Enter, Tab and Escape drive the popovers; Enter sends, Shift+Enter adds a line. Dictation types out "${s.dictation}" word by word as a demo.`,
  css: `.pb { position: relative; width: 420px; max-width: 100%; display: grid; gap: 6px; padding: 12px 12px 10px; border-radius: var(--pb-r, 18px); font-family: inherit; font-size: 14px;
  background: color-mix(in srgb, currentColor 6%, var(--kit-bg, #fff)); box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 10%, transparent); }
.pb textarea { width: 100%; box-sizing: border-box; min-height: 24px; margin: 0; padding: 2px 2px; border: 0; outline: none; resize: none; font: inherit; line-height: 1.45; color: inherit; background: none; }
.pb textarea::placeholder { color: inherit; opacity: .4; }
.pb-chips { display: flex; flex-wrap: wrap; gap: 5px; } .pb-chips:empty { display: none; }
.pb-chip { display: inline-flex; align-items: center; gap: 4px; padding: 3px 4px 3px 9px; border-radius: 999px; font-size: 12px; background: color-mix(in srgb, currentColor 9%, transparent); }
.pb-chip.src { color: #0090ff; background: color-mix(in srgb, #0090ff 13%, transparent); } .pb-chip.cmd { color: #8e4ec6; background: color-mix(in srgb, #8e4ec6 13%, transparent); }
.pb-chip b { font-weight: 600; }
.pb-chip button { appearance: none; border: 0; margin: 0; padding: 0; width: 16px; height: 16px; border-radius: 50%; font: inherit; line-height: 1; color: inherit; background: none; cursor: pointer; opacity: .6; }
.pb-chip button:hover { opacity: 1; background: color-mix(in srgb, currentColor 14%, transparent); }
.pb-row { display: flex; align-items: center; gap: 2px; }
.pb-gap { flex: 1; }
.pb-row button { appearance: none; margin: 0; border: 0; display: inline-flex; align-items: center; gap: 4px; height: 30px; padding: 0 8px; border-radius: 999px; font: inherit; font-size: 12.5px; font-weight: 500; color: inherit; background: none; cursor: pointer; opacity: .75; }
.pb-row button:hover { opacity: 1; background: color-mix(in srgb, currentColor 8%, transparent); }
.pb-row button:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
.pb-row svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.pb-model svg { width: 13px; height: 13px; }
.pb-add, .pb-dict { width: 30px; padding: 0 !important; justify-content: center; }
.pb.dict .pb-dict { opacity: 1; color: #e5484d; background: color-mix(in srgb, #e5484d 12%, transparent); animation: pb-pulse 1s ease-in-out infinite; }
.pb-send { width: 30px; padding: 0 !important; justify-content: center; opacity: 1 !important; background: currentColor !important; transition: opacity .2s, scale .2s; }
.pb-send svg { stroke: var(--kit-bg, #fff); }
.pb-send:disabled { opacity: .25 !important; cursor: default; scale: .92; }
.pb-pop { position: absolute; left: 12px; bottom: calc(100% + 6px); min-width: 230px; padding: 4px; border-radius: 12px; z-index: 5; background: var(--kit-bg, #fff);
  box-shadow: 0 0 0 1px color-mix(in srgb, currentColor 10%, transparent), 0 12px 30px rgb(0 0 0 / .14); animation: pb-in .2s cubic-bezier(.3,1.4,.5,1); transform-origin: bottom left; }
.pb-pop.model { left: 44px; }
.pb-opt { display: flex; align-items: baseline; justify-content: space-between; gap: 14px; padding: 7px 10px; border-radius: 8px; cursor: pointer; font-size: 13px; }
.pb-opt b { font-weight: 500; } .pb-opt small { font-size: 11.5px; opacity: .5; }
.pb-opt[aria-selected="true"] { background: color-mix(in srgb, currentColor 8%, transparent); }
.pb-sent { position: absolute; left: 14px; right: 14px; top: 12px; font-size: 14px; pointer-events: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
@keyframes pb-in { from { scale: .85; opacity: 0; } }
@keyframes pb-pulse { 50% { background: color-mix(in srgb, #e5484d 22%, transparent); } }`,
  mount: mountPromptBar,
  defaults: { placeholder: 'Ask anything', models: 'Nova 3, Nova 3 Mini, Atlas 2', dictation: 'Summarize the launch notes for the team', radius: 18 },
  controls: [['radius', 'Radius', 'range', 6, 28, 1, 'px'], ['placeholder', 'Placeholder', 'text', 40], ['models', 'Models', 'text', 80], ['dictation', 'Dictation Demo', 'text', 120]],
  props: { models: 'Models in the picker, comma separated.', dictation: 'What the demo dictation types.', placeholder: 'Placeholder text.' },
};

export const AGENT = [latticeLoader, statusMark, callChip, thoughtLine, voicePill, promptBar];
