// Media and paper: images that refine, flip, tear, crumple and shred, a living ASCII gradient and a folder of notes.
// Every mount function is self-contained (it's copied out as-is) and returns { set, replay, destroy }.

const PAINTING = 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Thomas_Cole%2C_A_View_of_the_Mountain_Pass_Called_the_Notch_of_the_White_Mountains_%28Crawford_Notch%29%2C_1839%2C_NGA_50727.jpg/1920px-Thomas_Cole%2C_A_View_of_the_Mountain_Pass_Called_the_Notch_of_the_White_Mountains_%28Crawford_Notch%29%2C_1839%2C_NGA_50727.jpg';

// ---- Refine Frame ---------------------------------------------------------------------------
function mountRefineFrame(host, o) {
  const root = document.createElement('figure');
  root.className = 'rf';
  root.innerHTML = '<canvas></canvas><figcaption class="rf-badge"><i></i><span></span></figcaption>';
  host.append(root);
  const cvs = root.querySelector('canvas'), ctx = cvs.getContext('2d'), badge = root.querySelector('.rf-badge span');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const img = new Image();
  let W = 0, H = 0, levels = [], P = 0, raf = 0, last = 0, ready = false, loopT = 0;
  const STAGES = ['Sketching', 'Composing', 'Refining', 'Detailing', 'Done'];
  function size() {
    W = o.width; H = Math.round(o.width / (+o.ratio || 4 / 3));
    const dpr = Math.min(2, devicePixelRatio || 1);
    cvs.width = W * dpr; cvs.height = H * dpr; cvs.style.width = `${W}px`; cvs.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    root.style.borderRadius = `${o.radius}px`;
    if (ready) prepare();
    draw();
  }
  // each stage is the picture at a coarser resolution, the first one coarsest
  function prepare() {
    levels = [6, 14, 34, 90].map((cols) => {
      const c = document.createElement('canvas'), rows = Math.max(1, Math.round(cols * H / W));
      c.width = cols; c.height = rows;
      const g = c.getContext('2d');
      const s = Math.max(cols / img.width, rows / img.height), w = img.width * s, h = img.height * s;
      g.drawImage(img, (cols - w) / 2, (rows - h) / 2, w, h);
      return c;
    });
    const full = document.createElement('canvas');
    full.width = W * 2; full.height = H * 2;
    const g = full.getContext('2d'), s = Math.max(full.width / img.width, full.height / img.height);
    g.drawImage(img, (full.width - img.width * s) / 2, (full.height - img.height * s) / 2, img.width * s, img.height * s);
    levels.push(full);
  }
  function paint(i) {
    const c = levels[i];
    ctx.imageSmoothingEnabled = i >= 2;
    ctx.filter = i === 2 ? 'blur(3px)' : i === 3 ? 'blur(.8px)' : 'none';
    ctx.drawImage(c, 0, 0, W, H);
    ctx.filter = 'none';
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    if (!ready || !levels.length) { ctx.fillStyle = 'rgba(127,127,127,.15)'; ctx.fillRect(0, 0, W, H); return; }
    const n = levels.length - 1, s = Math.max(0, Math.min(n, Math.floor(P) || 0)), f = Math.max(0, P - s);
    paint(s);
    // the next stage sweeps down over this one, with a bright line at its edge
    if (s < n && f > 0) {
      const y = H * f;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, y); ctx.clip(); paint(s + 1); ctx.restore();
      if (o.sweep) {
        const g = ctx.createLinearGradient(0, y - 26, 0, y + 2);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.55)');
        ctx.fillStyle = g; ctx.fillRect(0, y - 26, W, 28);
      }
    }
    // a grain that fades as the picture resolves
    const grain = (1 - P / n) * o.noise;
    if (grain > 0.01) {
      const cell = 4;
      for (let y = 0; y < H; y += cell) for (let x = 0; x < W; x += cell) {
        const v = Math.random();
        ctx.fillStyle = v > 0.5 ? `rgba(255,255,255,${(grain * (v - 0.5) * 0.7).toFixed(3)})` : `rgba(0,0,0,${(grain * (0.5 - v) * 0.7).toFixed(3)})`;
        ctx.fillRect(x, y, cell, cell);
      }
    }
    badge.textContent = STAGES[Math.min(STAGES.length - 1, Math.floor(P / n * (STAGES.length - 1) + 0.0001))];
    root.classList.toggle('done', P >= n);
  }
  function frame(now) {
    const dt = Math.min(1 / 20, (now - last) / 1000 || 1 / 60);
    last = now;
    P = Math.min(levels.length - 1, P + dt / o.stageTime);
    draw();
    if (P < levels.length - 1) raf = requestAnimationFrame(frame);
    else { raf = 0; if (o.loop) loopT = setTimeout(() => root.isConnected && start(), 2800); }
  }
  function start() { clearTimeout(loopT); P = 0; if (reduce) { P = levels.length - 1; draw(); return; } cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); }
  img.onload = () => { if (!img.naturalWidth) return; ready = true; prepare(); if (o.still) { P = 2.45; draw(); } else start(); };
  img.src = o.image;
  size();
  return {
    set(p) { const newImg = p.image !== o.image; o = { ...o, ...p }; if (newImg) { ready = false; img.src = o.image; } size(); },
    replay() { if (ready) start(); },
    destroy() { cancelAnimationFrame(raf); clearTimeout(loopT); root.remove(); },
  };
}

export const refineFrame = {
  id: 'refine-frame', name: 'Refine Frame', category: 'Media', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Media frame that steps an image through generation stages, each sweeping down over the last, without any layout shift.',
  about: 'a fixed-size rounded media frame for AI image generation. The picture arrives in stages, from a few big blocks of colour, to a coarse mosaic, to a soft blur, to nearly sharp, to the final image. Each stage sweeps down over the previous one behind a soft bright line, and a film grain fades out as it resolves. A small pill in the corner names the stage ("Sketching", "Refining", "Done") with a spinner. The frame never changes size.',
  feel: (s) => `${s.width}px wide at ${s.ratio === '1' ? '1:1' : s.ratio === '0.75' ? '3:4' : s.ratio === '1.7778' ? '16:9' : '4:3'}, radius ${s.radius}px; each stage takes ${s.stageTime}s. Grain ${s.noise}; sweep line ${s.sweep ? 'on' : 'off'}.`,
  css: `.rf { position: relative; margin: 0; overflow: hidden; line-height: 0; font-family: inherit; background: color-mix(in srgb, currentColor 8%, transparent); }
.rf canvas { display: block; }
.rf-badge { position: absolute; left: 10px; bottom: 10px; display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px 5px 8px; border-radius: 999px; line-height: 1;
  font-size: 12px; font-weight: 500; color: #fff; background: rgb(0 0 0 / .45); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); transition: opacity .4s .6s, translate .4s .6s; }
.rf-badge i { width: 10px; height: 10px; border-radius: 50%; border: 1.6px solid rgb(255 255 255 / .35); border-top-color: #fff; animation: rf-spin .8s linear infinite; }
.rf.done .rf-badge { opacity: 0; translate: 0 4px; } .rf.done .rf-badge i { animation: none; }
@keyframes rf-spin { to { rotate: 360deg; } }`,
  mount: mountRefineFrame,
  defaults: { image: 'https://picsum.photos/id/1018/900/675', width: 320, ratio: '1.3333', radius: 16, stageTime: 0.9, noise: 0.6, sweep: true, loop: true },
  controls: [
    ['ratio', 'Ratio', 'select', [['1.3333', '4:3'], ['1', '1:1'], ['0.75', '3:4'], ['1.7778', '16:9']]],
    ['width', 'Width', 'range', 200, 420, 2, 'px'], ['radius', 'Radius', 'range', 0, 32, 1, 'px'], ['stageTime', 'Per Stage', 'range', 0.3, 3, 0.1, 's'],
    ['noise', 'Grain', 'range', 0, 1, 0.05], ['sweep', 'Sweep Line', 'toggle'], ['loop', 'Loop Demo', 'toggle'], ['image', 'Image URL', 'text', 300],
  ],
  props: { image: 'The finished image.', stageTime: 'How long each stage takes.', noise: 'Grain over the early stages.', ratio: 'The frame\'s fixed aspect ratio.' },
};

// ---- Flip Card ------------------------------------------------------------------------------
function mountFlipCard(host, o) {
  const root = document.createElement('div');
  root.className = 'fc';
  root.tabIndex = 0;
  root.setAttribute('role', 'button');
  root.innerHTML = '<div class="fc-card"><div class="fc-face fc-front"><i class="fc-glare"></i></div><div class="fc-face fc-back"><small></small><b></b><p></p><i class="fc-glare"></i></div></div>';
  host.append(root);
  const card = root.firstElementChild, front = root.querySelector('.fc-front'), back = root.querySelector('.fc-back');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let a = 0, va = 0, target = 0, tilt = 0, raf = 0, last = 0, drag = false, sx = 0, base = 0, lastX = 0, lastT = 0, moved = false;
  function style() {
    root.style.setProperty('--fc-w', `${o.width}px`);
    root.style.setProperty('--fc-r', `${o.radius}px`);
    front.style.backgroundImage = `url("${o.image}")`;
    back.querySelector('small').textContent = o.kicker; back.querySelector('b').textContent = o.title; back.querySelector('p').textContent = o.body;
    root.setAttribute('aria-label', `${o.title}. Press to flip.`);
  }
  function paint() {
    card.style.transform = `rotateX(${tilt.toFixed(2)}deg) rotateY(${a.toFixed(2)}deg)`;
    // the glare slides across as the card turns
    root.style.setProperty('--g', `${(50 + Math.sin(a * Math.PI / 180) * 60).toFixed(1)}%`);
    root.setAttribute('aria-pressed', String(Math.round(a / 180) % 2 !== 0));
  }
  function tick(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    const k = 140, c = 2 * Math.sqrt(k) * (1 - o.bounce * 0.75);
    va += (-k * (a - target) - c * va) * dt; a += va * dt;
    paint();
    raf = Math.abs(a - target) > 0.05 || Math.abs(va) > 0.5 ? requestAnimationFrame(tick) : 0;
    if (!raf) { a = target; paint(); }
  }
  const run = () => { if (reduce) { a = target; paint(); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function flip(dir = 1) { target = Math.round(target / 180) * 180 + 180 * dir; run(); }
  function down(e) { drag = true; moved = false; sx = lastX = e.clientX; lastT = e.timeStamp; base = a; va = 0; cancelAnimationFrame(raf); raf = 0; root.setPointerCapture(e.pointerId); }
  function move(e) {
    const r = root.getBoundingClientRect();
    if (!drag) { tilt = ((e.clientY - r.top) / r.height - 0.5) * -o.tilt; paint(); return; }
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 3) moved = true;
    va = (e.clientX - lastX) / Math.max(1, e.timeStamp - lastT) * 1000 * 0.5;
    lastX = e.clientX; lastT = e.timeStamp;
    a = base + dx * 0.55; paint();
  }
  // a flick carries it over; otherwise it settles on the nearest face
  function up() {
    if (!drag) return;
    drag = false;
    if (!moved) { flip(1); return; }
    const projected = a + va * 0.18;
    target = Math.round(projected / 180) * 180;
    run();
  }
  function leave() { if (!drag) { tilt = 0; paint(); } }
  if (o.still) { root.style.pointerEvents = 'none'; root.tabIndex = -1; a = -24; tilt = 6; }
  else {
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up); root.addEventListener('pointerleave', leave);
    root.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(1); } else if (e.key === 'ArrowLeft') flip(-1); else if (e.key === 'ArrowRight') flip(1); });
  }
  style(); paint();
  return {
    set(p) { o = { ...o, ...p }; style(); },
    replay() { va = 900; target = Math.round(a / 180) * 180 + 360; run(); },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const flipCard = {
  id: 'flip-card', name: 'Flip Card', category: 'Media', added: '2026-11-11', ratio: '3 / 4',
  desc: 'Two-faced card that flips in 3D on click, drag or flick and settles on a spring, with a glare that slides across as it turns.',
  about: 'a portrait card with a painting on the front and a caption on the back (a small kicker, a title, a few lines about it). Click it, or press Enter, and it flips over in 3D; drag sideways and it turns with your hand, and letting go settles it on the nearest face, or carries it over if you flicked it. It lands on a spring with a little overshoot. A soft glare slides across as it turns, and hovering tilts it slightly toward the pointer.',
  feel: (s) => `${s.width}px wide (3:4), radius ${s.radius}px, spring bounce ${s.bounce}, hover tilt ${s.tilt}°. A drag turns it 0.55° per pixel; the release projects its spin to pick a face. It's role="button" with aria-pressed for the back.`,
  css: `.fc { perspective: 900px; outline: none; cursor: grab; touch-action: pan-y; user-select: none; font-family: inherit; }
.fc:active { cursor: grabbing; }
.fc-card { position: relative; width: var(--fc-w, 220px); aspect-ratio: 3 / 4; transform-style: preserve-3d; will-change: transform; }
.fc:focus-visible .fc-card { outline: 2px solid currentColor; outline-offset: 4px; border-radius: var(--fc-r, 18px); }
.fc-face { position: absolute; inset: 0; overflow: hidden; border-radius: var(--fc-r, 18px); backface-visibility: hidden; -webkit-backface-visibility: hidden; box-shadow: 0 18px 40px -16px rgb(0 0 0 / .45), 0 0 0 1px rgb(0 0 0 / .06); }
.fc-front { background: #b9a98d center / cover no-repeat; }
.fc-back { transform: rotateY(180deg); display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; padding: 20px; box-sizing: border-box; color: #f3ede2; background: #22201c; font-size: 13px; line-height: 1.45; }
.fc-back small { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; opacity: .55; } .fc-back b { font-size: 18px; line-height: 1.2; } .fc-back p { margin: 0; opacity: .7; }
.fc-glare { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(105deg, transparent calc(var(--g, 50%) - 30%), rgb(255 255 255 / .22) var(--g, 50%), transparent calc(var(--g, 50%) + 30%)); mix-blend-mode: screen; }`,
  mount: mountFlipCard,
  local: { image: 'portfolio/media/crawford-notch.jpg' },
  defaults: { image: PAINTING, kicker: 'Thomas Cole, 1839', title: 'The Notch of the White Mountains', body: 'A storm clears over Crawford Notch as a rider heads for the inn. Oil on canvas.', width: 220, radius: 18, bounce: 0.5, tilt: 8 },
  controls: [
    ['width', 'Width', 'range', 160, 300, 2, 'px'], ['radius', 'Radius', 'range', 0, 32, 1, 'px'], ['bounce', 'Bounce', 'range', 0, 1, 0.05], ['tilt', 'Hover Tilt', 'range', 0, 20, 1, '°'],
    ['image', 'Image URL', 'text', 300], ['kicker', 'Kicker', 'text', 40], ['title', 'Title', 'text', 60], ['body', 'Back Text', 'text', 160],
  ],
  props: { image: 'The front picture.', bounce: 'How much it overshoots when it lands.', tilt: 'How far hovering tilts it toward the pointer.' },
};

// ---- Tear Ticket ----------------------------------------------------------------------------
function mountTearTicket(host, o) {
  const root = document.createElement('div');
  root.className = 'tt';
  root.innerHTML = `<div class="tt-main"><div class="tt-pic"></div><div class="tt-info"><small></small><b></b><span></span></div></div>
    <svg class="tt-fibers" aria-hidden="true"></svg><div class="tt-stub" tabindex="0" role="button"><b>ADMIT ONE</b><span class="tt-no"></span><i class="tt-code"></i></div>`;
  host.append(root);
  const stub = root.querySelector('.tt-stub'), fibers = root.querySelector('.tt-fibers'), main = root.querySelector('.tt-main');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ang = 0, drag = false, sy = 0, sx = 0, gone = false, raf = 0;
  const H = 150;
  function style() {
    root.querySelector('.tt-pic').style.backgroundImage = `url("${o.image}")`;
    root.querySelector('.tt-info small').textContent = o.kicker; root.querySelector('.tt-info b').textContent = o.title; root.querySelector('.tt-info span').textContent = o.when;
    root.querySelector('.tt-no').textContent = o.number;
    root.style.setProperty('--tt-c', o.color);
    stub.setAttribute('aria-label', 'Tear off the stub');
  }
  // the stub hinges at the top of the perforation; fibres stretch across the gap where it's tearing
  function paint() {
    // turning back about the top of the perforation opens a gap that's widest at the bottom
    stub.style.transform = `rotate(${(-ang).toFixed(2)}deg)`;
    const rad = ang * Math.PI / 180, x0 = main.offsetWidth;
    let lines = '';
    if (ang > 0.5 && !gone) {
      for (let i = 0; i < 16; i++) {
        const y = H * (0.15 + i / 16 * 0.85), gap = Math.sin(rad) * y, j = ((i * 7919) % 5) - 2;
        if (gap < 1 || gap > 14) continue;
        lines += `<line x1="${x0}" y1="${(y + j).toFixed(1)}" x2="${(x0 + gap).toFixed(1)}" y2="${(y * Math.cos(rad) + j * 0.6).toFixed(1)}" opacity="${(1 - gap / 14).toFixed(2)}"/>`;
      }
    }
    fibers.innerHTML = lines;
    root.classList.toggle('tearing', ang > 2);
  }
  function fall() {
    gone = true; root.classList.add('torn'); fibers.innerHTML = '';
    if (reduce) { stub.style.opacity = '0'; return; }
    let y = 0, vy = 0, r = -ang, vr = 60 + Math.random() * 80, x = 0, last = performance.now();
    const step = (now) => {
      const dt = Math.min(1 / 30, (now - last) / 1000); last = now;
      vy += 1400 * dt; y += vy * dt; r -= vr * dt; x += 40 * dt;
      stub.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg)`;
      stub.style.opacity = String(Math.max(0, 1 - y / 320));
      if (y < 360) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function reset() {
    cancelAnimationFrame(raf);
    gone = false; ang = 0; root.classList.remove('torn', 'tearing');
    stub.style.opacity = '';
    if (!reduce) stub.animate([{ transform: 'translateY(-30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400, easing: 'cubic-bezier(.3,1.4,.5,1)' });
    paint();
  }
  function down(e) { if (gone) return; drag = true; sy = e.clientY; sx = e.clientX; stub.setPointerCapture(e.pointerId); }
  function move(e) {
    if (!drag) return;
    const pull = Math.max(0, (e.clientY - sy) * 0.6 + (e.clientX - sx) * 0.3);
    // paper resists, then gives
    ang = o.strength * (1 - Math.exp(-pull / (o.strength * 2.2)));
    paint();
    if (ang > o.strength * 0.85) { drag = false; fall(); }
  }
  function up() {
    if (!drag) return;
    drag = false;
    if (reduce) { ang = 0; paint(); return; }
    const from = ang, t0 = performance.now();
    const back = (now) => { const f = Math.min(1, (now - t0) / 380); ang = from * (1 - f) * Math.cos(f * 6) ; paint(); if (f < 1) raf = requestAnimationFrame(back); else { ang = 0; paint(); } };
    raf = requestAnimationFrame(back);
  }
  if (o.still) { root.style.pointerEvents = 'none'; stub.tabIndex = -1; ang = 9; }
  else {
    stub.addEventListener('pointerdown', down); stub.addEventListener('pointermove', move); stub.addEventListener('pointerup', up); stub.addEventListener('pointercancel', up);
    stub.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (gone) reset(); else { ang = o.strength; fall(); } } });
  }
  style(); requestAnimationFrame(paint);
  return {
    set(p) { o = { ...o, ...p }; style(); },
    replay() {
      if (gone) reset();
      const t0 = performance.now();
      const pull = (now) => { if (!root.isConnected) return; const f = Math.min(1, (now - t0) / 900); ang = o.strength * 0.86 * f * f; paint(); if (f < 1) raf = requestAnimationFrame(pull); else { fall(); setTimeout(() => root.isConnected && reset(), 1600); } };
      setTimeout(() => { raf = requestAnimationFrame(pull); }, gone ? 500 : 0);
    },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const tearTicket = {
  id: 'tear-ticket', name: 'Tear Ticket', category: 'Media', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Ticket whose perforated stub tears off by hand: it hinges open, fibres stretch across the gap, then it gives and drops away.',
  about: 'an event ticket: a photo on the left, then a kicker, a title and a time, then a perforated line with half-circle notches top and bottom, and a stub on the right reading "ADMIT ONE" with a number and a little barcode. Pulling the stub down hinges it open from the top of the perforation, the paper resisting more the further it goes, while thin fibres stretch across the widening gap. Past the breaking point it tears free and drops away, spinning and fading, and the ticket keeps a ragged edge. Letting go early swings it back.',
  feel: (s) => `It tears at about ${Math.round(s.strength * 0.85)}° of hinge (strength ${s.strength}). The accent colour is ${s.color}. Enter or Space on the stub tears it (and brings it back).`,
  css: `.tt { position: relative; display: flex; height: 150px; font-family: inherit; color: #1c1b19; filter: drop-shadow(0 12px 22px rgb(0 0 0 / .18)); }
.tt-main { display: flex; gap: 14px; width: 250px; padding: 12px; box-sizing: border-box; border-radius: 14px 0 0 14px; background: #fbf8f2;
  -webkit-mask: radial-gradient(circle 8px at 100% 0, transparent 98%, #000) top / 100% 51% no-repeat, radial-gradient(circle 8px at 100% 100%, transparent 98%, #000) bottom / 100% 51% no-repeat;
  mask: radial-gradient(circle 8px at 100% 0, transparent 98%, #000) top / 100% 51% no-repeat, radial-gradient(circle 8px at 100% 100%, transparent 98%, #000) bottom / 100% 51% no-repeat; }
.tt.torn .tt-main { clip-path: polygon(0 0, 100% 0, 98% 8%, 100% 16%, 97.5% 25%, 100% 34%, 98% 43%, 100% 52%, 97.5% 61%, 100% 70%, 98% 79%, 100% 88%, 98.5% 95%, 100% 100%, 0 100%); }
.tt-pic { width: 96px; flex: none; border-radius: 8px; background: #ccc center / cover; }
.tt-info { display: flex; flex-direction: column; justify-content: center; gap: 4px; min-width: 0; }
.tt-info small { font-size: 10.5px; letter-spacing: .1em; text-transform: uppercase; color: var(--tt-c, #b5482f); font-weight: 700; }
.tt-info b { font-size: 17px; line-height: 1.15; } .tt-info span { font-size: 12px; opacity: .6; }
.tt-stub { position: relative; width: 84px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; border-radius: 0 14px 14px 0; background: #fbf8f2; cursor: grab; touch-action: none; outline: none;
  transform-origin: 0 0; border-left: 2px dashed rgb(0 0 0 / .18);
  -webkit-mask: radial-gradient(circle 8px at 0 0, transparent 98%, #000) top / 100% 51% no-repeat, radial-gradient(circle 8px at 0 100%, transparent 98%, #000) bottom / 100% 51% no-repeat;
  mask: radial-gradient(circle 8px at 0 0, transparent 98%, #000) top / 100% 51% no-repeat, radial-gradient(circle 8px at 0 100%, transparent 98%, #000) bottom / 100% 51% no-repeat; }
.tt-stub:focus-visible { box-shadow: inset 0 0 0 2px var(--tt-c, #b5482f); }
.tt-stub b { writing-mode: vertical-rl; rotate: 180deg; font-size: 11px; letter-spacing: .14em; color: var(--tt-c, #b5482f); }
.tt-no { font-size: 11px; font-variant-numeric: tabular-nums; opacity: .6; }
.tt-code { width: 44px; height: 14px; background: repeating-linear-gradient(90deg, #1c1b19 0 1.5px, transparent 1.5px 3px, #1c1b19 3px 5px, transparent 5px 6.5px); opacity: .7; }
.tt-fibers { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; stroke: #d6ccb8; stroke-width: 1; }`,
  mount: mountTearTicket,
  defaults: { image: 'https://picsum.photos/id/1040/300/300', kicker: 'Northern Gallery', title: 'Spectrum, after dark', when: 'Fri 21 Nov · 21:30', number: 'No. 0042', color: '#b5482f', strength: 30 },
  controls: [['strength', 'Paper Strength', 'range', 15, 50, 1, '°'], ['color', 'Accent', 'color'], ['image', 'Image URL', 'text', 300], ['kicker', 'Kicker', 'text', 30], ['title', 'Title', 'text', 40], ['when', 'When', 'text', 40], ['number', 'Number', 'text', 16]],
  props: { strength: 'How far the stub hinges before it tears, in degrees.', image: 'The picture on the ticket.' },
};

// ---- Paper Crumple --------------------------------------------------------------------------
function mountPaperCrumple(host, o) {
  const root = document.createElement('div');
  root.className = 'pc';
  root.tabIndex = 0;
  root.setAttribute('role', 'img');
  root.innerHTML = '<canvas></canvas><span class="pc-hint"></span>';
  host.append(root);
  const cvs = root.firstElementChild, ctx = cvs.getContext('2d'), hint = root.lastElementChild;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = 320, H = 280, PW = 180, PH = 232, G = 12;
  let k = 0, kv = 0, held = false, ox = 0, oy = 0, vx = 0, vy = 0, raf = 0, last = 0, px = 0, py = 0, sheet = null, seed = [], folds = [], creased = false;
  const dpr = Math.min(2, devicePixelRatio || 1);
  cvs.width = W * dpr; cvs.height = H * dpr; cvs.style.width = `${W}px`; cvs.style.height = `${H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // a handwritten letter, drawn once
  function paper() {
    const c = document.createElement('canvas');
    c.width = PW * 2; c.height = PH * 2;
    const g = c.getContext('2d');
    g.scale(2, 2);
    g.fillStyle = o.paper; g.fillRect(0, 0, PW, PH);
    g.strokeStyle = 'rgba(70,90,140,.13)'; g.lineWidth = 0.6;
    for (let y = 30; y < PH - 10; y += 13) { g.beginPath(); g.moveTo(10, y); g.lineTo(PW - 10, y); g.stroke(); }
    g.fillStyle = o.ink; g.font = "italic 10.5px 'Segoe Script', 'Brush Script MT', 'Snell Roundhand', cursive";
    const words = o.text.split(' ');
    let x = 14, y = 27, line = 0;
    for (const w of words) {
      const ww = g.measureText(`${w} `).width;
      if (x + ww > PW - 12) { x = 14; y += 13; line++; if (y > PH - 14) break; }
      g.save(); g.translate(x, y); g.rotate(Math.sin(line * 3.1 + x) * 0.012); g.fillText(w, 0, 0); g.restore();
      x += ww;
    }
    return c;
  }
  // every point of the sheet gets its own fold, so it crumples the same way each time
  function seeds() {
    let s = 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    seed = [];
    for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) seed.push([rnd() - 0.5, rnd() - 0.5, rnd()]);
    // straight creases from edge to edge, for when it's smoothed out again
    folds = Array.from({ length: 7 }, () => (rnd() < 0.5 ? [0, rnd(), 1, rnd()] : [rnd(), 0, rnd(), 1]));
  }
  function vert(i, j) {
    const u = i / G, v = j / G, s = seed[j * (G + 1) + i];
    const rx = (u - 0.5) * PW, ry = (v - 0.5) * PH;
    const shrink = 1 - 0.8 * k;
    // folds pull every point in and out of place, more as it crumples; the edges curl in toward a ball
    const d = Math.hypot(rx / PW, ry / PH) * 2, ball = 1 - k * 0.35 * Math.max(0, d - 0.6);
    const x = rx * shrink * ball + s[0] * PW * 0.32 * k, y = ry * shrink * ball + s[1] * PH * 0.28 * k;
    return [W / 2 + ox + x, H / 2 + oy + y, s[2] * k + (o.memory * (s[2] - 0.5) * (1 - k))];
  }
  function tri(p0, p1, p2, t0, t1, t2) {
    // draw one textured triangle by mapping the sheet's triangle onto it (an affine transform)
    const [x0, y0] = p0, [x1, y1] = p1, [x2, y2] = p2, [u0, v0] = t0, [u1, v1] = t1, [u2, v2] = t2;
    const den = u0 * (v2 - v1) - u1 * v2 + u2 * v1 + (u1 - u2) * v0;
    if (!den) return;
    const a = -(v0 * (x2 - x1) - v1 * x2 + v2 * x1 + (v1 - v2) * x0) / den, b = (u0 * (x2 - x1) - u1 * x2 + u2 * x1 + (u1 - u2) * x0) / den;
    const c = (u0 * (v2 * x1 - v1 * x2) + v0 * (u1 * x2 - u2 * x1) + (u2 * v1 - u1 * v2) * x0) / den;
    const d = -(v0 * (y2 - y1) - v1 * y2 + v2 * y1 + (v1 - v2) * y0) / den, e = (u0 * (y2 - y1) - u1 * y2 + u2 * y1 + (u1 - u2) * y0) / den;
    const f = (u0 * (v2 * y1 - v1 * y2) + v0 * (u1 * y2 - u2 * y1) + (u2 * v1 - u1 * v2) * y0) / den;
    ctx.save();
    // each facet's clip is grown by a fraction of a pixel so neighbours overlap and no seams show
    const mx = (x0 + x1 + x2) / 3, my = (y0 + y1 + y2) / 3, grow = (x, y) => { const l = Math.hypot(x - mx, y - my) || 1; return [x + (x - mx) / l * 0.7, y + (y - my) / l * 0.7]; };
    const g0 = grow(x0, y0), g1 = grow(x1, y1), g2 = grow(x2, y2);
    ctx.beginPath(); ctx.moveTo(g0[0], g0[1]); ctx.lineTo(g1[0], g1[1]); ctx.lineTo(g2[0], g2[1]); ctx.closePath();
    ctx.clip();
    ctx.transform(a, d, b, e, c, f);
    ctx.drawImage(sheet, 0, 0, PW, PH);
    ctx.restore();
    // light and shade from how the facet faces the light
    const nz = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0), lit = (p1[2] + p2[2] - 2 * p0[2]) * 0.5;
    const shade = Math.max(-1, Math.min(1, lit * 1.6)) * (0.35 + k * 0.4) + (nz < 0 ? -0.25 * k : 0);
    if (Math.abs(shade) > 0.02) {
      ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${(shade * 0.35).toFixed(3)})` : `rgba(0,0,0,${(-shade * 0.45).toFixed(3)})`;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.closePath(); ctx.fill();
    }
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    // a soft shadow under the sheet, tighter as it balls up
    const sw = PW * (1 - 0.75 * k), sh = 14 * (1 - 0.4 * k);
    ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.ellipse(W / 2 + ox, H / 2 + oy + PH * (0.5 - 0.38 * k) + 8, sw * 0.5, sh * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    if (k > 0.3) creased = true;
    // lying flat it's drawn whole, with the creases it remembers as faint folds
    if (k < 0.03) {
      const x = W / 2 + ox - PW / 2, y = H / 2 + oy - PH / 2;
      ctx.drawImage(sheet, x, y, PW, PH);
      if (creased && o.memory > 0) for (const [ax, ay, bx, by] of folds) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(0,0,0,${(0.13 * o.memory).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(x + ax * PW, y + ay * PH); ctx.lineTo(x + bx * PW, y + by * PH); ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${(0.5 * o.memory).toFixed(3)})`; ctx.beginPath(); ctx.moveTo(x + ax * PW + 1, y + ay * PH + 1); ctx.lineTo(x + bx * PW + 1, y + by * PH + 1); ctx.stroke();
      }
      root.setAttribute('aria-label', 'A handwritten letter; hold to crumple it');
      return;
    }
    const pts = [];
    for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) pts.push(vert(i, j));
    const uv = (i, j) => [i / G * PW, j / G * PH];
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const a = pts[j * (G + 1) + i], b = pts[j * (G + 1) + i + 1], c = pts[(j + 1) * (G + 1) + i], d = pts[(j + 1) * (G + 1) + i + 1];
      tri(a, b, d, uv(i, j), uv(i + 1, j), uv(i + 1, j + 1));
      tri(a, d, c, uv(i, j), uv(i + 1, j + 1), uv(i, j + 1));
    }
    root.setAttribute('aria-label', k > 0.5 ? 'A crumpled letter' : 'A handwritten letter; hold to crumple it');
  }
  function tick(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    // holding crumples it a little at a time; letting go, it slowly opens back up but keeps its creases
    const target = held ? 1 : 0, kk = held ? 6 * o.speed : 2.2;
    kv += (-kk * kk * (k - target) - 2 * kk * 0.7 * kv) * dt; k = Math.max(0, Math.min(1, k + kv * dt));
    if (!held) { vx += (-60 * ox - 10 * vx) * dt; vy += (-60 * oy - 10 * vy) * dt; ox += vx * dt; oy += vy * dt; }
    draw();
    const busy = held || Math.abs(k - target) > 0.002 || Math.abs(kv) > 0.002 || Math.abs(ox) + Math.abs(oy) > 0.3;
    raf = busy ? requestAnimationFrame(tick) : 0;
  }
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  function down(e) { held = true; px = e.clientX; py = e.clientY; root.setPointerCapture(e.pointerId); hint.style.opacity = '0'; run(); }
  function move(e) { if (!held) return; ox += e.clientX - px; oy += e.clientY - py; px = e.clientX; py = e.clientY; }
  function up() { held = false; run(); }
  function key(e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) { held = true; run(); } } }
  function keyUp(e) { if (e.key === ' ' || e.key === 'Enter') { held = false; run(); } }
  function style() { hint.textContent = o.hint; sheet = paper(); seeds(); draw(); }
  style();
  if (o.still) { root.style.pointerEvents = 'none'; root.tabIndex = -1; k = 0.55; hint.style.opacity = '0'; draw(); }
  else if (!reduce) {
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    root.addEventListener('keydown', key); root.addEventListener('keyup', keyUp);
  }
  return {
    set(p) { o = { ...o, ...p }; style(); },
    replay() { held = true; hint.style.opacity = '0'; run(); setTimeout(() => { held = false; run(); }, 1300); },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const paperCrumple = {
  id: 'paper-crumple', name: 'Paper Crumple', category: 'Media', added: '2026-11-11', ratio: '1 / 1',
  desc: 'A handwritten letter that crumples into a shaded paper ball while you hold it, follows your drag, and smooths back out keeping its creases.',
  about: 'a sheet of lined paper with a handwritten letter on it. Press and hold and it crumples: the sheet is a mesh of small facets that fold in and out of place and draw together into a ball, each facet shaded light or dark by how it faces the light, with a shadow tightening underneath. While holding you can drag the ball around. Letting go, it slowly opens back up and drifts home, but it keeps faint creases, like real paper.',
  feel: (s) => `Crumple speed ${s.speed}; crease memory ${s.memory}. A ${12}×${12} mesh, each triangle texture-mapped with an affine transform on a 2D canvas. Space or Enter held down crumples it too.`,
  css: `.pc { position: relative; line-height: 0; cursor: grab; touch-action: none; outline: none; border-radius: 12px; font-family: inherit; }
.pc:active { cursor: grabbing; } .pc:focus-visible { box-shadow: 0 0 0 2px currentColor; }
.pc-hint { position: absolute; left: 0; right: 0; bottom: 4px; text-align: center; line-height: 1.2; font-size: 12px; opacity: .45; transition: opacity .4s; pointer-events: none; }`,
  mount: mountPaperCrumple,
  defaults: { text: 'Dear June, the lake was glass this morning and the herons were back. I kept thinking of the summer we tried to row to the island and the oars kept slipping. Write soon, and tell me about the garden. Yours, always, M.', paper: '#f7f2e7', ink: '#2c3554', speed: 0.6, memory: 0.35, hint: 'Hold to crumple' },
  controls: [['speed', 'Crumple Speed', 'range', 0.2, 1.5, 0.05, '×'], ['memory', 'Crease Memory', 'range', 0, 1, 0.05], ['paper', 'Paper', 'color'], ['ink', 'Ink', 'color'], ['text', 'Letter', 'text', 400], ['hint', 'Hint', 'text', 30]],
  props: { memory: 'How visible the creases stay after it smooths out.', speed: 'How quickly holding crumples it.', text: 'The handwritten letter.' },
};

// ---- Shredder -------------------------------------------------------------------------------
function mountShredder(host, o) {
  const root = document.createElement('div');
  root.className = 'sh';
  root.innerHTML = '<div class="sh-list"><ul></ul></div><div class="sh-slot" aria-hidden="true"><i></i></div><div class="sh-bin" aria-hidden="true"></div><p class="sh-note" aria-live="polite"></p>';
  host.append(root);
  const list = root.querySelector('ul'), slot = root.querySelector('.sh-slot'), bin = root.querySelector('.sh-bin'), note = root.querySelector('.sh-note');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let busy = false;
  function build() {
    const rows = String(o.rows).split(';').map((r) => r.split('|').map((x) => x.trim())).filter(([t]) => t).slice(0, 5);
    list.replaceChildren(...rows.map(([title, sub, size, img]) => {
      const li = document.createElement('li');
      li.tabIndex = 0;
      li.innerHTML = '<span class="sh-pic"></span><span class="sh-txt"><b></b><small></small></span><span class="sh-size"></span>';
      li.querySelector('.sh-pic').style.backgroundImage = `url("${img || ''}")`;
      li.querySelector('b').textContent = title; li.querySelector('small').textContent = sub || ''; li.querySelector('.sh-size').textContent = size || '';
      li.setAttribute('aria-label', `${title}. Drag into the shredder, or press Delete.`);
      wire(li);
      return li;
    }));
    note.textContent = '';
  }
  function wire(li) {
    let sy = 0, sx = 0, drag = false;
    li.addEventListener('pointerdown', (e) => { if (busy) return; drag = true; sy = e.clientY; sx = e.clientX; li.setPointerCapture(e.pointerId); li.classList.add('lift'); });
    li.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dy = e.clientY - sy, dx = (e.clientX - sx) * 0.3;
      li.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx * 0.08}deg)`;
      const r = li.getBoundingClientRect(), s = slot.getBoundingClientRect();
      root.classList.toggle('hot', r.bottom > s.top - 12);
    });
    const up = () => {
      if (!drag) return;
      drag = false; li.classList.remove('lift');
      const r = li.getBoundingClientRect(), s = slot.getBoundingClientRect();
      root.classList.remove('hot');
      if (r.bottom > s.top - 12) shred(li);
      else { li.style.transition = 'transform .4s cubic-bezier(.3,1.4,.5,1)'; li.style.transform = ''; setTimeout(() => { li.style.transition = ''; }, 420); }
    };
    li.addEventListener('pointerup', up); li.addEventListener('pointercancel', up);
    li.addEventListener('keydown', (e) => { if (e.key === 'Delete' || e.key === 'Backspace') shred(li); });
  }
  // the row feeds down into the slot and comes out below as strips that curl and fall
  function shred(li) {
    if (busy) return;
    busy = true;
    // measured where the row sits in the list, not where it was dragged to
    li.style.transition = 'none'; li.style.transform = '';
    const lr = li.getBoundingClientRect(), sr = slot.getBoundingClientRect(), rr = root.getBoundingClientRect(), h = lr.height, n = Math.round(o.strips), dur = o.feed * 1000;
    const startY = sr.top - lr.bottom;
    li.style.transform = `translate(0, ${startY}px)`;
    li.classList.add('feeding');
    root.classList.add('running');
    note.textContent = `Shredded "${li.querySelector('b').textContent}"`;
    if (reduce) { li.remove(); finish(); return; }
    li.animate([{ transform: `translate(0, ${startY}px)` }, { transform: `translate(0, ${startY + h + 4}px)` }], { duration: dur, easing: 'linear', fill: 'forwards' });
    // strips: copies of the row, each showing one vertical slice, entering the bin from the slot
    const strips = [];
    for (let i = 0; i < n; i++) {
      const s = li.cloneNode(true);
      s.className = 'sh-strip';
      s.removeAttribute('tabindex'); s.removeAttribute('aria-label');
      s.style.width = `${lr.width}px`; s.style.height = `${h}px`;
      s.style.left = `${lr.left - rr.left}px`;
      s.style.clipPath = `inset(0 ${((n - 1 - i) / n * 100).toFixed(2)}% 0 ${(i / n * 100).toFixed(2)}%)`;
      bin.append(s);
      strips.push(s);
      const curl = (Math.random() - 0.5) * 2, fallX = (i - n / 2) * 2 + curl * 6;
      s.animate([
        { transform: `translate(0, ${-h}px)` },
        { transform: `translate(0, 0px)`, offset: 0.55 },
        { transform: `translate(${fallX}px, ${h * 0.55}px) rotate(${curl * 14}deg) skewY(${curl * 10}deg)`, opacity: 1, offset: 0.8 },
        { transform: `translate(${fallX * 1.6}px, ${h * 1.3}px) rotate(${curl * 30}deg) skewY(${curl * 18}deg)`, opacity: 0 },
      ], { duration: dur / 0.55, easing: 'linear', fill: 'forwards' });
    }
    setTimeout(() => {
      // the rest of the list closes up over the gap
      const after = [...list.children].filter((x) => x !== li), before = after.map((x) => x.getBoundingClientRect().top);
      li.remove();
      after.forEach((x, i) => { const d = before[i] - x.getBoundingClientRect().top; if (d) x.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,1.3,.5,1)' }); });
      finish();
    }, dur + 40);
    setTimeout(() => strips.forEach((s) => s.remove()), dur / 0.55 + 100);
  }
  function finish() { busy = false; root.classList.remove('running'); if (!list.children.length) setTimeout(() => root.isConnected && build(), 1200); }
  function style() { root.style.setProperty('--sh-c', o.color === '#000000' ? 'currentColor' : o.color); }
  style(); build();
  if (o.still) { root.style.pointerEvents = 'none'; list.querySelectorAll('li').forEach((li) => { li.tabIndex = -1; }); const li = list.children[1]; if (li) { li.classList.add('lift'); li.style.transform = 'translate(8px, 34px) rotate(1deg)'; } }
  return {
    set(p) { const re = p.rows !== o.rows; o = { ...o, ...p }; style(); if (re) build(); },
    replay() { if (list.children.length) shred(list.children[0]); },
    destroy() { root.remove(); },
  };
}

export const shredder = {
  id: 'shredder', name: 'Shredder', category: 'Lists', added: '2026-11-11', ratio: '1 / 1',
  desc: 'A list with a paper shredder at the bottom: drag a row into it and it feeds through, coming out as strips that curl and fall. The list closes up.',
  about: 'a list of files (a small photo, a title, a quiet date and a size) sitting above a dark shredder slot. Pick a row up and it lifts and tilts as you drag; bring it to the slot and the slot glows. Drop it there and the row feeds down into the slot while, below it, the same row comes out cut into thin vertical strips that curl, twist and fall away. The shredder trembles while it runs, and the remaining rows slide up to close the gap. Delete on a focused row shreds it too.',
  feel: (s) => `${s.strips} strips, fed through in ${s.feed}s. Rows spring back if dropped above the slot.`,
  css: `.sh { position: relative; width: 300px; display: grid; justify-items: center; font-family: inherit; font-size: 13px; }
.sh-list { width: 100%; padding-bottom: 2px; clip-path: inset(-200px -200px 0 -200px); }
.sh ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.sh li { position: relative; display: flex; align-items: center; gap: 10px; padding: 7px 12px 7px 7px; border-radius: 10px; background: color-mix(in srgb, currentColor 6%, var(--kit-bg, #fff)); cursor: grab; touch-action: none; outline: none; }
.sh li:focus-visible { box-shadow: inset 0 0 0 2px currentColor; }
.sh li.lift { z-index: 3; cursor: grabbing; box-shadow: 0 14px 28px -10px rgb(0 0 0 / .3); scale: 1.02; }
.sh-pic { width: 34px; height: 34px; flex: none; border-radius: 6px; background: color-mix(in srgb, currentColor 15%, transparent) center / cover; filter: grayscale(1); }
.sh-txt { flex: 1; display: grid; min-width: 0; } .sh-txt b { font-weight: 600; } .sh-txt small { font-size: 11.5px; opacity: .5; }
.sh-size { font-size: 11.5px; opacity: .5; font-variant-numeric: tabular-nums; }
.sh-slot { position: relative; z-index: 4; width: calc(100% + 16px); height: 12px; margin-top: 8px; border-radius: 6px; background: var(--sh-c, #1c1c1f); box-shadow: 0 6px 14px -6px rgb(0 0 0 / .4); transition: box-shadow .2s; }
.sh-slot i { position: absolute; left: 10px; right: 10px; top: 5px; height: 2px; border-radius: 2px; background: rgb(0 0 0 / .6); box-shadow: 0 0 0 1px rgb(255 255 255 / .06); }
.sh.hot .sh-slot { box-shadow: 0 0 0 3px color-mix(in srgb, #f76b15 45%, transparent), 0 6px 14px -6px rgb(0 0 0 / .4); }
.sh.running .sh-slot { animation: sh-buzz .08s linear infinite; }
.sh-bin { position: relative; width: 100%; height: 90px; clip-path: inset(0 -200px -200px -200px); pointer-events: none; }
.sh-strip { position: absolute; top: 0; display: flex; align-items: center; gap: 10px; padding: 7px 12px 7px 7px; box-sizing: border-box; border-radius: 0; list-style: none; background: color-mix(in srgb, currentColor 6%, var(--kit-bg, #fff)); }
.sh-note { position: absolute; bottom: -4px; margin: 0; font-size: 12px; opacity: .45; }
@keyframes sh-buzz { 50% { translate: .6px 0; } }`,
  mount: mountShredder,
  defaults: { rows: 'Fog over the bay | Edited last week | 3.2 MB | https://picsum.photos/id/1016/120/120; Harbour at dusk | Edited yesterday | 4.1 MB | https://picsum.photos/id/1011/120/120; Studio, take two | Edited 3 days ago | 2.8 MB | https://picsum.photos/id/1019/120/120; Sunday market | Edited 12 May | 2.0 MB | https://picsum.photos/id/1029/120/120', strips: 9, feed: 0.8, color: '#000000' },
  controls: [['strips', 'Strips', 'range', 4, 18, 1], ['feed', 'Feed Time', 'range', 0.3, 2, 0.05, 's'], ['color', 'Shredder', 'color'], ['rows', 'Rows', 'text', 600]],
  props: { strips: 'How many strips a row is cut into.', feed: 'How long a row takes to go through.', rows: 'Rows as "Title | date | size | image URL", separated by semicolons.', color: 'Shredder colour; black (#000000) follows the text colour.' },
};

// ---- Gradient ASCII -------------------------------------------------------------------------
function mountGradientAscii(host, o) {
  const root = document.createElement('div');
  root.className = 'ga';
  root.setAttribute('role', 'img');
  root.setAttribute('aria-label', 'An animated gradient drawn in text characters');
  root.innerHTML = '<canvas></canvas>';
  host.append(root);
  const cvs = root.firstElementChild, ctx = cvs.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SETS = { classic: ' .:-=+*#%@', blocks: ' ░▒▓█', dots: ' ·•●', code: ' .,;ilt1{}[]#' };
  // weak to strong; "ink" uses the text colour, fading in with strength
  const PALETTES = { sky: [[0, 150, 205, 255], [0.5, 50, 140, 255], [1, 30, 70, 230]], sunset: [[0, 255, 190, 140], [0.5, 255, 115, 85], [1, 215, 40, 95]], mint: [[0, 140, 230, 200], [0.5, 30, 185, 145], [1, 10, 120, 100]] };
  let W = 0, H = 0, cols = 0, rows = 0, raf = 0, t = 0, last = 0, px = -1, py = -1, heat = 0, ripples = [];
  function size() {
    W = o.width; H = o.height;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cvs.width = W * dpr; cvs.height = H * dpr; cvs.style.width = `${W}px`; cvs.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.floor(W / o.cell); rows = Math.floor(H / (o.cell * 1.25));
    root.style.borderRadius = `${o.radius}px`;
    draw();
  }
  function color(v) {
    const p = PALETTES[o.palette] || PALETTES.sky;
    let i = 1;
    while (i < p.length - 1 && p[i][0] < v) i++;
    const a = p[i - 1], b = p[i], f = Math.min(1, Math.max(0, (v - a[0]) / (b[0] - a[0])));
    return `rgb(${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)},${Math.round(a[3] + (b[3] - a[3]) * f)})`;
  }
  // a few soft blobs drifting on slow orbits, plus the pointer's warmth and any ripples
  function field(x, y) {
    let v = 0;
    for (let i = 0; i < 4; i++) {
      const bx = 0.5 + Math.sin(t * 0.21 * o.speed + i * 1.9) * 0.32, by = 0.5 + Math.cos(t * 0.17 * o.speed + i * 2.6) * 0.3;
      const d = (x - bx) ** 2 * 2.2 + (y - by) ** 2 * 3;
      v += Math.exp(-d * 6) * (0.55 + 0.15 * i);
    }
    if (px >= 0) v += Math.exp(-((x - px) ** 2 * 2.2 + (y - py) ** 2 * 3) * 30) * 0.9 * heat;
    for (const r of ripples) { const d = Math.hypot((x - r.x) * 1.5, y - r.y); v += Math.exp(-((d - r.age * 0.6) ** 2) * 180) * 0.6 * Math.max(0, 1 - r.age); }
    return Math.min(1, v);
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    const chars = SETS[o.charset] || SETS.classic, cw = W / cols, ch = H / rows, ink = o.palette === 'ink' ? getComputedStyle(root).color : null;
    ctx.font = `600 ${Math.round(o.cell * 1.15)}px ui-monospace, 'Cascadia Mono', Menlo, monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const v = Math.min(1, field((i + 0.5) / cols, (j + 0.5) / rows) * o.glow), idx = Math.min(chars.length - 1, Math.floor(v * chars.length));
      if (idx <= 0) continue;
      if (ink) { ctx.globalAlpha = 0.25 + v * 0.75; ctx.fillStyle = ink; } else { ctx.globalAlpha = 0.45 + v * 0.55; ctx.fillStyle = color(v); }
      ctx.fillText(chars[idx], (i + 0.5) * cw, (j + 0.5) * ch);
    }
    ctx.globalAlpha = 1;
  }
  function frame(now) {
    const dt = Math.min(1 / 20, (now - last) / 1000 || 1 / 60);
    last = now; t += dt;
    heat += ((px >= 0 ? 1 : 0) - heat) * Math.min(1, dt * 4);
    ripples.forEach((r) => { r.age += dt; });
    ripples = ripples.filter((r) => r.age < 1.2);
    draw();
    raf = requestAnimationFrame(frame);
  }
  const at = (e) => { const r = cvs.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  if (o.still) { t = 3; draw(); }
  else {
    root.addEventListener('pointermove', (e) => { [px, py] = at(e); });
    root.addEventListener('pointerleave', () => { px = -1; });
    root.addEventListener('pointerdown', (e) => { const [x, y] = at(e); ripples.push({ x, y, age: 0 }); });
  }
  size();
  if (!o.still && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); }
  return {
    set(p) { o = { ...o, ...p }; size(); },
    replay() { for (let i = 0; i < 3; i++) setTimeout(() => ripples.push({ x: 0.3 + i * 0.2, y: 0.5, age: 0 }), i * 180); },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const gradientAscii = {
  id: 'gradient-ascii', name: 'Gradient ASCII', category: 'Effects', added: '2026-11-11', ratio: '4 / 3',
  desc: 'A soft, drifting gradient drawn entirely in text characters. The pointer warms it up and clicks send ripples through it.',
  about: 'an animated gradient made of monospace characters: a few soft blobs of colour drift on slow orbits, and each cell picks a denser character (from " .:-=+*#%@") and a lighter colour the stronger the field is there, so the gradient reads as glowing text. Moving the pointer over it adds a warm spot that follows you; clicking sends a ring-shaped ripple through the characters.',
  feel: (s) => `${s.width}×${s.height}px with ${s.cell}px cells, the ${s.charset} character set and the ${s.palette} palette, drifting at ${s.speed}×. Drawn on a canvas every frame.`,
  css: `.ga { overflow: hidden; line-height: 0; cursor: crosshair; background: color-mix(in srgb, currentColor 4%, transparent); }
.ga canvas { display: block; }`,
  mount: mountGradientAscii,
  defaults: { charset: 'classic', palette: 'sky', width: 320, height: 220, cell: 9, speed: 1, glow: 1.35, radius: 16 },
  controls: [
    ['charset', 'Characters', 'select', [['classic', 'Classic'], ['blocks', 'Blocks'], ['dots', 'Dots'], ['code', 'Code']]],
    ['palette', 'Palette', 'select', [['sky', 'Sky'], ['sunset', 'Sunset'], ['mint', 'Mint'], ['ink', 'Ink']]],
    ['width', 'Width', 'range', 200, 420, 2, 'px'], ['height', 'Height', 'range', 120, 320, 2, 'px'], ['cell', 'Cell Size', 'range', 6, 16, 1, 'px'], ['speed', 'Drift', 'range', 0, 3, 0.1, '×'],
    ['glow', 'Intensity', 'range', 0.5, 2.5, 0.05, '×'], ['radius', 'Radius', 'range', 0, 32, 1, 'px'],
  ],
  props: { charset: 'Characters from empty to dense.', palette: 'Colours from weak to strong.', cell: 'Size of each character cell.', speed: 'How fast the blobs drift.' },
};

// ---- Folder Float ---------------------------------------------------------------------------
function mountFolderFloat(host, o) {
  const root = document.createElement('div');
  root.className = 'ff';
  root.innerHTML = '<div class="ff-notes"></div><div class="ff-folder"><i class="ff-back"></i><i class="ff-sheet"></i><button type="button" class="ff-front" aria-expanded="false"><b></b><small></small></button></div>';
  host.append(root);
  const notesEl = root.querySelector('.ff-notes'), front = root.querySelector('.ff-front');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let open = false, notes = [], raf = 0, t = 0, last = 0, mx = 0, my = 0;
  const SPOTS = [[-78, -132, -6], [58, -150, 5], [-92, -82, -3], [74, -94, 4], [-10, -178, -2], [6, -58, 2]];
  function build() {
    const list = String(o.notes).split(',').map((s) => s.trim()).filter(Boolean).slice(0, 6);
    notesEl.replaceChildren(...list.map((n, i) => {
      const d = document.createElement('span');
      d.className = 'ff-note';
      d.textContent = n;
      d.style.setProperty('--i', String(i));
      return d;
    }));
    notes = [...notesEl.children];
    front.querySelector('b').textContent = o.label;
    front.querySelector('small').textContent = `${list.length} notes`;
    root.style.setProperty('--ff-c', o.color);
    paint();
  }
  // out of the folder each note bobs on its own rhythm and leans a little toward the pointer
  function paint() {
    notes.forEach((n, i) => {
      const [x, y, r] = SPOTS[i % SPOTS.length], bob = reduce ? 0 : Math.sin(t * 1.6 + i * 1.3) * 3 * o.bob;
      n.style.transform = open
        ? `translate(${(x * o.spread + mx * (8 + i * 2)).toFixed(1)}px, ${(y * o.spread + bob + my * (6 + i)).toFixed(1)}px) rotate(${r}deg)`
        : `translate(${(i - notes.length / 2) * 4}px, -18px) rotate(${(i % 2 ? 2 : -2)}deg) scale(.8)`;
    });
  }
  // the notes rise on a staggered spring first; only once they're out does the bobbing take over
  let floatT = 0;
  function frame(now) { const dt = Math.min(1 / 20, (now - last) / 1000 || 1 / 60); last = now; t += dt; if (root.classList.contains('afloat')) paint(); raf = open ? requestAnimationFrame(frame) : 0; }
  function setOpen(v) {
    if (open === v) return;
    open = v; root.classList.toggle('open', v); front.setAttribute('aria-expanded', String(v));
    clearTimeout(floatT);
    root.classList.remove('afloat');
    paint();
    if (v) floatT = setTimeout(() => open && root.classList.add('afloat'), 650 + notes.length * 55);
    if (v && !raf && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  if (o.still) { root.style.pointerEvents = 'none'; front.tabIndex = -1; open = true; root.classList.add('open', 'still'); }
  else {
    root.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') setOpen(true); });
    root.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { setOpen(false); mx = my = 0; } });
    root.addEventListener('pointermove', (e) => { const r = root.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - 0.5; my = (e.clientY - r.top) / r.height - 0.5; });
    front.addEventListener('click', () => setOpen(!open));
    notesEl.addEventListener('click', (e) => { const n = e.target.closest('.ff-note'); if (n) { notes.forEach((x) => x.classList.toggle('pinned', x === n && !x.classList.contains('pinned'))); } });
  }
  build();
  return {
    set(p) { o = { ...o, ...p }; build(); },
    replay() { setOpen(true); setTimeout(() => root.isConnected && !root.matches(':hover') && setOpen(false), 2200); },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const folderFloat = {
  id: 'folder-float', name: 'Folder Float', category: 'Media', added: '2026-11-11', ratio: '1 / 1',
  desc: 'A folder whose notes float up out of it on hover, bobbing and leaning toward the pointer, then tuck back in when you leave.',
  about: 'a soft grey folder labelled "Design feedback · 4 notes", with a sheet of paper peeking out. Hovering it tips the front flap open and the notes (white pill-shaped labels like "Logo feels small" and "Love the new hero") float up out of it one after another, each to its own spot with a slight tilt. While out they bob gently on their own rhythms and lean a little toward the pointer; clicking one pins it forward. Leaving tucks them back into the folder.',
  feel: (s) => `Notes spread ${s.spread}× and bob ${s.bob}; the folder colour is ${s.color}. On touch screens, a tap on the folder opens and closes it; the folder front is a button with aria-expanded.`,
  css: `.ff { position: relative; width: 280px; height: 300px; display: flex; align-items: flex-end; justify-content: center; font-family: inherit; }
.ff-notes { position: absolute; left: 50%; bottom: 120px; width: 0; height: 0; z-index: 1; }
.ff-note { position: absolute; left: 0; top: 0; translate: -50% -50%; padding: 7px 12px; border-radius: 999px; white-space: nowrap; font-size: 12.5px; font-weight: 500; color: #1c1c1f; background: #fff;
  box-shadow: 0 6px 16px -6px rgb(0 0 0 / .28), 0 0 0 1px rgb(0 0 0 / .05); cursor: pointer; opacity: 0;
  transition: transform .45s cubic-bezier(.5,0,.5,1) calc((5 - var(--i)) * 30ms), opacity .25s calc((5 - var(--i)) * 30ms + 150ms), box-shadow .2s, scale .2s; }
.ff.open .ff-note { opacity: 1; transition: transform .65s cubic-bezier(.3,1.35,.5,1) calc(var(--i) * 55ms), opacity .25s calc(var(--i) * 55ms), box-shadow .2s, scale .2s; }
.ff.open.afloat .ff-note { transition: transform .3s ease-out, opacity .25s, box-shadow .2s, scale .2s; }
.ff-note.pinned { z-index: 2; scale: 1.08; box-shadow: 0 12px 26px -8px rgb(0 0 0 / .35), 0 0 0 1px rgb(0 0 0 / .06); }
.ff-folder { position: relative; z-index: 2; width: 170px; height: 120px; perspective: 600px; }
.ff-back { position: absolute; inset: 0; border-radius: 8px 14px 14px 14px; background: color-mix(in srgb, var(--ff-c, #c9cdd4) 82%, #000); }
.ff-back::before { content: ''; position: absolute; left: 0; top: -12px; width: 64px; height: 20px; border-radius: 8px 10px 0 0; background: inherit; }
.ff-sheet { position: absolute; left: 14px; right: 14px; top: -10px; height: 70px; border-radius: 6px; background: #fff; box-shadow: 0 1px 3px rgb(0 0 0 / .1); transition: translate .45s cubic-bezier(.3,1.4,.5,1); }
.ff.open .ff-sheet { translate: 0 -14px; }
.ff-front { appearance: none; margin: 0; border: 0; position: absolute; left: -4px; right: -4px; bottom: 0; height: 96px; display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-start; gap: 2px; padding: 12px 14px;
  border-radius: 12px; font: inherit; text-align: left; color: #1c1c1f; background: linear-gradient(to bottom, color-mix(in srgb, var(--ff-c, #c9cdd4) 60%, #fff), var(--ff-c, #c9cdd4)); cursor: pointer;
  transform-origin: bottom center; transition: transform .45s cubic-bezier(.3,1.3,.5,1); box-shadow: 0 -1px 0 rgb(255 255 255 / .6) inset, 0 10px 24px -12px rgb(0 0 0 / .35); }
.ff.open .ff-front { transform: rotateX(-22deg); }
.ff-front:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.ff-front b { font-size: 13px; font-weight: 600; } .ff-front small { font-size: 11px; opacity: .55; }`,
  mount: mountFolderFloat,
  defaults: { label: 'Design feedback', notes: 'Logo feels small, Love the new hero, Try a warmer palette, Tighten the spacing', color: '#c9cdd4', spread: 1, bob: 1 },
  controls: [['spread', 'Spread', 'range', 0.6, 1.4, 0.05, '×'], ['bob', 'Bob', 'range', 0, 2, 0.1, '×'], ['color', 'Folder', 'color'], ['label', 'Label', 'text', 30], ['notes', 'Notes', 'text', 200]],
  props: { notes: 'The notes, comma separated (up to 6).', spread: 'How far the notes float from the folder.', bob: 'How much they bob while out.' },
};

// ---- Liquid Glass Bill -----------------------------------------------------------------------
function mountLiquidGlassBill(host, o) {
  const root = document.createElement('div');
  root.className = 'lgb';
  root.innerHTML = '<i class="lgb-shadow"></i><canvas tabindex="0" role="img" aria-label="A hundred-dollar bill made of liquid glass. Drag it anywhere, or throw it; arrow keys move it."></canvas>';
  host.append(root);
  const shadow = root.firstElementChild, cvs = root.lastElementChild;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = cvs.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  const img = new Image();
  img.crossOrigin = 'anonymous';
  const COLS = 48, ROWS = 30, D = Math.PI / 180;
  let W = 0, H = 0, ar = 1, billAspect = 609 / 377, ready = false, prog = null, loc = {}, tex = null, count = 0;
  let raf = 0, last = 0, t = 0, visible = true;
  // the bill: where it is and how fast it's going (scene units, height = 2), how it's tilted, and its jiggle
  const s = { x: 0, y: 0, vx: 0, vy: 0, rx: 0, ry: 0, rz: 0, vrx: 0, vry: 0, vrz: 0, jig: 0, vjig: 0 };
  let drag = null, hoverX = 0, hoverY = 0, near = false;

  const VERT = `attribute vec2 uv;
uniform mat3 R; uniform vec2 size, shift; uniform float t, bendX, bendY, jig, idle, persp, ar;
varying vec2 v; varying vec3 n;
void main() {
  vec2 q = (uv - 0.5) * size * vec2(1.0, -1.0);
  // the glass flexes against its motion, jiggles after a knock, and drifts in slow waves
  float w1 = sin(q.x * 3.2 - t * 9.0), w2 = sin(q.x * 2.2 + t * 1.4), w3 = sin(q.y * 3.0 - t * 1.1);
  float z = bendY * q.x * q.x + bendX * q.y * q.y + jig * w1 * 0.06 + idle * (w2 * 0.025 + w3 * 0.018);
  float dx = 2.0 * bendY * q.x + jig * cos(q.x * 3.2 - t * 9.0) * 0.192 + idle * cos(q.x * 2.2 + t * 1.4) * 0.055;
  float dy = 2.0 * bendX * q.y + idle * cos(q.y * 3.0 - t * 1.1) * 0.054;
  vec3 p = R * vec3(q, z);
  n = R * vec3(-dx, -dy, 1.0);
  float k = persp / (persp - p.z);
  gl_Position = vec4((p.x * k + shift.x) / ar, p.y * k + shift.y, 0.0, 1.0);
  v = uv;
}`;
  const FRAG = `precision mediump float;
uniform sampler2D img; uniform vec3 light; uniform float glint, prism;
varying vec2 v; varying vec3 n;
void main() {
  vec3 N = normalize(n);
  if (!gl_FrontFacing) N = -N;
  // light bends through the glass where its surface tilts, splitting a little into colour
  vec2 o = N.xy * 0.012;
  vec4 c = texture2D(img, v + o);
  float r = texture2D(img, v + o * (1.0 + prism * 2.5)).r, b = texture2D(img, v + o * (1.0 - prism * 2.5)).b;
  vec3 col = vec3(r, c.g, b);
  // a glint where the surface faces the light, and a cool sheen at grazing angles
  vec3 H = normalize(light + vec3(0.0, 0.0, 1.0));
  float d = max(dot(N, H), 0.0);
  float spec = (pow(d, 70.0) + pow(d, 12.0) * 0.12) * glint;
  float fres = pow(1.0 - abs(N.z), 3.0);
  col += spec + fres * vec3(0.55, 0.65, 0.8) * 0.5;
  gl_FragColor = vec4(min(col, 1.0) * c.a, c.a);
}`;
  function compile(type, src) { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; }
  function setup() {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { prog = null; return; }
    gl.useProgram(prog);
    // a fine grid, so the glass can bend smoothly
    const uv = [], idx = [];
    for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) uv.push(i / COLS, j / ROWS);
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const a = j * (COLS + 1) + i, b = a + 1, c = a + COLS + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    count = idx.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'uv');
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['img', 'R', 'size', 'shift', 't', 'bendX', 'bendY', 'jig', 'idle', 'persp', 'ar', 'light', 'glint', 'prism']) loc[k] = gl.getUniformLocation(prog, k);
    tex = gl.createTexture();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  function upload() {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  }
  // the bill's size in scene units, which depend on how tall the area is
  const bill = () => { const bw = Math.min(o.size / H * 2, ar * 1.8); return [bw, bw / billAspect]; };
  function fit() {
    const r = root.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width; H = r.height; ar = W / H;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr);
    if (gl) gl.viewport(0, 0, cvs.width, cvs.height);
    keepInside(false);
    draw();
  }
  function keepInside(bounce) {
    const [bw, bh] = bill(), mx = Math.max(0, ar - bw / 2 - 0.02), my = Math.max(0, 1 - bh / 2 - 0.02);
    // the edges of the area are walls: it stops there, or bounces off them if thrown
    if (Math.abs(s.x) > mx) { s.x = Math.sign(s.x) * mx; if (bounce && Math.abs(s.vx) > 0.2) { s.vx *= -o.bounce; s.vjig += Math.min(2.5, Math.abs(s.vx) * 0.8); } else s.vx = 0; }
    if (Math.abs(s.y) > my) { s.y = Math.sign(s.y) * my; if (bounce && Math.abs(s.vy) > 0.2) { s.vy *= -o.bounce; s.vjig += Math.min(2.5, Math.abs(s.vy) * 0.8); } else s.vy = 0; }
  }
  function rotation(rx, ry, rz) {
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    // roll, then turn about the vertical axis, then tip about the horizontal one (column-major for WebGL)
    const m = [cy * cz, sx * sy * cz + cx * sz, -cx * sy * cz + sx * sz, -cy * sz, -sx * sy * sz + cx * cz, cx * sy * sz + sx * cz, sy, -sx * cy, cx * cy];
    return new Float32Array(m);
  }
  function draw() {
    if (!ready || !gl || !prog || !W) return;
    const [bw, bh] = bill();
    const lean = near && !drag ? 1 : 0;
    const rx = (s.rx - hoverY * o.lean * lean) * D, ry = (s.ry + hoverX * o.lean * lean) * D, rz = s.rz * D;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1i(loc.img, 0);
    gl.uniformMatrix3fv(loc.R, false, rotation(rx, ry, rz));
    gl.uniform2f(loc.size, bw, bh);
    const float = reduce || drag ? 0 : Math.sin(t * 0.9) * 0.012 * o.liquid;
    gl.uniform2f(loc.shift, s.x, s.y + float);
    gl.uniform1f(loc.t, t);
    // it bends against the way it's moving, more the faster it goes
    const bend = (v) => Math.max(-0.35, Math.min(0.35, v * o.flex * 0.09));
    gl.uniform1f(loc.bendX, bend(s.vy)); gl.uniform1f(loc.bendY, bend(-s.vx));
    gl.uniform1f(loc.jig, s.jig * o.flex); gl.uniform1f(loc.idle, reduce ? 0 : o.liquid);
    gl.uniform1f(loc.persp, 3.2); gl.uniform1f(loc.ar, ar);
    // the light sits up and to the left
    const l = Math.hypot(-0.45, 0.6, 1);
    gl.uniform3f(loc.light, -0.45 / l, 0.6 / l, 1 / l);
    gl.uniform1f(loc.glint, o.glint); gl.uniform1f(loc.prism, o.prism);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    // a soft contact shadow, further away and fainter while it's lifted
    const lift = drag ? 1 : 0;
    shadow.hidden = !o.shadow;
    const sx = (s.x / ar + 1) / 2 * W, sy = (1 - (s.y - bh / 2) ) / 2 * H, face = Math.abs(Math.cos(ry)) * Math.abs(Math.cos(rx));
    shadow.style.width = `${(bw / 2 / ar * W * 0.9 * (0.3 + 0.7 * face)).toFixed(1)}px`;
    shadow.style.transform = `translate(${(sx + lift * 10).toFixed(1)}px, ${(sy + 6 + lift * 16).toFixed(1)}px) translate(-50%, -50%)`;
    shadow.style.opacity = String((0.55 - lift * 0.25) * face);
  }
  function step(dt) {
    t += reduce ? 0 : dt;
    if (!drag) {
      // thrown, it glides and slows; the walls bounce it back
      const f = Math.exp(-dt * (1.5 + (1 - o.glide) * 8));
      s.vx *= f; s.vy *= f;
      s.x += s.vx * dt; s.y += s.vy * dt;
      keepInside(true);
    }
    // it tips up into the air it moves through, like paper carried along, and rolls a little with the turn
    const tilt = o.tilt, k = 160, c = 2 * Math.sqrt(k) * 0.55;
    const ty = Math.max(-45, Math.min(45, s.vx * 14 * tilt)), tx = Math.max(-40, Math.min(40, -s.vy * 14 * tilt)), tz = Math.max(-18, Math.min(18, -s.vx * 4 * tilt));
    s.vry += (-k * (s.ry - ty) - c * s.vry) * dt; s.ry += s.vry * dt;
    s.vrx += (-k * (s.rx - tx) - c * s.vrx) * dt; s.rx += s.vrx * dt;
    s.vrz += (-k * (s.rz - tz) - c * s.vrz) * dt; s.rz += s.vrz * dt;
    s.vjig += (-260 * s.jig - 7 * s.vjig) * dt; s.jig += s.vjig * dt;
  }
  function frame(now) {
    const dt = Math.min(1 / 30, (now - last) / 1000 || 1 / 60);
    last = now;
    step(dt);
    draw();
    const moving = drag || Math.hypot(s.vx, s.vy) > 0.005 || Math.abs(s.vry) + Math.abs(s.vrx) + Math.abs(s.vrz) > 0.05 || Math.abs(s.ry) + Math.abs(s.rx) + Math.abs(s.rz) > 0.05 || Math.abs(s.jig) + Math.abs(s.vjig) > 0.002;
    raf = visible && (moving || !reduce || near) ? requestAnimationFrame(frame) : 0;
  }
  const run = () => { if (!raf && ready && !o.still && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  // pointer to scene units, and whether it's over the bill (its unturned outline, which is close enough)
  function world(e) { const r = cvs.getBoundingClientRect(); return [((e.clientX - r.left) / r.width * 2 - 1) * ar, 1 - (e.clientY - r.top) / r.height * 2]; }
  function over(wx, wy) { const [bw, bh] = bill(); return Math.abs(wx - s.x) < bw / 2 * 0.96 && Math.abs(wy - s.y) < bh / 2 * 0.92; }
  function down(e) {
    const [wx, wy] = world(e);
    if (!over(wx, wy)) return;
    e.preventDefault();
    cvs.setPointerCapture(e.pointerId);
    drag = { dx: s.x - wx, dy: s.y - wy, lx: s.x, ly: s.y, lt: e.timeStamp };
    s.vx = s.vy = 0;
    root.classList.add('held');
    run();
  }
  function move(e) {
    const [wx, wy] = world(e), [bw, bh] = bill();
    near = Math.abs(wx - s.x) < bw && Math.abs(wy - s.y) < bh;
    hoverX = Math.max(-1, Math.min(1, (wx - s.x) / bw)); hoverY = Math.max(-1, Math.min(-1 * -1, (s.y - wy) / bh));
    root.classList.toggle('over', over(wx, wy));
    if (drag) {
      // it follows the hand exactly; its speed is what tilts and bends it
      s.x = wx + drag.dx; s.y = wy + drag.dy;
      keepInside(false);
      const dt = Math.max(1, e.timeStamp - drag.lt) / 1000;
      s.vx = s.vx * 0.5 + ((s.x - drag.lx) / dt) * 0.5; s.vy = s.vy * 0.5 + ((s.y - drag.ly) / dt) * 0.5;
      drag.lx = s.x; drag.ly = s.y; drag.lt = e.timeStamp;
    }
    run();
  }
  function up(e) {
    if (!drag) return;
    // a throw carries on; a still release just sets it down
    if (e && e.timeStamp - drag.lt > 80) s.vx = s.vy = 0;
    s.vx *= o.throw; s.vy *= o.throw;
    s.vjig += Math.min(2, Math.hypot(s.vx, s.vy) * 0.6 + 0.4);
    drag = null;
    root.classList.remove('held');
    run();
  }
  function key(e) {
    const push = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!push) return;
    e.preventDefault();
    s.vx += push[0] * (e.shiftKey ? 2.4 : 0.8); s.vy += push[1] * (e.shiftKey ? 2.4 : 0.8);
    run();
  }
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) run(); });
  const ro = new ResizeObserver(fit);
  ro.observe(root);
  if (o.still) { root.style.pointerEvents = 'none'; cvs.tabIndex = -1; s.ry = -14; s.rx = 8; s.rz = 3; }
  else {
    cvs.addEventListener('pointerdown', down); cvs.addEventListener('pointermove', move);
    cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', up);
    cvs.addEventListener('pointerleave', () => { near = false; run(); });
    cvs.addEventListener('keydown', key);
    io.observe(root);
  }
  if (gl) setup();
  img.onload = () => {
    billAspect = img.naturalWidth / img.naturalHeight;
    ready = true;
    if (prog) upload();
    if (o.still) t = 1.3;
    fit(); run();
  };
  img.src = o.image;
  return {
    set(p) { const newImg = p.image && p.image !== o.image; o = { ...o, ...p }; if (newImg) { ready = false; img.src = o.image; } fit(); run(); },
    // tosses it across the area so it glides, tilts and bounces off a wall
    replay() { s.vx = (s.x > 0 ? -1 : 1) * 3.2; s.vy = 0.9; s.vjig += 1; run(); },
    destroy() { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); gl?.getExtension('WEBGL_lose_context')?.loseContext(); root.remove(); },
  };
}

export const liquidGlassBill = {
  id: 'liquid-glass-bill', name: 'Liquid Glass Bill', category: 'Effects', added: '2026-11-12', ratio: '4 / 3', fills: true,
  desc: 'A hundred-dollar bill made of thick liquid glass, with nothing around it. Pick it up and move it anywhere, or throw it: it tips and flexes in the air like a real bill and glides to a stop.',
  about: 'a thick slab of clear, icy glass shaped like a $100 bill (Franklin\'s portrait and the engraving raised in the glass), with no card or background around it: just the bill, drawn in WebGL as a finely subdivided 3D surface over a transparent area that fills its container. You pick it up by the bill itself and it follows your hand exactly, staying wherever you put it. While it moves it tips up into the air it travels through and rolls slightly, like a real bill carried along, and the glass bends against its motion; let go mid-move and it glides on with your throw, slowing down and bouncing softly off the edges of the area, then jiggles and settles flat. A glint slides across it as it tilts, a cool sheen lights its edges at grazing angles, light splits a little into colours where it bends, a soft contact shadow lifts away while you hold it, and at rest it drifts in slow liquid waves and leans slightly toward the pointer.',
  feel: (s) => `The bill is ${s.size}px wide. Tilt ${s.tilt}× sets how much it tips with its speed; flex ${s.flex} how much the glass bends and jiggles; a throw keeps ${Math.round(s.throw * 100)}% of the hand's speed and glides ${s.glide < 0.5 ? 'a short way' : 'a long way'}; walls bounce it back at ${s.bounce}. Liquid ${s.liquid}, glint ${s.glint}, prism ${s.prism}, lean ${s.lean}°, shadow ${s.shadow ? 'on' : 'off'}. Arrow keys nudge it (Shift for a shove). It pauses offscreen.`,
  css: `.lgb { position: absolute; inset: 0; overflow: hidden; background: transparent; user-select: none; -webkit-user-select: none; }
.lgb canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; background: transparent; outline: none; touch-action: none; }
.lgb.over canvas { cursor: grab; } .lgb.held canvas { cursor: grabbing; }
.lgb canvas:focus-visible { box-shadow: inset 0 0 0 2px currentColor; }
.lgb-shadow { position: absolute; left: 0; top: 0; height: 22px; border-radius: 50%; background: radial-gradient(closest-side, rgb(0 0 0 / .32), transparent); filter: blur(5px); pointer-events: none; }
.lgb-shadow[hidden] { display: none; }`,
  mount: mountLiquidGlassBill,
  absolute: ['image'],
  defaults: { image: 'portfolio/media/glass-bill-3d.png', size: 340, tilt: 1, flex: 1, throw: 1, glide: 0.6, bounce: 0.45, liquid: 1, glint: 1, prism: 0.3, lean: 6, shadow: true },
  controls: [
    ['size', 'Bill Size', 'range', 160, 560, 4, 'px'], ['tilt', 'Tilt In Motion', 'range', 0, 2.5, 0.05, '×'], ['flex', 'Jelly', 'range', 0, 2.5, 0.05, '×'],
    ['throw', 'Throw', 'range', 0, 1.5, 0.05, '×'], ['glide', 'Glide', 'range', 0, 1, 0.05], ['bounce', 'Wall Bounce', 'range', 0, 0.9, 0.05],
    ['liquid', 'Liquid', 'range', 0, 2.5, 0.05, '×'], ['glint', 'Glint', 'range', 0, 2, 0.05], ['prism', 'Prism', 'range', 0, 1.5, 0.05], ['lean', 'Hover Lean', 'range', 0, 20, 1, '°'],
    ['shadow', 'Shadow', 'toggle'], ['image', 'Image URL', 'text', 300],
  ],
  props: { image: 'A cut-out (transparent) picture of the glass bill; it must allow cross-origin use, since it is drawn with WebGL.', size: 'The bill\'s width in px.', tilt: 'How much it tips up into the air while it moves.', flex: 'How much the glass bends and jiggles with its motion.', throw: 'How much of your hand\'s speed it keeps when you let go mid-move.', glide: 'How far a throw glides before it stops, 0 to 1.', bounce: 'How much it bounces off the edges of its area.', liquid: 'Slow liquid waves while it rests.', glint: 'Strength of the moving glint and edge sheen.', prism: 'How much light splits into colours where it bends.', lean: 'How far it leans toward the pointer at rest.', shadow: 'A soft contact shadow under it.' },
  words: [[/calm|still|solid|stiff/, { flex: 0.3, liquid: 0.3, tilt: 0.5 }], [/jelly|wobbl|bouncy|liquid|melt/, { flex: 2, liquid: 1.8 }], [/prism|rainbow|chroma/, { prism: 1.1 }], [/no shadow/, { shadow: false }], [/big(ger)?/, { size: 460 }], [/small(er)?/, { size: 240 }]],
};

export const MEDIA = [refineFrame, flipCard, tearTicket, paperCrumple, shredder, gradientAscii, folderFloat, liquidGlassBill];
