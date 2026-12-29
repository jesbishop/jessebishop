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
  let letterImg = null;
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
    // a photo of a real letter, when one is given, is used as the sheet instead of the drawn one
    if (o.image) {
      if (letterImg?.dataset.src !== o.image) {
        letterImg = new Image(); letterImg.crossOrigin = 'anonymous'; letterImg.dataset.src = o.image;
        letterImg.onload = () => { sheet = paper(); draw(); };
        letterImg.src = o.image;
      }
      if (letterImg.complete && letterImg.naturalWidth) { g.drawImage(letterImg, 0, 0, PW, PH); return c; }
    }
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

// the same crumple, with a photographed old handwritten letter as the sheet
export const letterCrumple = {
  ...paperCrumple,
  id: 'letter-crumple', name: 'Letter Crumple', added: '2026-12-13',
  desc: 'An old handwritten letter, cut out of its photo, that crumples into a paper ball while you hold it and smooths back out keeping its creases.',
  about: 'an old, yellowed sheet of handwritten paper from a vintage photograph, covered edge to edge in dense slanted cursive, already a little crinkled down its right side, cut out with no background. Press and hold and it crumples: the sheet is a mesh of small facets that fold in and out of place and draw together into a ball, each facet shaded by how it faces the light, with a shadow tightening underneath. While holding you can drag the ball around. Letting go, it slowly opens back up and drifts home, keeping a few creases.',
  absolute: ['image'],
  defaults: { ...paperCrumple.defaults, image: 'portfolio/media/old-letter.webp', hint: '' },
  controls: [['speed', 'Crumple Speed', 'range', 0.2, 1.5, 0.05, '×'], ['memory', 'Crease Memory', 'range', 0, 1, 0.05], ['image', 'Letter Image URL', 'text', 300], ['hint', 'Hint', 'text', 30]],
  props: { ...paperCrumple.props, image: 'The picture of the letter used as the sheet.' },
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

// ---- Media Cube -----------------------------------------------------------------------------
function mountMediaCube(host, o) {
  const root = document.createElement('div');
  root.className = 'mcube';
  root.tabIndex = 0;
  root.innerHTML = '<div class="mcube-view"><div class="mcube-spin"></div></div>';
  host.append(root);
  const view = root.firstElementChild, spin = view.firstElementChild;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // faces: [key, normal, right (u), down (v), css transform of a cubie face]
  const FACES = [
    ['front', [0, 0, 1], [1, 0, 0], [0, 1, 0], ''],
    ['right', [1, 0, 0], [0, 0, -1], [0, 1, 0], 'rotateY(90deg)'],
    ['back', [0, 0, -1], [-1, 0, 0], [0, 1, 0], 'rotateY(180deg)'],
    ['left', [-1, 0, 0], [0, 0, 1], [0, 1, 0], 'rotateY(-90deg)'],
    ['top', [0, -1, 0], [1, 0, 0], [0, 0, 1], 'rotateX(90deg)'],
    ['bottom', [0, 1, 0], [1, 0, 0], [0, 0, -1], 'rotateX(-90deg)'],
  ];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const app = (A, p) => A.map((r) => r[0] * p[0] + r[1] * p[1] + r[2] * p[2]);
  // rotation about an axis, in CSS's own sense (y points down)
  function rot(axis, deg) {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    if (axis === 0) return [[1, 0, 0], [0, c, -s], [0, s, c]];
    if (axis === 1) return [[c, 0, s], [0, 1, 0], [-s, 0, c]];
    return [[c, -s, 0], [s, c, 0], [0, 0, 1]];
  }
  const I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  let cubies = [], sources = {}, raf = 0, last = 0, angle = 0, turn = null, drag = null, queue = [], history = [], S = 80;

  const isVideo = (url) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url || '') || /#video$/.test(url || '');
  function source(key) {
    const url = o.media ? o[key] : '';
    const old = sources[key];
    if (old && old.url === url) return old;
    if (old?.video) { old.video.pause(); old.video.removeAttribute('src'); old.video.load(); }
    const src = { url, video: null };
    if (url && isVideo(url)) {
      const v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.preload = 'auto';
      v.src = url;
      v.play().catch(() => {});
      src.video = v;
    }
    return (sources[key] = src);
  }
  function build() {
    S = o.size / 3;
    root.style.setProperty('--mc-s', `${S}px`);
    root.style.setProperty('--mc-gap', `${o.gap}px`);
    root.style.setProperty('--mc-r', `${o.radius}%`);
    root.style.setProperty('--mc-edge', o.edge);
    root.style.setProperty('--mc-tilt', `${o.tilt}deg`);
    view.style.width = view.style.height = `${o.size}px`;
    FACES.forEach(([key]) => source(key));
    spin.replaceChildren();
    cubies = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      if (!x && !y && !z) continue;
      const el = document.createElement('div');
      el.className = 'mcube-cubie';
      const p = [x, y, z], stickers = [];
      FACES.forEach(([key, n, u, v, tf], fi) => {
        const f = document.createElement('div');
        f.className = 'mcube-face';
        f.dataset.n = String(fi);
        f.style.transform = `${tf} translateZ(${S / 2}px)`;
        if (dot(p, n) === 1) {
          // each sticker keeps its own slice of its face's picture wherever the turns take it
          const col = dot(p, u) + 1, row = dot(p, v) + 1, st = document.createElement('i');
          st.className = 'mcube-sticker';
          st.dataset.key = key;
          const src = sources[key];
          if (src.video) {
            const c = document.createElement('canvas');
            c.width = c.height = 96;
            st.append(c);
            stickers.push({ key, col, row, ctx: c.getContext('2d') });
          } else if (src.url) {
            st.style.backgroundImage = `url("${src.url}")`;
            st.style.backgroundPosition = `${col * 50}% ${row * 50}%`;
          }
          f.append(st);
        } else f.classList.add('inner');
        el.append(f);
      });
      spin.append(el);
      cubies.push({ el, p, R: I, stickers });
    }
    cubies.forEach((c) => place(c));
  }
  function matrix(R, p) {
    const t = p.map((v) => v * S);
    return `matrix3d(${R[0][0]},${R[1][0]},${R[2][0]},0,${R[0][1]},${R[1][1]},${R[2][1]},0,${R[0][2]},${R[1][2]},${R[2][2]},0,${t[0]},${t[1]},${t[2]},1)`;
  }
  function place(c, Q) {
    c.el.style.transform = Q ? matrix(mul(Q, c.R), app(Q, c.p)) : matrix(c.R, c.p);
  }
  // draw each video sticker's slice: the video is cropped to a square, then cut into a 3×3 grid
  function paintVideos() {
    cubies.forEach((c) => c.stickers.forEach((s) => {
      const v = sources[s.key]?.video;
      if (!v || v.readyState < 2) return;
      const side = Math.min(v.videoWidth, v.videoHeight), cell = side / 3;
      const ox = (v.videoWidth - side) / 2, oy = (v.videoHeight - side) / 2;
      s.ctx.drawImage(v, ox + s.col * cell, oy + s.row * cell, cell, cell, 0, 0, 96, 96);
    }));
  }
  // turning a layer: settle eases from where the hand left it to the nearest quarter turn
  function startTurn(move) {
    const members = cubies.filter((c) => c.p[move.axis] === move.layer);
    turn = { ...move, members, from: move.from ?? 0, to: move.to ?? 90 * move.dir, t: 0, dur: o.turnTime };
  }
  const ease = (t) => { const c = o.snap * 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  function commit(members, axis, deg) {
    const Qr = rot(axis, deg).map((r) => r.map(Math.round));
    members.forEach((c) => { c.R = mul(Qr, c.R).map((r) => r.map(Math.round)); c.p = app(Qr, c.p).map(Math.round); place(c); });
  }
  function step(dt) {
    if (!turn && !drag && queue.length) startTurn(queue.shift());
    if (!turn) return;
    turn.t = Math.min(1, turn.t + dt / turn.dur);
    const deg = turn.from + (turn.to - turn.from) * (turn.t < 1 ? ease(turn.t) : 1);
    if (turn.t < 1) { const Q = rot(turn.axis, deg); turn.members.forEach((c) => place(c, Q)); return; }
    commit(turn.members, turn.axis, turn.to);
    if (turn.to && !turn.undo) history.push({ axis: turn.axis, layer: turn.layer, dir: Math.sign(turn.to) * (Math.abs(turn.to) % 360 === 180 ? 2 : 1) });
    turn = null;
  }
  // the view: rotateX(-tilt) then rotateY(angle), so a world vector reaches the screen as Rx·Ry·v
  const viewOf = () => mul(rot(0, -o.tilt), rot(1, angle));
  function down(e) {
    const face = e.target.closest('.mcube-face');
    if (!face || turn) { grabSpin(e); return; }
    const c = cubies.find((x) => x.el === face.parentElement);
    const n = app(c.R, FACES[+face.dataset.n][1]), pt = c.p.map((v, i) => v + n[i] * 0.5);
    drag = { c, n, pt, x: e.clientX, y: e.clientY, axis: -1, deg: 0, V: viewOf() };
    root.setPointerCapture(e.pointerId);
  }
  function grabSpin(e) { drag = { spinOnly: true, x: e.clientX, a: angle }; root.setPointerCapture(e.pointerId); }
  function move(e) {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (drag.spinOnly) { angle = drag.a + dx * 0.5; return; }
    if (drag.axis < 0) {
      if (Math.hypot(dx, dy) < 6) return;
      // of the two layers through this sticker, take the one whose motion best follows the hand
      let best = null;
      [0, 1, 2].forEach((axis) => {
        if (Math.abs(drag.n[axis]) > 0.5) return;
        const moved = app(rot(axis, 10), drag.pt), m = app(drag.V, moved.map((v, i) => v - drag.pt[i]));
        const len = Math.hypot(m[0], m[1]) || 1, score = (m[0] * dx + m[1] * dy) / len / Math.hypot(dx, dy);
        if (!best || Math.abs(score) > Math.abs(best.score)) best = { axis, score, len, dir: [m[0] / len, m[1] / len] };
      });
      drag.axis = best.axis; drag.dirv = best.dir; drag.len = best.len; drag.layer = drag.c.p[best.axis];
      drag.members = cubies.filter((c) => c.p[drag.axis] === drag.layer);
    }
    // degrees per pixel along the screen direction the layer turns
    drag.deg = (dx * drag.dirv[0] + dy * drag.dirv[1]) * 10 / (drag.len * S);
    const Q = rot(drag.axis, drag.deg);
    drag.members.forEach((c) => place(c, Q));
  }
  function up() {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.spinOnly || d.axis < 0) return;
    const to = Math.round(d.deg / 90) * 90;
    turn = { axis: d.axis, layer: d.layer, members: d.members, from: d.deg, to, t: 0, dur: o.turnTime * 0.8 };
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 1 / 60);
    last = now;
    // it keeps turning on its own, except while you hold it
    if (!drag && !reduce) angle += dt * o.spin * 36;
    spin.style.transform = `rotateX(${-o.tilt}deg) rotateY(${angle.toFixed(2)}deg)`;
    step(dt);
    paintVideos();
    raf = requestAnimationFrame(frame);
  }
  build();
  if (o.still) {
    angle = 35;
    spin.style.transform = `rotateX(${-o.tilt}deg) rotateY(${angle}deg)`;
    const Q = rot(1, 28);
    cubies.filter((c) => c.p[1] === -1).forEach((c) => place(c, Q));
    root.tabIndex = -1;
    const once = () => { paintVideos(); };
    Object.values(sources).forEach((s) => s.video?.addEventListener('loadeddata', once, { once: true }));
  } else {
    root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move);
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    root.setAttribute('aria-label', 'A puzzle cube of pictures. Drag a sticker to twist its layer, or drag around it to turn the cube. Drop a video or picture on a side, or double-click it, to put your own on it.');
    // your own videos and pictures: drop a file on a side, or double-click a side to pick one
    const useFile = (file, key) => {
      if (!file || !/^(video|image)\//.test(file.type)) return;
      const url = URL.createObjectURL(file) + (file.type.startsWith('video') ? '#video' : '');
      o = { ...o, media: true, [key]: url }; turn = null; queue = []; history = []; build();
    };
    const keyAt = (e) => e.target.closest?.('.mcube-sticker')?.dataset.key || 'front';
    root.addEventListener('dragover', (e) => { e.preventDefault(); root.classList.add('is-drop'); });
    root.addEventListener('dragleave', () => root.classList.remove('is-drop'));
    root.addEventListener('drop', (e) => { e.preventDefault(); root.classList.remove('is-drop'); useFile(e.dataTransfer.files[0], keyAt(e)); });
    root.addEventListener('dblclick', (e) => {
      const key = keyAt(e), pick = Object.assign(document.createElement('input'), { type: 'file', accept: 'video/*,image/*' });
      pick.onchange = () => useFile(pick.files[0], key); pick.click();
    });
    if (reduce) angle = 35;
    last = performance.now(); raf = requestAnimationFrame(frame);
  }
  return {
    set(p) {
      const re = ['size', 'media', 'front', 'right', 'back', 'left', 'top', 'bottom'].some((k) => k in p && p[k] !== o[k]);
      o = { ...o, ...p };
      if (re) { turn = null; queue = []; history = []; build(); }
      else { root.style.setProperty('--mc-gap', `${o.gap}px`); root.style.setProperty('--mc-r', `${o.radius}%`); root.style.setProperty('--mc-edge', o.edge); }
    },
    // replay untwists everything you did, move by move
    replay() { queue = history.reverse().flatMap((m) => Array.from({ length: Math.abs(m.dir) }, () => ({ axis: m.axis, layer: m.layer, dir: -Math.sign(m.dir), undo: true }))); history = []; },
    destroy() { cancelAnimationFrame(raf); Object.values(sources).forEach((s) => s.video?.pause()); root.remove(); },
  };
}

const CUBE_FACES = { front: 'portfolio/videos/brand-dome-clip.mp4', right: 'https://picsum.photos/id/1015/600/600', back: 'https://picsum.photos/id/1025/600/600', left: 'https://picsum.photos/id/1043/600/600', top: 'https://picsum.photos/id/1069/600/600', bottom: 'https://picsum.photos/id/1084/600/600' };
export const mediaCube = {
  id: 'media-cube', name: 'Media Cube', category: 'Media', added: '2026-12-13', ratio: '1 / 1',
  desc: 'A puzzle cube with a picture or video on each side. It turns slowly on its own; drag a sticker to twist its layer like a real cube.',
  about: 'a 3×3 puzzle cube made of dark cubies with woven, rounded edges. Each of its six sides shows one picture or video, cut across its nine stickers. At rest the whole cube turns slowly in a circle, tipped toward you. Drag a sticker and its row or column twists with your hand, like a real cube; let go and it snaps to the nearest quarter turn, so the pictures get scrambled across the sides. Drag outside the cube to turn it. It stops spinning while you hold it and carries on when you let go. Replay untwists it back to solved.',
  feel: (s) => `${s.size}px across, tipped ${s.tilt}° and turning at ${s.spin}× speed. Each twist takes ${s.turnTime}s with snap ${s.snap}. ${s.media ? 'Each side shows its picture or video (a URL ending in .mp4, .webm or .mov plays as a muted looping video).' : 'Plain charcoal stickers, no media.'} Drag a sticker to twist its layer; it snaps to the nearest quarter turn.`,
  css: `.mcube { display: grid; place-items: center; perspective: 1100px; outline: none; touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
.mcube:active { cursor: grabbing; }
.mcube-view { position: relative; transform-style: preserve-3d; }
.mcube-spin { position: absolute; left: 50%; top: 50%; width: 0; height: 0; transform-style: preserve-3d; will-change: transform; }
.mcube-cubie { position: absolute; left: calc(var(--mc-s) / -2); top: calc(var(--mc-s) / -2); width: var(--mc-s); height: var(--mc-s); transform-style: preserve-3d; }
.mcube-face { position: absolute; inset: calc(var(--mc-gap) / 2); border-radius: var(--mc-r); box-sizing: border-box; backface-visibility: hidden; -webkit-backface-visibility: hidden;
  background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--mc-edge) 55%, #000) 0 1px, var(--mc-edge) 1px 2.4px);
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / .55), inset 0 0 6px rgb(0 0 0 / .6); }
.mcube-face.inner { background: #0c0c0c; }
.mcube-sticker { position: absolute; inset: 9%; border-radius: calc(var(--mc-r) * .8); overflow: hidden; background: #2b2b2b center / 300% 300% no-repeat;
  box-shadow: 0 0 0 1px rgb(0 0 0 / .7), inset 0 0 0 1px rgb(255 255 255 / .06), inset 0 -6px 14px rgb(0 0 0 / .35); }
.mcube-sticker::after { content: ""; position: absolute; inset: 0; background: linear-gradient(150deg, rgb(255 255 255 / .14), transparent 45%); pointer-events: none; }
.mcube-sticker canvas { width: 100%; height: 100%; display: block; }
.is-drop .mcube-view { outline: 2px dashed rgb(255 255 255 / .5); outline-offset: 10px; border-radius: 12px; }`,
  mount: mountMediaCube,
  absolute: ['front', 'right', 'back', 'left', 'top', 'bottom'],
  defaults: { size: 150, tilt: 24, spin: 0.6, turnTime: 0.32, snap: 0.3, gap: 2, radius: 14, edge: '#3a2c22', media: true, ...CUBE_FACES },
  controls: [
    ['size', 'Size', 'range', 90, 300, 2, 'px'], ['tilt', 'Tilt', 'range', 0, 45, 1, '°'], ['spin', 'Spin', 'range', 0, 3, 0.05, '×'],
    ['turnTime', 'Twist Time', 'range', 0.15, 1.2, 0.01, 's'], ['snap', 'Snap', 'range', 0, 1, 0.05], ['gap', 'Gap', 'range', 0, 8, 0.5, 'px'], ['radius', 'Rounding', 'range', 0, 30, 1, '%'],
    ['media', 'Show Media', 'toggle'], ['edge', 'Edge Colour', 'color'],
    ['front', 'Front', 'text', 300], ['right', 'Right', 'text', 300], ['back', 'Back', 'text', 300], ['left', 'Left', 'text', 300], ['top', 'Top', 'text', 300], ['bottom', 'Bottom', 'text', 300],
  ],
  props: { size: 'The cube\'s width in px.', tilt: 'How far it tips toward you.', spin: 'How fast it turns on its own; 0 stops it.', turnTime: 'How long one layer twist takes.', snap: 'How much a twist overshoots before it settles.', media: 'Show the pictures and videos; off gives plain charcoal stickers.', edge: 'Colour of the woven cubie edges.', front: 'Picture or video URL for the front (.mp4, .webm or .mov plays as video).', right: 'Picture or video URL for the right side.', back: 'Picture or video URL for the back.', left: 'Picture or video URL for the left side.', top: 'Picture or video URL for the top.', bottom: 'Picture or video URL for the bottom.' },
};

// ---- Quilt Cursor ---------------------------------------------------------------------------
function mountQuiltCursor(host, o) {
  const root = document.createElement('div');
  root.className = 'qcur';
  root.innerHTML = '<div class="qcur-pin" aria-hidden="true"><img alt="" draggable="false"></div>';
  host.append(root);
  const pin = root.querySelector('.qcur-pin'), img = pin.firstElementChild;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // the tip of the arrow, as a share of the picture's size
  const TIP = [0.016, 0.015];
  let hand = false; // over something clickable or pressed, a cursor with a hoverImage swaps to it
  let x = 0, y = 0, tx = 0, ty = 0, vx = 0, lean = 0, press = 0, pressT = 0, grow = 0, growT = 0, shown = false, raf = 0, last = 0;
  const scope = () => (o.page ? window : root);
  function style() {
    const useHand = hand && o.hoverImage;
    const src = useHand ? o.hoverImage : o.image;
    if (img.getAttribute('src') !== src) img.src = src;
    const tip = (useHand ? o.hoverTip : o.tip) || TIP;
    pin.style.width = `${o.size}px`;
    pin.style.setProperty('--qc-tip-x', `${tip[0] * 100}%`); pin.style.setProperty('--qc-tip-y', `${tip[1] * 100}%`);
    pin.style.filter = o.hue || o.saturation !== undefined ? `hue-rotate(${o.hue || 0}deg) saturate(${o.saturation ?? 1})` : '';
    pin.classList.toggle('shadow', o.shadow); pin.classList.toggle('halo', !!o.halo);
    pin.style.position = o.page ? 'fixed' : 'absolute';
    // across the whole page it lives on the body, so no clipped or transformed box can hide it
    (o.page && !o.still ? document.body : root).append(pin);
    root.classList.toggle('page', o.page);
    if (!o.still) document.documentElement.classList.toggle('qcur-page', !!o.page);
  }
  function where(e) {
    if (o.page) return [e.clientX, e.clientY];
    const r = root.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  function move(e) {
    [tx, ty] = where(e);
    if (!shown) { x = tx; y = ty; shown = true; pin.classList.add('on'); }
    growT = e.target.closest?.('a, button, [role="button"], input, label, select, textarea') ? 1 : 0;
    swap();
    run();
  }
  // inside its own area it rests in the middle when the pointer is away
  function home() { const r = root.getBoundingClientRect(); tx = r.width / 2; ty = r.height / 2; growT = 0; }
  const out = () => { if (o.page) { shown = false; pin.classList.remove('on'); return; } home(); run(); };
  const swap = () => { const h = !!(growT || pressT); if (h !== hand) { hand = h; if (o.hoverImage) style(); } };
  const down = () => { pressT = 1; swap(); run(); }, up = () => { pressT = 0; swap(); run(); };
  function paint() {
    const s = (1 + grow * o.hoverGrow) * (1 - press * o.squish);
    pin.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${lean.toFixed(2)}deg) scale(${s.toFixed(3)})`;
  }
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 1 / 60);
    last = now;
    // the arrow trails the pointer a little and leans into its movement
    const k = reduce ? 1 : 1 - Math.exp(-dt * (60 - o.lag * 52));
    const nx = x + (tx - x) * k;
    vx += ((nx - x) / dt - vx) * Math.min(1, dt * 12);
    x = nx; y += (ty - y) * k;
    const want = reduce ? 0 : Math.max(-1, Math.min(1, vx / 1400)) * o.lean;
    lean += (want - lean) * Math.min(1, dt * 10);
    press += (pressT - press) * Math.min(1, dt * 22);
    grow += (growT - grow) * Math.min(1, dt * 12);
    paint();
    const busy = Math.abs(tx - x) + Math.abs(ty - y) > 0.2 || Math.abs(lean - want) > 0.05 || Math.abs(press - pressT) > 0.01 || Math.abs(grow - growT) > 0.01;
    raf = busy ? requestAnimationFrame(tick) : 0;
  }
  function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  let bound = null;
  function bind() {
    if (bound) { bound.removeEventListener('pointermove', move); bound.removeEventListener('pointerdown', down); bound.removeEventListener('pointerup', up); (bound === window ? document.documentElement : bound).removeEventListener('pointerleave', out); }
    bound = scope();
    bound.addEventListener('pointermove', move); bound.addEventListener('pointerdown', down); bound.addEventListener('pointerup', up);
    (bound === window ? document.documentElement : bound).addEventListener('pointerleave', out);
  }
  style();
  home(); x = tx; y = ty;
  if (!o.page) { shown = true; pin.classList.add('on'); }
  paint();
  if (!o.still) { bind(); requestAnimationFrame(() => { if (!shown || o.page) return; home(); x = tx; y = ty; paint(); }); }
  return {
    set(p) { const rebind = 'page' in p && p.page !== o.page; o = { ...o, ...p }; style(); if (rebind && !o.still) bind(); paint(); },
    replay() { pressT = 1; run(); setTimeout(() => { pressT = 0; run(); }, 160); },
    destroy() { cancelAnimationFrame(raf); if (bound) { bound.removeEventListener('pointermove', move); bound.removeEventListener('pointerdown', down); bound.removeEventListener('pointerup', up); } if (o.page && !o.still) document.documentElement.classList.remove('qcur-page'); pin.remove(); root.remove(); },
  };
}

export const quiltCursor = {
  id: 'quilt-cursor', name: 'Quilt Cursor', category: 'Effects', added: '2026-12-13', ratio: '4 / 3', fills: true,
  desc: 'A custom cursor cut from a patchwork quilt. It trails the pointer, leans into your movement, grows over links and buttons and squishes when you click.',
  about: 'a pointer arrow made of hand-dyed patchwork fabric (stripes, chevrons, dots and spirals in reds, blues, greens and oranges), cut out with no background, that replaces the system cursor. It follows the pointer with a slight trail, tips over in the direction you move, swells a little over anything clickable, and squishes down when you press. It can cover just its own area or the whole page.',
  feel: (s) => `${s.size}px wide, trailing at ${s.lag} and leaning up to ${s.lean}°. Over links and buttons it grows by ${Math.round(s.hoverGrow * 100)}%; a press squishes it by ${Math.round(s.squish * 100)}%. ${s.page ? 'It replaces the cursor across the whole page.' : 'It replaces the cursor inside its own area.'} The hotspot is the arrow's tip, and the system cursor is hidden where it's active.`,
  css: `.qcur { position: absolute; inset: 0; overflow: hidden; cursor: none; user-select: none; }
.qcur.page { overflow: visible; }
.qcur *, html.qcur-page, html.qcur-page * { cursor: none !important; }
.qcur-pin { position: absolute; left: 0; top: 0; z-index: 2147483647; pointer-events: none; opacity: 0; transition: opacity .15s;
  translate: calc(-1 * var(--qc-tip-x)) calc(-1 * var(--qc-tip-y)); transform-origin: var(--qc-tip-x) var(--qc-tip-y); will-change: transform; }
.qcur-pin.on { opacity: 1; }
.qcur-pin img { display: block; width: 100%; height: auto; }
.qcur-pin.shadow img { filter: drop-shadow(0 3px 2px rgb(0 0 0 / .28)) drop-shadow(0 8px 14px rgb(0 0 0 / .18)); }`,
  mount: mountQuiltCursor,
  absolute: ['image'],
  defaults: { image: 'portfolio/media/quilt-cursor.webp', size: 26, lag: 0.35, lean: 12, hoverGrow: 0.18, squish: 0.14, shadow: true, page: false },
  controls: [
    ['size', 'Size', 'range', 14, 120, 1, 'px'], ['lag', 'Trail', 'range', 0, 1, 0.05], ['lean', 'Lean', 'range', 0, 30, 1, '°'],
    ['hoverGrow', 'Hover Grow', 'range', 0, 0.6, 0.02], ['squish', 'Click Squish', 'range', 0, 0.4, 0.02],
    ['shadow', 'Shadow', 'toggle'], ['page', 'Whole Page', 'toggle'], ['image', 'Image URL', 'text', 300],
  ],
  props: { image: 'The cursor picture: a cut-out with a transparent background, tip at the top left.', size: 'The cursor\'s width in px.', lag: 'How far it trails the pointer; 0 sticks to it.', lean: 'How far it tips toward the direction you move.', hoverGrow: 'How much it grows over links and buttons.', squish: 'How much it shrinks while pressed.', page: 'Replace the cursor across the whole page instead of only inside its area.' },
};

// the same cursor, cut from a brush-and-ink arrow on paper
export const inkCursor = {
  ...quiltCursor,
  id: 'ink-cursor', name: 'Ink Cursor', added: '2026-12-13',
  desc: 'A custom cursor painted in dry-brush black ink, with a few orange marks. It trails the pointer, leans into your movement, grows over links and buttons and squishes when you click.',
  about: 'a pointer arrow painted with a dry brush in rough black ink, streaky and speckled at the edges, with a few small orange brush marks beside it, cut out with no background, that replaces the system cursor. It follows the pointer with a slight trail, tips over in the direction you move, swells a little over anything clickable, and squishes down when you press. An optional soft light halo keeps it visible on dark backgrounds. It can cover just its own area or the whole page.',
  css: quiltCursor.css + '\n.qcur-pin.halo img { filter: drop-shadow(0 0 1px rgb(255 255 255 / .75)) drop-shadow(0 0 5px rgb(255 255 255 / .3)); }',
  defaults: { ...quiltCursor.defaults, image: 'portfolio/media/ink-cursor.webp', size: 30, shadow: false, halo: false },
  controls: [...quiltCursor.controls.slice(0, -2), ['halo', 'Light Halo', 'toggle'], ...quiltCursor.controls.slice(-2)],
  props: { ...quiltCursor.props, halo: 'A soft light glow around the ink so it shows on dark backgrounds.' },
};

// a glowing neon arrow that turns into a pointing hand over anything clickable and while you press
export const neonCursor = {
  ...quiltCursor,
  id: 'neon-cursor', name: 'Neon Cursor', added: '2026-12-13',
  desc: 'A glowing violet cursor that turns into a pointing hand over links and buttons and while you click. Pick any colour with the hue slider.',
  about: 'a soft, glowing neon pointer: a violet-to-blue arrow with a rounded tail and a thin lime rim, cut out with no background. Over links, buttons and other clickable things, and while you press, it swaps to a matching neon pointing hand. It follows the pointer with a slight trail, leans into your movement, grows a little over clickable things and squishes when you press. Its colour can be shifted around the colour wheel.',
  feel: (s) => `${s.size}px wide, trailing at ${s.lag} and leaning up to ${s.lean}°. It shows the arrow, and switches to the pointing hand over links and buttons and while pressed. Colour shifted ${s.hue}° around the wheel at ${s.saturation}× saturation. ${s.page ? 'It replaces the cursor across the whole page.' : 'It replaces the cursor inside its own area.'}`,
  absolute: ['image', 'hoverImage'],
  defaults: { ...quiltCursor.defaults, image: 'portfolio/media/neon-arrow.webp', hoverImage: 'portfolio/media/neon-hand.webp', tip: [0.018, 0.017], hoverTip: [0.037, 0.038], size: 30, hoverGrow: 0.08, shadow: false, hue: 0, saturation: 1 },
  controls: [
    ['hue', 'Colour', 'range', -180, 180, 1, '°'], ['saturation', 'Saturation', 'range', 0, 2, 0.05, '×'],
    ...quiltCursor.controls.slice(0, -1), ['hoverImage', 'Hand Image URL', 'text', 300], ['image', 'Arrow Image URL', 'text', 300],
  ],
  props: { ...quiltCursor.props, image: 'The arrow picture, tip at the top left.', hoverImage: 'The pointing hand shown over clickable things and while pressed.', hue: 'Shifts the colour around the colour wheel; 0 keeps the violet.', saturation: 'How vivid the colour is; 0 is grey.' },
};

// ---- fringe text: bubbly letters with a soft glow and a colour fringe ----
function mountFringeText(host, o) {
  const root = document.createElement('div');
  root.className = 'fur';
  root.innerHTML = '<canvas></canvas>' + (o.still || o.tile ? '' : '<label class="fur-type"><input type="text" maxlength="14" spellcheck="false" aria-label="Type to try the fringe text" placeholder="Type here"></label>');
  host.append(root);
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), input = root.querySelector('input');
  let W = 0, H = 0, dpr = 1, art = null;
  if (input) input.value = o.text;
  const hex = (c) => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(c || '') || [0, 'ff', 'ff', 'ff']; return [1, 2, 3].map((i) => parseInt(m[i], 16)); };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tint = (src, col) => { const c = canvas(src.width, src.height), x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c; };
  // letter styles; bubble is the fat rounded one from the reference
  const FONTS = {
    bubble: '600 {s}px "Varela Round", "Nunito", "Arial Rounded MT Bold", Arial, sans-serif',
    chunky: '900 {s}px "Arial Black", sans-serif',
    poster: '400 {s}px Impact, "Haettenschweiler", sans-serif',
    serif: 'bold {s}px Georgia, "Times New Roman", serif',
    script: 'bold {s}px "Segoe Script", "Brush Script MT", cursive',
    hand: 'bold {s}px "Comic Sans MS", "Segoe Print", cursive',
    mono: 'bold {s}px "Courier New", ui-monospace, monospace',
  };
  const fontAt = (z) => (FONTS[o.font] || FONTS.bubble).replace('{s}', z);
  const puffFor = () => (o.font === 'bubble' || !FONTS[o.font] ? 0.095 : 0.05);
  function build() {
    const r = root.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    W = Math.max(40, Math.round(r.width)); H = Math.max(40, Math.round(r.height));
    cv.width = W * dpr; cv.height = H * dpr;
    const chars = [...((input ? input.value : o.text) || ' ')], tight = 0.9;
    // fat rounded letters that bunch up and overlap, as big as the box allows
    const m = canvas(1, 1).getContext('2d');
    const adv = (z) => { m.font = fontAt(z); return chars.map((c) => m.measureText(c).width * tight); };
    let size = H * 0.5 * o.scale, w = adv(size).reduce((a, b) => a + b, 0) + size * 0.3 * o.puff;
    if (w > W * 0.86) size *= (W * 0.86) / w;
    const widths = adv(size);
    w = widths.reduce((a, b) => a + b, 0);
    const sc = size / 260, puff = size * puffFor() * o.puff;
    // each letter is its own soft pillow, lit on its own, so the later letter sits in front
    const [fr, fg, fb] = hex(o.color), [sr, sg, sb] = hex(o.shade);
    const L = [-0.45, -0.62, 0.64], k = 16, blurR = Math.max(3, size * 0.07);
    const mask = canvas(W, H), mg = mask.getContext('2d'), body = canvas(W, H), bg = body.getContext('2d');
    const one = canvas(W, H), og = one.getContext('2d'), hc = canvas(W, H), hg = hc.getContext('2d');
    let gx = W / 2 - w / 2;
    chars.forEach((c, ci) => {
      const lw = widths[ci];
      og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, W, H);
      og.font = fontAt(size); og.textAlign = 'center'; og.textBaseline = 'middle';
      og.lineJoin = 'round'; og.lineWidth = puff * 2; og.fillStyle = og.strokeStyle = '#fff';
      og.translate(gx + lw / 2, H * 0.5 + Math.sin(ci * 2.1 + 0.6) * size * 0.08);
      og.rotate(Math.sin(ci * 1.7 + 1) * 0.1);
      og.fillText(c, 0, 0); if (puff > 0) og.strokeText(c, 0, 0);
      og.setTransform(1, 0, 0, 1, 0, 0);
      gx += lw;
      const od = og.getImageData(0, 0, W, H).data;
      hg.clearRect(0, 0, W, H); hg.filter = `blur(${blurR}px)`; hg.drawImage(one, 0, 0); hg.filter = 'none';
      const hd = hg.getImageData(0, 0, W, H).data;
      const ht = (x, y) => { x = Math.max(0, Math.min(W - 1, x)); y = Math.max(0, Math.min(H - 1, y)); return Math.sqrt(hd[(y * W + x) * 4 + 3] / 255); };
      // a soft crease where this letter rests on the ones before it
      bg.save(); bg.filter = `blur(${blurR * 0.6}px)`; bg.globalCompositeOperation = 'source-atop'; bg.globalAlpha = 0.5; bg.drawImage(tint(one, o.shade), 0, 0); bg.restore();
      const lit = bg.getImageData(0, 0, W, H), p = lit.data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x, a = od[i * 4 + 3];
        if (!a) continue;
        const dx = (ht(x + 1, y) - ht(x - 1, y)) * k, dy = (ht(x, y + 1) - ht(x, y - 1)) * k;
        const n = Math.hypot(dx, dy, 1), Nx = -dx / n, Ny = -dy / n, Nz = 1 / n;
        const dif = Math.max(0, Nx * L[0] + Ny * L[1] + Nz * L[2]);
        const v = Math.min(1.08, 0.12 + dif * 0.86 + (0.5 - 0.5 * Ny) * 0.06 + (Math.random() - 0.5) * 0.22 * o.grain);
        const mix = Math.min(1, v), f = a / 255, keep = 1 - f;
        p[i * 4] = p[i * 4] * keep + Math.min(255, sr + (fr - sr) * mix + (v > 1 ? 18 : 0)) * f;
        p[i * 4 + 1] = p[i * 4 + 1] * keep + Math.min(255, sg + (fg - sg) * mix + (v > 1 ? 14 : 0)) * f;
        p[i * 4 + 2] = p[i * 4 + 2] * keep + Math.min(255, sb + (fb - sb) * mix + (v > 1 ? 8 : 0)) * f;
        p[i * 4 + 3] = Math.max(p[i * 4 + 3], a);
      }
      bg.putImageData(lit, 0, 0);
      mg.drawImage(one, 0, 0);
    });
    // put it together: colour fringe behind, a soft glow, then the letters
    art = canvas(W * dpr, H * dpr);
    const ag = art.getContext('2d');
    ag.scale(dpr, dpr);
    if (o.fringe > 0) {
      const off = 7 * sc * o.fringe;
      ag.save(); ag.filter = `blur(${Math.max(1, 2.5 * sc)}px)`; ag.globalAlpha = 0.9;
      ag.drawImage(tint(mask, o.fringeLeft), -off * 1.4, 0);
      ag.drawImage(tint(mask, o.fringeMid), -off * 0.7, -off * 0.3);
      ag.drawImage(tint(mask, o.fringeRight), off * 1.3, off * 0.2);
      ag.restore();
    }
    ag.save(); ag.filter = `blur(${Math.max(1.5, 4 * sc)}px)`; ag.globalAlpha = 0.55; ag.drawImage(body, 0, 0); ag.restore();
    ag.drawImage(body, 0, 0);
  }
  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);
    if (!art) return;
    if (o.shadow) {
      g.save(); g.filter = `blur(${12 * dpr}px)`; g.globalAlpha = 0.3; g.drawImage(tint(art, '#1b3558'), 0, 16 * dpr); g.restore();
    }
    g.drawImage(art, 0, 0);
  }
  let pending = 0;
  const rebuild = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(() => { build(); draw(); }); };
  input?.addEventListener('input', rebuild);
  input?.addEventListener('pointerdown', (e) => e.stopPropagation());
  const ro = new ResizeObserver(rebuild);
  ro.observe(root);
  build(); draw();
  document.fonts?.ready.then(rebuild);
  return {
    set(p) { const textChanged = 'text' in p && p.text !== o.text; o = { ...o, ...p }; if (textChanged && input) input.value = o.text; rebuild(); },
    replay() { rebuild(); },
    destroy() { cancelAnimationFrame(pending); ro.disconnect(); root.remove(); },
  };
}

export const fringeText = {
  id: 'fringe-text', name: 'Fringe Text', category: 'Effects', added: '2026-12-13', ratio: '4 / 3', fills: true,
  desc: 'Fat, bubbly letters that bunch together and bounce, with a soft glow, a film grain and a colour fringe round the edges you can recolour. Type your own word in the box at the bottom left.',
  about: 'chunky, rounded lowercase bubble letters that overlap and bounce up and down, each one swollen like a soft pillow and shaded on its own so the later letter sits in front, with no background. The letters are a pale icy white-blue, lit from the top left and shaded cool blue-grey on the lower right, with a fine film grain and a soft glow. A thin colour fringe runs round the edges in three colours: one on the left, one just above it and one on the right, like an old photo. A small text box at the bottom left lets you type any word.',
  feel: (s) => `"${s.text}" at ${Math.round(s.scale * 100)}% size, puffed ${s.puff}×. Letters ${s.color} shaded ${s.shade}, grain ${s.grain}×. Colour fringe ${s.fringe}× wide: ${s.fringeLeft} on the left, ${s.fringeMid} just inside it and ${s.fringeRight} on the right. ${s.shadow ? 'A soft shadow sits under it.' : 'No shadow.'} Type in the box at the bottom left to change the word.`,
  css: `.fur { position: absolute; inset: 0; overflow: hidden; }
.fur canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.fur-type { position: absolute; left: 12px; bottom: 12px; z-index: 1; }
.fur-type input { width: 132px; height: 30px; padding: 0 12px; border: 0; border-radius: 999px; outline: none; cursor: text;
  background: transparent; color: transparent; font: 13px system-ui, sans-serif; transition: background .2s, color .2s; }
.fur-type input::placeholder { color: transparent; }
.fur-type input:focus { background: rgb(127 127 127 / .22); color: inherit; backdrop-filter: blur(6px); }
.fur-type input:focus::placeholder { color: rgb(127 127 127 / .8); }`,
  mount: mountFringeText,
  defaults: { text: 'fringe', font: 'bubble', scale: 1, puff: 0.45, grain: 1, fringe: 1, fringeLeft: '#ff4a3a', fringeMid: '#ffd34a', fringeRight: '#4a6bff', color: '#f2f8fc', shade: '#a9bfcc', shadow: true },
  controls: [
    ['font', 'Font', 'select', [['bubble', 'Bubble'], ['chunky', 'Chunky'], ['poster', 'Poster'], ['serif', 'Serif'], ['script', 'Script'], ['hand', 'Handwritten'], ['mono', 'Mono']]],
    ['scale', 'Size', 'range', 0.4, 1.4, 0.02, '×'], ['puff', 'Puff', 'range', 0, 2.5, 0.05, '×'], ['grain', 'Grain', 'range', 0, 3, 0.05, '×'], ['fringe', 'Fringe Width', 'range', 0, 3, 0.05, '×'],
    ['shadow', 'Shadow', 'toggle'],
    ['fringeLeft', 'Fringe Left', 'color'], ['fringeMid', 'Fringe Middle', 'color'], ['fringeRight', 'Fringe Right', 'color'],
    ['color', 'Letter Colour', 'color'], ['shade', 'Shade Colour', 'color'],
    ['text', 'Text', 'text', 14],
  ],
  props: { text: 'The word shown (up to 14 characters).', font: 'The letter style: bubble, chunky, poster, serif, script, hand or mono.', scale: 'How big the letters are.', puff: 'How swollen and rounded the letters are.', grain: 'How much film grain is on the letters.', fringe: 'How wide the colour fringe is; 0 turns it off.', fringeLeft: 'The fringe colour on the left edge.', fringeMid: 'The fringe colour just inside the left one.', fringeRight: 'The fringe colour on the right edge.', color: 'The letter colour.', shade: 'The colour of the shading on the lower right.', shadow: 'A soft shadow under the letters.' },
};

// ---- collage globe: a ball wrapped in torn strips of photos; hover a strip and it opens up ----
function mountCollageGlobe(host, o) {
  const root = document.createElement('div');
  root.className = 'cglobe';
  root.innerHTML = '<div class="cg-floor" aria-hidden="true"></div><div class="cg-ball"><div class="cg-bands"></div><div class="cg-shade" aria-hidden="true"></div></div><figure class="cg-peek" aria-hidden="true"><img alt=""></figure>';
  host.append(root);
  const ball = root.querySelector('.cg-ball'), bandsEl = root.querySelector('.cg-bands'), peek = root.querySelector('.cg-peek'), peekImg = peek.querySelector('img');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let bands = [], raf = 0, last = 0, shift = 0, open = -1;
  const urls = () => Array.from({ length: o.strips }, (_, i) => o[`image${i + 1}`] || o[`image${(i % 6) + 1}`]);
  // a torn paper edge: a wobbly line across the top of each strip
  function torn(seed) {
    const pts = [], n = 22;
    let v = seed * 9.7;
    for (let i = 0; i <= n; i++) { v = (v * 16807 + 11) % 2147483647; pts.push(`${(i / n) * 100}% ${(v / 2147483647) * o.tear * 9}%`); }
    return `polygon(${pts.join(', ')}, 100% 100%, 0% 100%)`;
  }
  function build() {
    ball.style.width = ball.style.height = `${o.size}px`;
    root.style.setProperty('--cg-size', `${o.size}px`);
    root.style.setProperty('--cg-shade', o.shading);
    bandsEl.replaceChildren();
    bands = urls().map((url, i) => {
      const b = document.createElement('div');
      b.className = 'cg-band';
      b.style.backgroundImage = `url("${url}")`;
      b.style.clipPath = i ? torn(i + 1) : 'none';
      b.dataset.i = String(i);
      bandsEl.append(b);
      return b;
    });
    paint();
  }
  function paint() {
    bands.forEach((b, i) => {
      b.style.flexGrow = String(i === open ? o.expand : 1);
      // strips drift sideways at slightly different speeds, like the ball is turning
      b.style.backgroundPositionX = `${(shift * (1 + (i % 3) * 0.12)).toFixed(1)}px`;
    });
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 1 / 60); last = now;
    if (open < 0) shift -= dt * o.spin * 18;
    paint();
    raf = requestAnimationFrame(frame);
  }
  function show(i) {
    if (i === open) return;
    open = i;
    root.classList.toggle('is-open', i >= 0);
    bands.forEach((b, j) => b.classList.toggle('on', j === i));
    if (i >= 0 && o.peek) {
      peekImg.src = urls()[i];
      const br = ball.getBoundingClientRect(), rr = root.getBoundingClientRect(), b = bands[i].getBoundingClientRect();
      peek.style.top = `${Math.max(8, Math.min(rr.height - 8, b.top + b.height / 2 - rr.top))}px`;
      peek.style.left = `${br.right - rr.left - o.size * 0.12}px`;
      peek.classList.add('on');
    } else peek.classList.remove('on');
    paint();
  }
  if (!o.still) {
    bandsEl.addEventListener('pointerover', (e) => { const b = e.target.closest('.cg-band'); if (b) show(+b.dataset.i); });
    ball.addEventListener('pointerleave', () => show(-1));
    if (!reduce) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  build();
  return {
    set(p) { o = { ...o, ...p }; build(); if (open >= 0) { const i = open; open = -1; show(i); } },
    replay() { let i = 0; const step = () => { show(i < bands.length ? i++ : -1); if (i <= bands.length) setTimeout(step, 420); }; step(); },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

const GLOBE_IMAGES = { image1: 'https://picsum.photos/id/1039/900/500', image2: 'https://picsum.photos/id/1018/900/500', image3: 'https://picsum.photos/id/1036/900/500', image4: 'https://picsum.photos/id/1043/900/500', image5: 'https://picsum.photos/id/1015/900/500', image6: 'https://picsum.photos/id/1041/900/500' };
export const collageGlobe = {
  id: 'collage-globe', name: 'Collage Globe', category: 'Media', added: '2026-12-13', ratio: '4 / 3', fills: true,
  desc: 'A ball wrapped in torn strips of photos that slowly turns. Hover a strip and it opens up wide, with a larger look at that photo beside the globe.',
  about: 'a round globe, with no background, made from horizontal strips of landscape photos stacked from top to bottom like torn magazine paper, each strip with a ragged torn top edge overlapping the one above. The strips drift sideways at slightly different speeds so the ball seems to turn, and soft shading makes it look round, with a shadow on the ground beneath it. Hovering a strip makes it grow taller while the others squeeze up, and a small framed preview of that photo pops out beside the globe.',
  feel: (s) => `${s.size}px across with ${s.strips} photo strips, turning at ${s.spin}× speed. A hovered strip grows to ${s.expand}× its share${s.peek ? ' and a larger preview of its photo pops out beside the globe' : ''}. Torn edges ${s.tear}×, shading ${s.shading}.`,
  css: `.cglobe { position: absolute; inset: 0; display: grid; place-items: center; }
.cg-ball { position: relative; border-radius: 50%; overflow: hidden; isolation: isolate; transition: transform .4s cubic-bezier(.2,.8,.2,1); }
.cglobe.is-open .cg-ball { transform: scale(1.04); }
.cg-bands { position: absolute; inset: 0; display: flex; flex-direction: column; }
.cg-band { flex: 1 1 0; min-height: 0; margin-top: -3%; background-size: calc(var(--cg-size) * 1.7) auto; background-position: 0 50%; background-repeat: repeat-x;
  transition: flex-grow .5s cubic-bezier(.2,.8,.2,1), filter .3s; cursor: zoom-in; }
.cg-band:first-child { margin-top: 0; }
.cglobe.is-open .cg-band:not(.on) { filter: saturate(.7) brightness(.85); }
.cg-shade { position: absolute; inset: 0; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle at 34% 28%, rgb(255 255 255 / calc(var(--cg-shade) * .35)), transparent 42%),
    radial-gradient(circle at 50% 50%, transparent 52%, rgb(0 0 0 / calc(var(--cg-shade) * .6)) 100%); }
.cg-floor { position: absolute; left: 50%; top: 50%; width: calc(var(--cg-size) * .9); height: calc(var(--cg-size) * .14); translate: -58% calc(var(--cg-size) * .46);
  border-radius: 50%; background: rgb(0 0 0 / .35); filter: blur(10px); pointer-events: none; }
.cg-peek { position: absolute; margin: 0; width: calc(var(--cg-size) * .62); aspect-ratio: 4 / 3; translate: 0 -50%; padding: 5px; border-radius: 10px; background: #fff;
  box-shadow: 0 14px 36px rgb(0 0 0 / .3); pointer-events: none; opacity: 0; scale: .7; rotate: 4deg; transition: opacity .25s, scale .4s cubic-bezier(.2,1.4,.4,1), rotate .4s, top .3s; z-index: 2; }
.cg-peek.on { opacity: 1; scale: 1; rotate: 2deg; }
.cg-peek img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: 6px; }`,
  mount: mountCollageGlobe,
  absolute: ['image1', 'image2', 'image3', 'image4', 'image5', 'image6'],
  defaults: { size: 210, strips: 6, spin: 1, expand: 3, tear: 1, shading: 1, peek: true, ...GLOBE_IMAGES },
  controls: [
    ['size', 'Size', 'range', 120, 320, 2, 'px'], ['strips', 'Strips', 'range', 3, 6, 1], ['spin', 'Spin', 'range', 0, 4, 0.05, '×'],
    ['expand', 'Hover Expand', 'range', 1, 6, 0.1, '×'], ['tear', 'Torn Edges', 'range', 0, 3, 0.05, '×'], ['shading', 'Shading', 'range', 0, 1.5, 0.05],
    ['peek', 'Photo Preview', 'toggle'],
    ['image1', 'Strip 1', 'text', 300], ['image2', 'Strip 2', 'text', 300], ['image3', 'Strip 3', 'text', 300], ['image4', 'Strip 4', 'text', 300], ['image5', 'Strip 5', 'text', 300], ['image6', 'Strip 6', 'text', 300],
  ],
  props: { size: 'The globe\'s width in px.', strips: 'How many photo strips wrap it, top to bottom.', spin: 'How fast the strips drift round; 0 stops it.', expand: 'How much taller a hovered strip grows.', tear: 'How ragged the torn strip edges are.', shading: 'How round and shadowed the ball looks.', peek: 'Pop out a larger preview of the hovered photo.', image1: 'Photo URL for the top strip.', image2: 'Photo for strip 2.', image3: 'Photo for strip 3.', image4: 'Photo for strip 4.', image5: 'Photo for strip 5.', image6: 'Photo for the bottom strip.' },
};

// ---- pixel bot: the site's little robot, big; its eyes follow you, it blinks, and it hops when tapped ----
function mountPixelBot(host, o) {
  const root = document.createElement('div');
  root.className = 'pbot';
  root.innerHTML = `<button type="button" class="pbot-body" aria-label="Pixel bot"><svg viewBox="-1 -1 14 14" shape-rendering="crispEdges" aria-hidden="true">
    <path class="pbot-shell" d="M5 0h2v1H5zM5.5 1h1v1h-1zM2 2h8v1H2zM1 3h10v6H1zM2 9h8v1H2zM4 10h4v1H4zM0 5h1v2H0zM11 5h1v2h-1z"/>
    <g class="pbot-face"><path class="pbot-eyes" d="M3 4h2v2H3zM7 4h2v2H7z"/><path class="pbot-mouth" d="M4 7h4v1H4z"/></g></svg></button>`;
  host.append(root);
  const btn = root.firstElementChild, face = root.querySelector('.pbot-face'), eyes = root.querySelector('.pbot-eyes'), mouth = root.querySelector('.pbot-mouth');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let blinkT = 0, idleT = 0;
  function style() {
    root.style.setProperty('--pb-size', `${o.size}px`);
    // matching the theme, it's drawn in the page's own ink so it shows in light and dark mode
    const t = o.matchTheme;
    root.style.setProperty('--pb-color', t ? 'var(--s-fg, #e8e8ec)' : o.color);
    root.style.setProperty('--pb-face', t ? 'var(--s-bg, #121214)' : o.face);
    root.style.setProperty('--pb-hover', t ? 'color-mix(in srgb, var(--s-fg, #fff) 70%, transparent)' : o.hoverColor);
  }
  // the eyes snap a whole pixel toward the pointer, like the one in the rail
  function look(dx, dy) {
    const sx = Math.abs(dx) < 0.15 ? 0 : Math.sign(dx), sy = Math.abs(dy) < 0.2 ? 0 : Math.sign(dy);
    face.style.transform = `translate(${sx}px, ${Math.max(0, sy)}px)`;
  }
  function onMove(e) {
    const r = btn.getBoundingClientRect();
    look((e.clientX - (r.left + r.width / 2)) / r.width, (e.clientY - (r.top + r.height / 2)) / r.height);
    clearTimeout(idleT);
    idleT = setTimeout(wander, 2200);
  }
  // left alone, it glances left and right on its own
  function wander() { if (reduce || o.still) return; look(-1, 0); setTimeout(() => look(1, 0), 700); setTimeout(() => look(0, 0), 1400); idleT = setTimeout(wander, 4200); }
  function blink() {
    eyes.style.transform = 'scaleY(.15)';
    setTimeout(() => { eyes.style.transform = ''; }, 120);
  }
  function blinkLoop() { if (reduce || o.still || !o.blink) return; blinkT = setTimeout(() => { blink(); blinkLoop(); }, 1800 + Math.random() * 3200); }
  function hop() {
    btn.classList.remove('hop'); void btn.offsetWidth; btn.classList.add('hop');
    mouth.setAttribute('d', 'M4 7h4v1H4zM3 6h1v1H3zM8 6h1v1H8z');
    blink();
    setTimeout(() => mouth.setAttribute('d', 'M4 7h4v1H4z'), 700);
  }
  style();
  if (!o.still) {
    const scope = o.page ? window : root;
    scope.addEventListener('pointermove', onMove);
    btn.addEventListener('click', hop);
    blinkLoop();
    idleT = setTimeout(wander, 1500);
    root._off = () => scope.removeEventListener('pointermove', onMove);
  }
  return {
    set(p) { const b = o.blink; o = { ...o, ...p }; style(); if (!b && o.blink) blinkLoop(); },
    replay() { hop(); },
    destroy() { clearTimeout(blinkT); clearTimeout(idleT); root._off?.(); root.remove(); },
  };
}

export const pixelBot = {
  id: 'pixel-bot', name: 'Pixel Bot', category: 'AI', added: '2026-12-13', ratio: '4 / 3', fills: true,
  desc: 'The little pixel robot from this site, big. Its eyes follow your pointer a pixel at a time, it blinks, glances around when left alone, and hops with a smile when you tap it.',
  about: 'a chunky pixel-art robot head drawn on a 12 by 12 grid with crisp square pixels: an antenna on top, a rounded square head, little ears on each side and a chin, with two square eyes and a flat mouth cut out of the face. Its eyes snap one whole pixel toward wherever the pointer is. It blinks now and then, glances left and right when nothing is happening, changes colour when hovered, and when tapped it hops up and smiles for a moment.',
  feel: (s) => `${s.size}px tall, ${s.matchTheme ? 'drawn in the page\'s own text colour with a face in its background colour' : `${s.color} with a ${s.face} face, turning ${s.hoverColor} on hover`}. ${s.blink ? 'It blinks every few seconds.' : 'It never blinks.'} ${s.page ? 'Its eyes follow the pointer anywhere on the page.' : 'Its eyes follow the pointer inside its area.'} Tap it and it hops and smiles.`,
  css: `.pbot { position: absolute; inset: 0; display: grid; place-items: center; }
.pbot-body { display: block; width: var(--pb-size); height: var(--pb-size); padding: 0; border: 0; background: none; color: var(--pb-color); cursor: pointer; transition: color .2s steps(2, end); }
.pbot-body:hover, .pbot-body:focus-visible { color: var(--pb-hover); outline: none; }
.pbot-body svg { display: block; width: 100%; height: 100%; overflow: visible; }
.pbot-shell { fill: currentColor; }
.pbot-face { fill: var(--pb-face); transition: transform .12s steps(2, end); }
.pbot-eyes { transform-box: fill-box; transform-origin: 50% 50%; transition: transform .06s steps(1, end); }
.pbot-body.hop { animation: pbot-hop .6s steps(6, end); }
@keyframes pbot-hop { 0%, 100% { translate: 0 0; } 30% { translate: 0 -14%; } 55% { translate: 0 -4%; } 70% { translate: 0 -8%; } }
@media (prefers-reduced-motion: reduce) { .pbot-body.hop { animation: none; } }`,
  mount: mountPixelBot,
  defaults: { size: 80, color: '#e8e8ec', face: '#121214', hoverColor: '#ffffff', matchTheme: true, blink: true, page: false },
  controls: [['size', 'Size', 'range', 40, 260, 2, 'px'], ['matchTheme', 'Match Theme', 'toggle'], ['blink', 'Blink', 'toggle'], ['page', 'Watch Whole Page', 'toggle'], ['color', 'Body', 'color'], ['face', 'Face', 'color'], ['hoverColor', 'Hover', 'color']],
  props: { size: 'The robot\'s height in px.', color: 'The body colour.', face: 'The colour of the eyes and mouth.', hoverColor: 'The body colour while hovered.', matchTheme: 'Use the page\'s own text and background colours instead of the picked ones.', blink: 'Blink every few seconds.', page: 'Follow the pointer anywhere on the page, not just inside its area.' },
};

// ---- diorama globe: the collage globe photo, cut out; it tilts toward you and each landscape band lifts off when hovered ----
function mountDioramaGlobe(host, o) {
  // the landscape bands, by height on the ball (kept inside so the exported code stands alone)
  const DG_BANDS = [
    { name: 'Ocean & travellers', top: 1, bottom: 17 },
    { name: 'Forest', top: 12, bottom: 27 },
    { name: 'Snowy mountains', top: 26, bottom: 49 },
    { name: 'Red desert', top: 47, bottom: 72 },
    { name: 'Canyon', top: 72, bottom: 86 },
    { name: 'Coral shore', top: 85, bottom: 99 },
  ];
  const root = document.createElement('div');
  root.className = 'dglobe';
  root.innerHTML = `<div class="dg-floor" aria-hidden="true"></div><div class="dg-ball"><img class="dg-img" alt="" draggable="false">${DG_BANDS.map((b, i) => `<img class="dg-band" data-i="${i}" alt="" draggable="false" style="clip-path: inset(${b.top}% 0 ${100 - b.bottom}% 0)">`).join('')}<div class="dg-gloss" aria-hidden="true"></div></div><span class="dg-label" aria-live="polite"></span>`;
  host.append(root);
  const ball = root.querySelector('.dg-ball'), imgs = root.querySelectorAll('img'), bands = [...root.querySelectorAll('.dg-band')], label = root.querySelector('.dg-label');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rx = 0, ry = 0, tx = 0, ty = 0, t = 0, raf = 0, last = 0, open = -1;
  function style() {
    imgs.forEach((im) => { if (im.getAttribute('src') !== o.image) im.src = o.image; });
    root.style.setProperty('--dg-size', `${o.size}px`);
    root.style.setProperty('--dg-lift', o.lift);
  }
  function show(i) {
    if (i === open) return;
    open = i;
    bands.forEach((b, j) => b.classList.toggle('on', j === i));
    root.classList.toggle('is-open', i >= 0);
    if (i >= 0 && o.labels) {
      label.textContent = DG_BANDS[i].name;
      label.style.top = `${(DG_BANDS[i].top + DG_BANDS[i].bottom) / 2}%`;
      label.classList.add('on');
    } else label.classList.remove('on');
  }
  // which band is under the pointer, by height on the ball
  function bandAt(e) {
    const r = ball.getBoundingClientRect(), y = ((e.clientY - r.top) / r.height) * 100, x = (e.clientX - r.left) / r.width - 0.5;
    if (Math.abs(x) > 0.5 || y < 0 || y > 100) return -1;
    let best = -1;
    DG_BANDS.forEach((b, i) => { if (y >= b.top && y < b.bottom) best = i; });
    return best;
  }
  function move(e) {
    const r = root.getBoundingClientRect();
    tx = ((e.clientY - r.top) / r.height - 0.5) * -2 * o.tilt;
    ty = ((e.clientX - r.left) / r.width - 0.5) * 2 * o.tilt;
    show(bandAt(e));
  }
  function leave() { tx = ty = 0; show(-1); }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 1 / 60); last = now; t += dt;
    rx += (tx - rx) * Math.min(1, dt * 6); ry += (ty - ry) * Math.min(1, dt * 6);
    const bob = reduce ? 0 : Math.sin(t * 1.4) * 4 * o.float;
    ball.style.transform = `translateY(${bob.toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    root.style.setProperty('--dg-bob', `${bob.toFixed(2)}px`);
    root.style.setProperty('--dg-gx', `${50 + ry * 2}%`); root.style.setProperty('--dg-gy', `${30 - rx * 2}%`);
    raf = requestAnimationFrame(frame);
  }
  style();
  if (!o.still) {
    root.addEventListener('pointermove', move);
    root.addEventListener('pointerleave', leave);
    last = performance.now(); raf = requestAnimationFrame(frame);
  }
  return {
    set(p) { o = { ...o, ...p }; style(); },
    replay() { let i = 0; const step = () => { show(i < bands.length ? i++ : -1); if (i <= bands.length && open !== -1) setTimeout(step, 380); }; step(); },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const dioramaGlobe = {
  id: 'diorama-globe', name: 'Diorama Globe', category: 'Media', added: '2026-12-13', ratio: '4 / 3', fills: true,
  desc: 'A collage globe of stacked landscapes, cut out of its photo. It floats, tilts toward your pointer, and each landscape band lifts off the ball with its name when you hover it.',
  about: 'a handmade collage globe, cut out of its photo with no background: from top to bottom, a blue ocean cap with tiny model people and cars riding on top, a band of green forest, black-and-white snowy mountains under a dark sky, a bright red desert of mesas with little pink clouds, a black-and-white canyon, and a crust of red coral at the base. It floats gently up and down over a soft shadow and tilts in 3D toward the pointer with a glossy highlight. Hovering a band lifts that strip of landscape off the ball, a little bigger and casting a shadow, while the rest dims, and a small label names it.',
  feel: (s) => `${s.size}px across, floating ${s.float}× and tilting up to ${s.tilt}° toward the pointer. A hovered band lifts out ${Math.round(s.lift * 100)}%${s.labels ? ' and a label names it' : ''}.`,
  css: `.dglobe { position: absolute; inset: 0; display: grid; place-items: center; perspective: 900px; }
.dg-ball { position: relative; width: var(--dg-size); aspect-ratio: 600 / 592; will-change: transform; }
.dg-ball img { position: absolute; inset: 0; width: 100%; height: 100%; user-select: none; -webkit-user-drag: none; }
.dg-img { transition: filter .3s; }
.dglobe.is-open .dg-img { filter: brightness(.6) saturate(.8); }
.dg-band { opacity: 0; pointer-events: none; transform: scale(1); transition: opacity .2s, transform .45s cubic-bezier(.2,1.4,.4,1), filter .3s; }
.dg-band.on { opacity: 1; z-index: 1; transform: scale(calc(1 + var(--dg-lift))); }
.dg-gloss { position: absolute; inset: 4% 6% 6%; border-radius: 50%; pointer-events: none; mix-blend-mode: soft-light;
  background: radial-gradient(circle at var(--dg-gx, 50%) var(--dg-gy, 30%), rgb(255 255 255 / .55), transparent 45%); }
.dg-floor { position: absolute; left: 50%; top: 50%; width: calc(var(--dg-size) * .7); height: calc(var(--dg-size) * .1); border-radius: 50%;
  translate: -50% calc(var(--dg-size) * .5); background: rgb(0 0 0 / .4); filter: blur(10px); pointer-events: none; scale: calc(1 - var(--dg-bob, 0px) / 60px); }
.dg-label { position: absolute; left: calc(50% + var(--dg-size) * .52); translate: 0 -50%; padding: 5px 10px; border-radius: 999px; background: #fff; color: #111;
  font: 600 12px system-ui, sans-serif; white-space: nowrap; box-shadow: 0 6px 18px rgb(0 0 0 / .25); pointer-events: none; opacity: 0; scale: .8; transition: opacity .2s, scale .3s cubic-bezier(.2,1.4,.4,1), top .3s; }
.dg-label.on { opacity: 1; scale: 1; }`,
  mount: mountDioramaGlobe,
  absolute: ['image'],
  defaults: { image: 'portfolio/media/diorama-globe.webp', size: 160, tilt: 14, float: 1, lift: 0.07, labels: true },
  controls: [['size', 'Size', 'range', 120, 340, 2, 'px'], ['tilt', 'Tilt', 'range', 0, 30, 1, '°'], ['float', 'Float', 'range', 0, 3, 0.05, '×'], ['lift', 'Band Lift', 'range', 0, 0.2, 0.01], ['labels', 'Labels', 'toggle'], ['image', 'Image URL', 'text', 300]],
  props: { image: 'The cut-out globe picture.', size: 'The globe\'s width in px.', tilt: 'How far it tilts toward the pointer.', float: 'How much it bobs up and down.', lift: 'How far a hovered band grows out of the ball.', labels: 'Show the name of the hovered band.' },
};

// ---- glass cube: a clear block with glowing edges and a frosted, fuzzy core; it turns on its own and you can spin it any way ----
function mountGlassCube(host, o) {
  const root = document.createElement('div');
  root.className = 'gcube';
  const fid = `gc-fuzz-${Math.random().toString(36).slice(2, 8)}`;
  const faces = (cls) => ['front', 'back', 'right', 'left', 'top', 'bottom'].map((f) => `<div class="${cls} ${f}"></div>`).join('');
  root.innerHTML = `<svg class="gc-defs" aria-hidden="true"><filter id="${fid}" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="3" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="7" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
    <div class="gc-floor" aria-hidden="true"></div>
    <div class="gc-view" role="img" aria-label="A glass cube with a frosted core. Drag or click to spin it."><div class="gc-spin">${faces('gc-glass')}<div class="gc-core">${faces('gc-cf')}</div></div></div>`;
  host.append(root);
  const view = root.querySelector('.gc-view'), spin = root.querySelector('.gc-spin');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // turning is kept as a rotation matrix, so a drag always turns it the way your hand moves, whatever side faces you
  let M = new DOMMatrix().rotate(-22, 0, 0).rotate(0, 34, 0), wx = 0, wy = 0, drag = false, moved = false, lx = 0, ly = 0, lt = 0, raf = 0, last = 0;
  function style() {
    root.style.setProperty('--gc-size', `${o.size}px`);
    root.style.setProperty('--gc-glass', o.glass);
    root.style.setProperty('--gc-edge', o.edge);
    root.style.setProperty('--gc-core', o.core);
    root.style.setProperty('--gc-coreImg', `url("${o.coreImage}")`); root.style.setProperty('--gc-frostImg', `url("${o.frostImage}")`);
    // the photo's block is violet (about 268°); turn it to the chosen colour
    const hx = o.core.replace('#', ''), [R, G, B] = [0, 2, 4].map((i) => parseInt(hx.slice(i, i + 2), 16) / 255), mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn;
    let h = 0; if (d) h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4;
    root.style.setProperty('--gc-coreHue', `${Math.round(h * 60 + 360 - 268) % 360}deg`);
    root.style.setProperty('--gc-coreSat', (mx ? d / mx : 0) / 0.5);
    root.style.setProperty('--gc-coreSize', o.coreSize);
    root.style.setProperty('--gc-glow', o.glow);
  }
  const turn = (ax, ay) => { const a = Math.hypot(ax, ay); if (a > 1e-4) M = new DOMMatrix().rotateAxisAngle(ax, ay, 0, a).multiply(M); };
  function paint() { spin.style.transform = M.toString(); }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 1 / 60); last = now;
    if (!drag) {
      // after a flick it coasts and slows down, settling back to its own slow turn
      // both directions slow down alike; its own slow turn runs underneath
      const damp = Math.exp(-dt * 1.6);
      wx *= damp; wy *= damp;
      turn(wx * dt, wy * dt);
      if (!reduce && o.spin) turn(0, o.spin * 24 * dt);
    }
    paint();
    raf = requestAnimationFrame(frame);
  }
  function down(e) { drag = true; moved = false; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; wx = wy = 0; view.setPointerCapture(e.pointerId); root.classList.add('held'); }
  function move(e) {
    if (!drag) return;
    const dx = e.clientX - lx, dy = e.clientY - ly, dt = Math.max(8, e.timeStamp - lt) / 1000;
    if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
    turn(-dy * 0.5, dx * 0.5);
    wx = (-dy * 0.5) / dt * 0.6; wy = (dx * 0.5) / dt * 0.6;
    lx = e.clientX; ly = e.clientY; lt = e.timeStamp;
  }
  function up(e) {
    if (!drag) return;
    drag = false; root.classList.remove('held');
    // a plain click flicks it away from where you clicked: click the right side and it spins right, the top and it tips back
    if (!moved) {
      const r = view.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      wy = nx * 900 * o.flick; wx = -ny * 900 * o.flick;
    }
  }
  style(); paint();
  if (!o.still) {
    view.addEventListener('pointerdown', down); view.addEventListener('pointermove', move);
    view.addEventListener('pointerup', up); view.addEventListener('pointercancel', up);
    last = performance.now(); raf = requestAnimationFrame(frame);
  }
  return {
    set(p) { o = { ...o, ...p }; style(); },
    replay() { wx = 300 * o.flick; wy = 520 * o.flick; },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const glassCube = {
  id: 'glass-cube', name: 'Glass Cube', category: 'Effects', added: '2026-12-13', ratio: '4 / 3', fills: true,
  desc: 'A clear glass cube with glowing green edges and a frosted, fuzzy violet block inside. It turns slowly on its own; drag it or click any side to spin it in that direction. Every colour can be changed.',
  about: 'a cube of clear glass, with no background, lit from inside: its faces are faintly tinted and see-through, every edge glows a thin neon green, and lines of light cross the top and bottom faces. Inside floats a smaller block that looks frosted and fuzzy, its faces a soft violet with rough, crumbly edges like ice or felt. It turns slowly on its own, floating over a soft glow on the ground. Drag it to turn it any way your hand moves; flick it and it coasts and slows down. A plain click spins it away from where you clicked: the right side spins it right, the top tips it back.',
  feel: (s) => `${s.size}px cube turning at ${s.spin}× speed. Glass tinted ${s.glass}, edges glowing ${s.edge} at ${s.glow}× strength, frosted core ${s.core} at ${Math.round(s.coreSize * 100)}% of the cube. A click flicks it ${s.flick}× as hard; a drag turns it any direction.`,
  css: `.gcube { position: absolute; inset: 0; display: grid; place-items: center; perspective: 900px; }
.gc-defs { position: absolute; width: 0; height: 0; }
.gc-view { width: var(--gc-size); height: var(--gc-size); cursor: grab; touch-action: none; perspective: calc(var(--gc-size) * 6); }
.gcube.held .gc-view { cursor: grabbing; }
.gc-spin { position: relative; width: 100%; height: 100%; transform-style: preserve-3d; }
.gc-glass, .gc-cf { position: absolute; inset: 0; backface-visibility: visible; }
/* clear glass from the photo: dark-free frost specks, a faint violet tint, thin pale edges and a green glow along the bottom */
.gc-glass::before { content: ''; position: absolute; inset: 0; background: var(--gc-frostImg) center / cover; opacity: .28; }
.gc-glass { background: linear-gradient(160deg, color-mix(in srgb, var(--gc-glass) 16%, transparent), color-mix(in srgb, var(--gc-glass) 6%, transparent));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gc-glass) 55%, white), inset 0 -2px 0 color-mix(in srgb, var(--gc-edge) 90%, white), inset 0 calc(-8px * var(--gc-glow)) calc(10px * var(--gc-glow)) calc(-6px * var(--gc-glow)) var(--gc-edge); }
.gc-glass.top, .gc-glass.bottom { background:
  linear-gradient(45deg, transparent calc(50% - 1px), color-mix(in srgb, var(--gc-edge) 85%, white) 50%, transparent calc(50% + 1px)),
  linear-gradient(-45deg, transparent calc(50% - 1px), color-mix(in srgb, var(--gc-edge) 85%, white) 50%, transparent calc(50% + 1px)),
  linear-gradient(135deg, color-mix(in srgb, var(--gc-glass) 55%, white 10%), color-mix(in srgb, var(--gc-glass) 30%, transparent));
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gc-glass) 50%, white), 0 0 calc(12px * var(--gc-glow)) color-mix(in srgb, var(--gc-edge) 35%, transparent); }
.gc-glass.top::after, .gc-glass.bottom::after { content: ''; position: absolute; inset: 0; filter: blur(calc(3px * var(--gc-glow))); opacity: .8; background:
  linear-gradient(45deg, transparent 48%, var(--gc-edge) 50%, transparent 52%), linear-gradient(-45deg, transparent 48%, var(--gc-edge) 50%, transparent 52%); }
.gc-glass.front { transform: translateZ(calc(var(--gc-size) / 2)); }
.gc-glass.back { transform: rotateY(180deg) translateZ(calc(var(--gc-size) / 2)); }
.gc-glass.right { transform: rotateY(90deg) translateZ(calc(var(--gc-size) / 2)); }
.gc-glass.left { transform: rotateY(-90deg) translateZ(calc(var(--gc-size) / 2)); }
.gc-glass.top { transform: rotateX(90deg) translateZ(calc(var(--gc-size) / 2)); }
.gc-glass.bottom { transform: rotateX(-90deg) translateZ(calc(var(--gc-size) / 2)); }
.gc-core { position: absolute; inset: calc(var(--gc-size) * (1 - var(--gc-coreSize)) / 2); transform-style: preserve-3d; --c: calc(var(--gc-size) * var(--gc-coreSize) / 2); }
/* the frosted block is the photo's own block face, recoloured by the core colour */
.gc-cf { border-radius: 4%; opacity: .82; background: var(--gc-coreImg) center / cover, color-mix(in srgb, var(--gc-core) 22%, transparent); filter: hue-rotate(var(--gc-coreHue)) saturate(var(--gc-coreSat)); }
.gc-cf.front { transform: translateZ(var(--c)); }
.gc-cf.back { transform: rotateY(180deg) translateZ(var(--c)); }
.gc-cf.right { transform: rotateY(90deg) translateZ(var(--c)); }
.gc-cf.left { transform: rotateY(-90deg) translateZ(var(--c)); }
.gc-cf.top { transform: rotateX(90deg) translateZ(var(--c)); }
.gc-cf.bottom { transform: rotateX(-90deg) translateZ(var(--c)); }
.gc-floor { position: absolute; left: 50%; top: 50%; width: calc(var(--gc-size) * 1.3); height: calc(var(--gc-size) * .16); translate: -50% calc(var(--gc-size) * .78);
  border-radius: 50%; background: radial-gradient(closest-side, color-mix(in srgb, var(--gc-glass) 45%, transparent), transparent); filter: blur(6px); pointer-events: none; }`,
  mount: mountGlassCube,
  local: { coreImage: 'portfolio/media/glass-core.webp', frostImage: 'portfolio/media/glass-frost.webp' },
  defaults: { coreImage: 'portfolio/media/glass-core.webp', frostImage: 'portfolio/media/glass-frost.webp', size: 140, spin: 0.6, flick: 1, glass: '#8f8cff', edge: '#9dff5c', core: '#b27df0', coreSize: 0.66, glow: 1 },
  controls: [
    ['size', 'Size', 'range', 70, 240, 2, 'px'], ['spin', 'Spin', 'range', 0, 3, 0.05, '×'], ['flick', 'Click Flick', 'range', 0, 3, 0.05, '×'],
    ['coreSize', 'Core Size', 'range', 0.3, 0.9, 0.01], ['glow', 'Edge Glow', 'range', 0, 3, 0.05, '×'],
    ['glass', 'Glass', 'color'], ['edge', 'Edges', 'color'], ['core', 'Core', 'color'], ['coreImage', 'Core Image', 'text', 300], ['frostImage', 'Frost Image', 'text', 300],
  ],
  props: { size: 'The cube\'s width in px.', spin: 'How fast it turns on its own; 0 stops it.', flick: 'How hard a click spins it.', coreSize: 'How big the frosted block inside is.', glow: 'How brightly the edges glow.', glass: 'The glass tint.', edge: 'The glowing edge colour.', core: 'The frosted core colour.' },
};

// ---- letter envelope: the photographed blue envelope, cut out in layers, with a letter you can pull out ----
function mountLetterEnvelope(host, o) {
  // outlines traced on the 710 x 830 photo: the envelope with its open flap, the letter as it shows, and the front pocket
  const W = 710, H = 830;
  const poly = (pts) => `polygon(${pts.map(([x, y]) => `${(x / W * 100).toFixed(2)}% ${(y / H * 100).toFixed(2)}%`).join(', ')})`;
  const BACK = [[355, 10], [560, 165], [640, 240], [678, 318], [690, 560], [700, 790], [35, 818], [10, 345], [40, 262], [200, 122]];
  const INSIDE = [[40, 262], [200, 122], [355, 26], [560, 165], [640, 240], [678, 318], [416, 521], [290, 521], [10, 345]];
  const LETTER = [[66, 138], [300, 150], [470, 170], [625, 193], [608, 255], [601, 372], [64, 372]];
  const SHEET = [[66, 300], [604, 300], [598, 730], [72, 728]];
  const POCKET = [[10, 345], [290, 521], [416, 521], [678, 318], [690, 560], [700, 790], [35, 818]];
  const root = document.createElement('div');
  root.className = 'lenv';
  root.innerHTML = `<div class="le-art" role="img" aria-label="A blue envelope holding a handwritten letter. Drag the letter up or click it to pull it out.">
      <div class="le-back"><div class="le-img" style="clip-path:${poly(BACK)}"></div><div class="le-inside" style="clip-path:${poly(INSIDE)}"></div></div>
      <div class="le-letter"><div class="le-sheet" style="clip-path:${poly(SHEET)}"></div><div class="le-img" style="clip-path:${poly(LETTER)}"></div></div>
      <div class="le-front"><div class="le-img" style="clip-path:${poly(POCKET)}"></div></div>
    </div>`;
  host.append(root);
  const art = root.querySelector('.le-art'), letter = root.querySelector('.le-letter');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let p = 0, target = 0, v = 0, drag = null, raf = 0;
  function style() {
    root.style.setProperty('--le-img', `url("${o.image}")`);
    root.style.setProperty('--le-size', `${o.size}px`);
    root.style.setProperty('--le-paper', o.paper);
    root.style.setProperty('--le-lines', `url("${o.lines}")`);
    root.style.setProperty('--le-inside', o.inside);
  }
  function paint() {
    // the letter rises by up to half the envelope's height, tipping slightly as it comes free
    letter.style.transform = `translateY(${-p * o.pull * 52}%) rotate(${-p * p * o.tilt}deg)`;
    // once its bottom has cleared the pocket it moves in front, so it can be read over the envelope
    root.classList.toggle('out', p > 0.94);
  }
  function frame() {
    raf = 0;
    if (drag) { paint(); return; }
    // a soft spring toward where it should rest
    const k = 140, c = 2 * Math.sqrt(k) * (1 - o.bounce * 0.8);
    v += (k * (target - p) - c * v) / 60; p += v / 60;
    if (Math.abs(target - p) < 0.001 && Math.abs(v) < 0.001) { p = target; v = 0; paint(); return; }
    paint(); raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function down(e) {
    drag = { y: e.clientY, p, moved: false };
    letter.setPointerCapture(e.pointerId); root.classList.add('held');
  }
  function move(e) {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    if (Math.abs(dy) > 3) drag.moved = true;
    const span = art.getBoundingClientRect().height * 0.52 * o.pull;
    const raw = drag.p - dy / span;
    // past either end it drags with resistance
    p = raw < 0 ? raw * 0.25 : raw > 1 ? 1 + (raw - 1) * 0.25 : raw;
    kick();
  }
  function up() {
    if (!drag) return;
    const was = drag; drag = null; root.classList.remove('held');
    target = was.moved ? (p > (was.p > 0.5 ? 0.6 : 0.35) ? 1 : 0) : (target > 0.5 ? 0 : 1);
    if (reduce) { p = target; paint(); return; }
    kick();
  }
  style(); paint();
  if (!o.still) {
    letter.addEventListener('pointerdown', down); letter.addEventListener('pointermove', move);
    letter.addEventListener('pointerup', up); letter.addEventListener('pointercancel', up);
  }
  return {
    set(q) { o = { ...o, ...q }; style(); paint(); },
    replay() { p = 0; v = 0; target = 1; paint(); kick(); },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const letterEnvelope = {
  id: 'letter-envelope', name: 'Letter Envelope', category: 'Effects', added: '2026-12-14', ratio: '4 / 5', fills: true,
  desc: 'A photographed pale-blue envelope with a handwritten letter tucked inside, cut out with no background. Drag the letter up, or click it, to pull it out; it springs back in when you let go early.',
  about: 'an old photograph of an open pale-blue envelope, cut out so there is no background: its pointed flap stands open behind, and a cream sheet of handwritten cursive sits inside, half hidden by the front pocket. Drag the letter upward and it slides out of the envelope; pull it far enough and it comes free, tips slightly and moves in front of the envelope, otherwise it springs back in. A click pulls it out or tucks it back.',
  feel: (s) => `${s.size}px wide envelope. The letter rises ${Math.round(s.pull * 100)}% of the way out and tips ${s.tilt}° as it comes free, springing with ${s.bounce} bounce.`,
  css: `.lenv { position: absolute; inset: 0; display: grid; place-items: center; padding-top: calc(var(--le-size) * .55); box-sizing: border-box; overflow: visible; }
.le-art { position: relative; width: var(--le-size); aspect-ratio: 710 / 830; }
.le-back, .le-letter, .le-front { position: absolute; inset: 0; }
.le-img, .le-inside, .le-sheet { position: absolute; inset: 0; }
.le-img { background: var(--le-img) center / 100% 100% no-repeat; }
/* the inside of the envelope, seen once the letter is out: the flap's shaded underside */
.le-inside { background: linear-gradient(180deg, color-mix(in srgb, var(--le-inside) 82%, black) 0%, var(--le-inside) 45%, color-mix(in srgb, var(--le-inside) 70%, black) 100%); }
.le-back { filter: drop-shadow(0 10px 18px rgb(0 0 0 / .28)); }
.le-letter { z-index: 1; cursor: grab; touch-action: none; transform-origin: 50% 80%; filter: drop-shadow(0 3px 5px rgb(0 0 0 / .22)); }
.lenv.held .le-letter { cursor: grabbing; }
/* the part of the letter that was hidden in the pocket: more lines of the same handwriting */
.le-sheet { background: var(--le-lines) 43% calc(var(--le-size) * 31 / 710) / 70.4% auto repeat-y, var(--le-paper); }
.le-sheet::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, transparent 60%, rgb(0 0 0 / .12)); }
.le-front { z-index: 2; pointer-events: none; filter: drop-shadow(0 -3px 4px rgb(0 0 0 / .18)); }
.lenv.out .le-letter { z-index: 3; }`,
  mount: mountLetterEnvelope,
  local: { image: 'portfolio/media/letter-envelope.webp', lines: 'portfolio/media/letter-lines.webp' },
  defaults: { image: 'portfolio/media/letter-envelope.webp', lines: 'portfolio/media/letter-lines.webp', size: 190, pull: 1, tilt: 4, bounce: 0.3, paper: '#ddd4c2', inside: '#8eaec3' },
  controls: [
    ['size', 'Size', 'range', 140, 380, 2, 'px'], ['pull', 'Pull Out', 'range', 0.4, 1.2, 0.01], ['tilt', 'Tilt', 'range', 0, 12, 0.5, '°'], ['bounce', 'Bounce', 'range', 0, 1, 0.01],
    ['paper', 'Paper', 'color'], ['inside', 'Envelope Inside', 'color'], ['image', 'Image', 'text', 300], ['lines', 'Handwriting', 'text', 300],
  ],
  props: { size: 'The envelope\'s width in px.', pull: 'How far the letter comes out.', tilt: 'How much the letter tips once out.', bounce: 'How springy it is.', paper: 'The colour of the letter\'s hidden lower part.', inside: 'The colour inside the envelope.', image: 'The cut-out photo.' },
};

// ---- welcome card: a consent card whose header is thick crayon fur with the word drawn into it; the pointer combs the fur ----
function mountWelcomeCard(host, o) {
  const FONTS = { bubble: "900 1em 'Arial Black', 'Arial Rounded MT Bold', system-ui, sans-serif", chunky: "900 1em Impact, 'Haettenschweiler', sans-serif",
    rounded: "800 1em 'Nunito', 'Arial Rounded MT Bold', system-ui, sans-serif", serif: "900 1em Georgia, 'Times New Roman', serif",
    script: "700 1em 'Brush Script MT', 'Segoe Script', cursive", hand: "700 1em 'Segoe Print', 'Comic Sans MS', cursive", mono: "800 1em 'Courier New', ui-monospace, monospace" };
  const root = document.createElement('div');
  root.className = 'wcard-stage';
  root.innerHTML = `<article class="wcard"><canvas class="wc-fur" aria-hidden="true"></canvas>
      <div class="wc-body"><h3 class="wc-title"></h3><p class="wc-text"></p>
      <button type="button" class="wc-go"><span></span><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></article>`;
  host.append(root);
  const card = root.querySelector('.wcard'), cv = root.querySelector('.wc-fur'), ctx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, strokes = [], raf = 0, ptr = null, lastPtr = null, calm = 0;
  // a fixed random sequence, so the fur looks the same every time it is drawn
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
  // the fur's bottom edge: ragged, with a speech-bubble point under the middle
  const edge = (x) => { const u = x / W; const tail = Math.max(0, 1 - Math.abs(u - 0.47) / 0.09); return H * (0.8 + 0.035 * Math.sin(u * 37) + 0.025 * Math.sin(u * 91 + 1)) + tail * tail * H * 0.16; };
  function build() {
    W = card.clientWidth; if (W < 20) { W = 0; return; }
    H = Math.round(W * 0.56); dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = (H * 1.18) * dpr; cv.style.height = `${H * 1.18}px`;
    // the word, drawn once offscreen; fur that lands on it is painted pale
    const m = document.createElement('canvas'); m.width = W; m.height = H; const mc = m.getContext('2d');
    let fs = W * 0.2 * o.titleSize; mc.font = FONTS[o.font].replace('1em', `${fs}px`);
    const tw = mc.measureText(o.title).width; if (tw > W * 0.84) { fs *= W * 0.84 / tw; mc.font = FONTS[o.font].replace('1em', `${fs}px`); }
    mc.textAlign = 'center'; mc.textBaseline = 'middle'; mc.fillStyle = '#000'; mc.fillText(o.title, W / 2, H * 0.4);
    const mask = mc.getImageData(0, 0, W, H).data, inWord = (x, y) => x >= 0 && y >= 0 && x < W && y < H && mask[((y | 0) * W + (x | 0)) * 4 + 3] > 100;
    seed = 7; strokes = [];
    const n = Math.round(W * H / 7 * o.density);
    for (let i = 0; i < n; i++) {
      const x = rnd() * W, y = rnd() * H * 1.18;
      if (y > edge(x) + 4) continue;
      // the fur lies in long sweeping waves; colour bands run from deep green to sunny yellow at the lower corners
      const base = -0.5 + 0.55 * Math.sin(x / W * 4.2 + y / H * 2.3) + 0.3 * Math.sin(y / H * 7 - x / W * 3);
      const warm = Math.max(0, Math.sin(x / W * 5.5 + 2.2 + y / H * 1.5)) * (y / H) * 1.1 + rnd() * 0.25;
      const word = inWord(x, y);
      const col = word ? mix(o.letters, '#ffffff', rnd() * 0.5) : warm > 0.95 ? mix(o.light, o.mid, rnd() * 0.35) : warm > 0.6 ? mix(o.mid, o.light, rnd() * 0.45) : mix(o.dark, o.mid, rnd() * rnd() * 0.8);
      strokes.push({ x, y, a: base + (rnd() - 0.5) * 0.5, d: 0, len: (word ? 6 : 13) + rnd() * (word ? 5 : 14), w: word ? 2 : 1.6 + rnd() * 1.6, col, word });
    }
    // extra pale fur packed into the letters so the word reads clearly
    for (let i = 0; i < n * 0.6; i++) {
      const x = rnd() * W, y = rnd() * H;
      if (!inWord(x, y)) continue;
      strokes.push({ x, y, a: -0.4 + (rnd() - 0.5) * 0.9, d: 0, len: 5 + rnd() * 5, w: 1.8 + rnd() * 0.8, col: mix(o.letters, '#ffffff', rnd() * 0.6), word: true });
    }
    // the word's fur sits on top of the rest
    strokes.sort((p, q) => p.word - q.word);
    draw();
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H * 1.18);
    ctx.lineCap = 'round';
    // a solid deep-green bed under the fur, so no card shows through between strokes
    ctx.fillStyle = o.dark; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0);
    for (let x = W; x >= 0; x -= 3) ctx.lineTo(x, edge(x) - 10);
    ctx.closePath(); ctx.fill();
    for (const s of strokes) {
      const a = s.a + s.d, dx = Math.cos(a) * s.len / 2, dy = Math.sin(a) * s.len / 2;
      ctx.strokeStyle = s.col; ctx.lineWidth = s.w;
      ctx.beginPath(); ctx.moveTo(s.x - dx, s.y - dy); ctx.lineTo(s.x + dx, s.y + dy); ctx.stroke();
    }
    // crayon grain: tiny pale flecks over the fur
    seed = 99; ctx.fillStyle = 'rgb(255 255 255 / .35)';
    for (let i = 0; i < W * H / 420; i++) { const x = rnd() * W, y = rnd() * H; if (y < edge(x) - 6) ctx.fillRect(x, y, 0.8, 0.8); }
  }
  function frame() {
    raf = 0;
    let busy = false;
    if (ptr && lastPtr) {
      // fur near the pointer is combed the way the pointer moves
      const vx = ptr.x - lastPtr.x, vy = ptr.y - lastPtr.y, sp = Math.hypot(vx, vy), R = W * 0.16 * o.comb;
      if (sp > 0.5) { const ang = Math.atan2(vy, vx);
        for (const s of strokes) { const dd = Math.hypot(s.x - ptr.x, s.y - ptr.y); if (dd < R) { let diff = ang - (s.a + s.d); diff = Math.atan2(Math.sin(diff), Math.cos(diff)); if (Math.abs(diff) > Math.PI / 2) diff = diff - Math.sign(diff) * Math.PI; s.d += diff * (1 - dd / R) * 0.35; } } calm = 0; }
      lastPtr = { ...ptr };
    }
    // and slowly settles back
    calm++;
    if (calm > 40) for (const s of strokes) { if (Math.abs(s.d) > 0.002) { s.d *= 1 - 0.02 * o.settle; busy = true; } else s.d = 0; }
    else busy = true;
    draw();
    if (busy) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && !reduce) raf = requestAnimationFrame(frame); };
  function move(e) { const r = cv.getBoundingClientRect(); ptr = { x: e.clientX - r.left, y: e.clientY - r.top }; if (!lastPtr) lastPtr = { ...ptr }; kick(); }
  function leave() { ptr = lastPtr = null; kick(); }
  function apply() {
    card.style.setProperty('--wc-w', `${o.size}px`);
    card.style.setProperty('--wc-tag', o.tag);
    card.style.setProperty('--wc-btn', o.button);
    root.querySelector('.wc-title').textContent = o.heading;
    const t = root.querySelector('.wc-text'); t.textContent = `${o.body ? `${o.body} ` : ''}By continuing you agree to the `;
    const a1 = Object.assign(document.createElement('a'), { href: '#', textContent: 'User Agreement', className: 'wc-link' }), a2 = Object.assign(document.createElement('a'), { href: '#', textContent: 'Privacy Policy', className: 'wc-link' });
    [a1, a2].forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
    t.append(a1, ' and ', a2, '.');
    root.querySelector('.wc-go span').textContent = o.cta;
    build();
  }
  const fit = () => { const k = Math.min(1, (root.clientHeight - 16) / card.offsetHeight, (root.clientWidth - 16) / card.offsetWidth) * (o.still || o.tile ? 0.8 : 1); card.style.scale = k > 0 ? k : 1; };
  const ro = new ResizeObserver(() => { if (Math.abs(card.clientWidth - W) > 1) build(); fit(); });
  ro.observe(card); ro.observe(root);
  requestAnimationFrame(() => requestAnimationFrame(fit));
  apply();
  if (!o.still) { cv.addEventListener('pointermove', move); cv.addEventListener('pointerleave', leave); }
  if (document.fonts?.ready) document.fonts.ready.then(() => build());
  return {
    set(p) { o = { ...o, ...p }; apply(); },
    replay() { for (const s of strokes) s.d = (Math.random() - 0.5) * 1.4; calm = 41; kick(); },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); root.remove(); },
  };
}

export const welcomeCard = {
  id: 'welcome-card', name: 'Fur Welcome Card', category: 'Effects', added: '2026-12-14', ratio: '3 / 4', fills: true,
  desc: 'A consent card topped with thick green crayon fur and a big fuzzy “Welcome” drawn into it. Run the pointer over the fur to comb it; it slowly settles back. The headline font can be changed.',
  about: 'a rounded off-white welcome card. Its top is a band of thick, hand-drawn crayon fur in deep greens fading to bright yellow-green at the corners, flecked with white grain, with a ragged bottom edge that dips into a speech-bubble point. A big pale, fuzzy word (Welcome) is drawn into the fur itself. Moving the pointer over the fur combs it in the direction you move, and it slowly settles back. Below: a short bold heading, one line agreeing to the User Agreement and Privacy Policy, and a black pill button with an arrow.',
  feel: (s) => `${s.size}px card. Headline “${s.title}” in the ${s.font} font, fur ${s.dark}/${s.mid}/${s.light} with letters ${s.letters}. The pointer combs the fur ${s.comb}× wide and it settles ${s.settle}× fast.`,
  css: `.wcard-stage { position: absolute; inset: 0; display: grid; place-items: center; overflow: hidden; }
.wcard { position: absolute; left: 50%; top: 50%; translate: -50% -50%; width: var(--wc-w); background: #f6f6f3; border-radius: 34px; overflow: hidden; box-shadow: 0 14px 40px rgb(0 0 0 / .1); color: #111; font-family: -apple-system, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; }
.wc-fur { display: block; width: 100%; touch-action: none; }
.wc-body { margin-top: -6%; padding: 0 9% 9%; text-align: center; }
.wc-tag { margin: 0 0 6px; display: inline-flex; align-items: center; }
.wc-tag mark { background: var(--wc-tag); color: #111; padding: 2px 5px; font-weight: 500; font-size: 14px; }
.wc-caret { width: 6px; height: 24px; margin-left: 2px; border: 1.5px solid #111; border-width: 1.5px 0; position: relative; }
.wc-caret::before { content: ''; position: absolute; left: 50%; top: 0; bottom: 0; width: 1.5px; translate: -50% 0; background: #111; }
.wc-title { margin: 0 0 12px; font-size: 15px; font-weight: 700; line-height: 1.35; }
.wc-text { margin: 0 0 20px; font-size: 12px; line-height: 1.7; color: #555; }
.wcard .wc-text a.wc-link { color: #111; text-decoration: underline; text-underline-offset: 3px; }
.wc-go { display: inline-flex; align-items: center; gap: 12px; padding: 12px 22px 12px 26px; border: 0; border-radius: 999px; background: var(--wc-btn); color: #fff; font: 600 15px/1 inherit; font-family: inherit; cursor: pointer; transition: transform .2s; }
.wc-go:hover { transform: translateY(-1px); }
.wc-go:active { transform: scale(.97); }
.wc-go svg { transition: translate .25s; }
.wc-go:hover svg { translate: 3px 0; }`,
  mount: mountWelcomeCard,
  defaults: { size: 330, title: 'Welcome', font: 'bubble', titleSize: 0.85, density: 1, comb: 1, settle: 1,
    dark: '#1c6f27', mid: '#3d9e2c', light: '#dff04f', letters: '#e9f7d8', tag: '#8ef08a', button: '#111111',
    heading: 'Highlight any word to hear it read aloud',
    body: '',
    cta: 'Agree and continue' },
  controls: [
    ['font', 'Headline Font', 'select', [['bubble', 'Bubble'], ['chunky', 'Chunky'], ['rounded', 'Rounded'], ['serif', 'Serif'], ['script', 'Script'], ['hand', 'Hand'], ['mono', 'Mono']]],
    ['title', 'Headline', 'text', 16], ['size', 'Size', 'range', 240, 420, 2, 'px'], ['titleSize', 'Headline Size', 'range', 0.6, 1.4, 0.01], ['density', 'Fur Density', 'range', 0.5, 1.8, 0.05],
    ['comb', 'Comb Reach', 'range', 0.3, 2.5, 0.05], ['settle', 'Settle Speed', 'range', 0.2, 3, 0.05],
    ['dark', 'Deep Green', 'color'], ['mid', 'Mid Green', 'color'], ['light', 'Highlight', 'color'], ['letters', 'Letters', 'color'], ['button', 'Button', 'color'],
    ['heading', 'Heading', 'text', 90], ['body', 'Body', 'text', 200], ['cta', 'Button Text', 'text', 30],
  ],
  props: { font: 'The headline font in the fur.', title: 'The word drawn into the fur.', size: 'Card width in px.', titleSize: 'How big the headline is.', density: 'How thick the fur is.', comb: 'How wide an area the pointer combs.', settle: 'How quickly combed fur lies back down.', dark: 'Deepest fur colour.', mid: 'Middle fur colour.', light: 'Bright fur at the corners.', letters: 'Colour of the headline fur.', button: 'Button colour.', heading: 'The bold heading.', body: 'The paragraph.', cta: 'The button text.' },
};

// ---- card deck: a loose stack of printed pass cards; drag or flick the top one away and it slips to the back ----
function mountCardDeck(host, o) {
  const CARDS = [
    { kind: 'paper', top: 'Not a Membership Card', a: 'Guest', b: 'Pass', num: '100', unit: 'tokens incl.', note: 'Top ups\navailable :)', art: 'portfolio/media/diorama-globe.webp' },
    { kind: 'blue', top: '500 tokens', a: 'Curious', b: 'Explorer', small: 'Membership Card of\nThe Daily Dispatch', note: 'Stirring', art: '' },
    { kind: 'cream', top: '1,200 tokens', a: 'Trailblazer', b: '', small: 'Membership Card of The Daily Dispatch', note: 'Honed', art: 'portfolio/media/old-letter.webp' },
    { kind: 'sky', top: 'Membership of The Daily Dispatch', a: 'Grand', b: 'Dispatcher', num: '2,400', unit: 'tokens', note: 'Unmatched\ncuriosity', art: '' },
  ];
  const root = document.createElement('div');
  root.className = 'cdeck';
  host.append(root);
  // each place in the stack: how far it sits behind and how it is turned
  const SLOT = [[0, 0, -1.5], [18, -22, 3.5], [-14, -34, -4.5], [26, -44, 6], [-6, -52, -2]];
  let order = [], els = [], drag = null;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function cardHTML(c, i) {
    const t = c.b ? `<span>${c.a}</span><span>${c.b}</span>` : `<span>${c.a}</span>`;
    return `<article class="cd-card cd-${c.kind}" tabindex="0" aria-label="${c.a} ${c.b}">
      <p class="cd-top">${c.top}${c.kind === 'blue' ? '<br>Curiosity <i>' + c.note + '</i>' : c.kind === 'cream' ? '<br>Curiosity <i>' + c.note + '</i>' : ''}</p>
      ${c.art ? `<img class="cd-art" src="${c.art}" alt="" draggable="false">` : `<span class="cd-orb" aria-hidden="true"></span>`}
      <h4 class="cd-title ${c.b ? 'split' : ''}">${t}</h4>
      ${c.num ? `<p class="cd-num"><b>${c.num}</b>${c.unit}</p>` : ''}
      ${c.small ? `<p class="cd-small">${c.small.replace('\n', '<br>')}</p>` : ''}
      ${c.kind === 'paper' || c.kind === 'sky' ? `<p class="cd-note">${c.note.replace('\n', '<br>')}</p>` : ''}
    </article>`;
  }
  function build() {
    root.innerHTML = CARDS.slice(0, o.count).map(cardHTML).join('');
    els = [...root.querySelectorAll('.cd-card')];
    order = els.map((_, i) => i);
    els.forEach((el) => {
      el.addEventListener('pointerdown', (e) => down(e, el));
      el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && el === els[order[0]]) { e.preventDefault(); toBack(1, 0); } });
    });
    place(true);
  }
  // put every card in its slot; the top card is the first in the order
  function place(instant) {
    order.forEach((idx, pos) => {
      const el = els[idx], s = SLOT[Math.min(pos, SLOT.length - 1)], k = o.spread;
      el.style.zIndex = String(100 - pos);
      el.style.transition = instant || reduce ? 'none' : `transform ${0.55 / o.speed}s cubic-bezier(.2,.9,.25,1.1)`;
      el.style.transform = `translate(${s[0] * k}px, ${s[1] * k}px) rotate(${s[2] * k}deg) scale(${1 - pos * 0.02})`;
      el.classList.toggle('front', pos === 0);
    });
  }
  function down(e, el) {
    if (el !== els[order[0]] || o.still) return;
    drag = { el, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: e.timeStamp, vx: 0, vy: 0 };
    el.setPointerCapture(e.pointerId); el.style.transition = 'none'; root.classList.add('held');
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  function move(e) {
    if (!drag) return;
    const dt = Math.max(8, e.timeStamp - drag.t), nx = e.clientX - drag.x, ny = e.clientY - drag.y;
    drag.vx = (nx - drag.dx) / dt; drag.vy = (ny - drag.dy) / dt; drag.dx = nx; drag.dy = ny; drag.t = e.timeStamp;
    // the card follows your hand and leans the way it is pulled
    drag.el.style.transform = `translate(${nx}px, ${ny}px) rotate(${-1.5 + nx * 0.06}deg)`;
  }
  function up() {
    if (!drag) return;
    const d = drag; drag = null; root.classList.remove('held');
    ['pointermove', 'pointerup', 'pointercancel'].forEach((ev) => d.el.removeEventListener(ev, ev === 'pointermove' ? move : up));
    const dist = Math.hypot(d.dx, d.dy), fast = Math.hypot(d.vx, d.vy) > 0.6;
    if (dist < 6) { toBack(1, 0); return; }               // a click flips to the next card
    if (dist > 90 || fast) { const n = Math.hypot(d.dx, d.dy) || 1; toBack(d.dx / n, d.dy / n); return; }
    place();                                                  // not far enough: it settles back on top
  }
  // the top card slides out the way it was thrown, then tucks in behind the others
  function toBack(ux, uy) {
    const el = els[order[0]];
    if (reduce) { order.push(order.shift()); place(true); return; }
    const w = el.offsetWidth;
    el.style.transition = `transform ${0.28 / o.speed}s cubic-bezier(.3,.6,.4,1)`;
    el.style.transform = `translate(${ux * w * 0.8}px, ${uy * w * 0.5 - 20}px) rotate(${ux * 14}deg)`;
    setTimeout(() => {
      order.push(order.shift());
      el.style.zIndex = '0';
      place();
    }, 280 / o.speed);
  }
  function style() {
    root.style.setProperty('--cd-w', `${o.size}px`);
    // in a library tile the whole stack shrinks to fit, fan and all
    if (o.still || o.tile) { const w = root.clientWidth, h = root.clientHeight; root.style.scale = w && h ? String(Math.min(1, w * 0.78 / (o.size + 60), h * 0.78 / (o.size / 1.42 + 90))) : ''; }
    root.style.setProperty('--cd-blue', o.blue); root.style.setProperty('--cd-red', o.red); root.style.setProperty('--cd-paper', o.paper);
  }
  style(); build();
  const roD = new ResizeObserver(() => { if (o.still || o.tile) style(); }); roD.observe(root);
  return {
    set(p) { const rebuild = p.count !== undefined && p.count !== o.count; o = { ...o, ...p }; style(); if (rebuild) build(); else place(true); },
    replay() { toBack(1, 0); },
    destroy() { roD.disconnect(); root.remove(); },
  };
}

export const cardDeck = {
  id: 'card-deck', name: 'Pass Card Deck', category: 'Effects', added: '2026-12-14', ratio: '4 / 3', fills: true,
  desc: 'A loose, fanned stack of printed pass cards. Drag or flick the top card away, or click it, and it slides off and tucks in at the back so the next one comes forward.',
  about: 'a messy stack of printed membership-style cards lying slightly fanned and turned, each a rounded rectangle with a soft shadow and a grainy printed look: a cream paper Guest Pass with a big dark serif title, a deep blue Curious Explorer card with a cream serif title, a cream Trailblazer card with a large red serif title, and a sky-blue Grand Dispatcher card with a navy serif title. Small sans labels sit at the top, a big number sits bottom left, and a handwritten note sits bottom right. Grab the top card and it follows your hand, leaning the way you pull; throw or click it and it slides out and tucks in behind the others while the rest shuffle forward.',
  feel: (s) => `${s.count} cards, ${s.size}px wide, fanned ${s.spread}× and shuffling at ${s.speed}× speed.`,
  css: `.cdeck { position: absolute; inset: 0; display: grid; place-items: center; padding-top: 30px; box-sizing: border-box; touch-action: none; }
.cd-card { grid-area: 1 / 1; position: relative; width: var(--cd-w); aspect-ratio: 1.42; border-radius: calc(var(--cd-w) * .055); overflow: hidden; cursor: grab; user-select: none; -webkit-user-select: none;
  box-shadow: 0 1px 0 rgb(255 255 255 / .6) inset, 0 2px 3px rgb(0 0 0 / .12), 0 14px 30px rgb(0 0 0 / .16); font-size: calc(var(--cd-w) / 340 * 16px); will-change: transform; }
.cdeck.held .cd-card.front { cursor: grabbing; }
.cd-card:not(.front) { cursor: default; }
.cd-card:focus-visible { outline: 2px solid var(--cd-blue); outline-offset: 3px; }
/* printed grain over every card */
.cd-card::after { content: ''; position: absolute; inset: 0; pointer-events: none; opacity: .35; mix-blend-mode: multiply;
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .45 0 0 0 0 .4 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
.cd-paper, .cd-cream { background: radial-gradient(120% 90% at 30% 20%, color-mix(in srgb, var(--cd-paper) 92%, white), var(--cd-paper) 60%, color-mix(in srgb, var(--cd-paper) 88%, #8a7f6a)); color: #3b3530; }
.cd-blue { background: radial-gradient(120% 100% at 70% 10%, color-mix(in srgb, var(--cd-blue) 75%, #5fa8ff), var(--cd-blue) 55%, color-mix(in srgb, var(--cd-blue) 70%, black)); color: #f3ead2; }
.cd-sky { background: linear-gradient(180deg, #2f8fe0, #7cc3f3 55%, #e8f3f8); color: #0d3f73; }
.cd-top { position: absolute; left: 0; right: 0; top: 6%; margin: 0; text-align: center; font: 400 .72em/1.25 'Inter', 'Segoe UI', system-ui, sans-serif; opacity: .85; }
.cd-blue .cd-top, .cd-cream .cd-top { text-align: left; left: 7%; }
.cd-blue .cd-top { left: auto; right: 8%; text-align: left; }
.cd-top i { font-style: normal; font-family: 'Segoe Print', 'Comic Sans MS', cursive; font-size: 1.05em; }
.cd-title { position: absolute; margin: 0; font: 500 3em/1 'Georgia', 'Times New Roman', serif; letter-spacing: -.035em; z-index: 1; }
.cd-paper .cd-title, .cd-sky .cd-title { inset: 22% 6% auto; display: flex; justify-content: space-between; }
.cd-paper .cd-title { color: #3b3530; font-size: 3.4em; }
.cd-sky .cd-title { justify-content: center; gap: .2em; font-size: 2.9em; color: #0d3f73; }
.cd-blue .cd-title { inset: 16% 7% auto 7%; display: block; color: #f3ead2; font-size: 2.8em; }
.cd-blue .cd-title span:last-child { position: absolute; top: 2.1em; right: 0; }
.cd-cream .cd-title { left: 4%; top: 46%; color: var(--cd-red); font-size: 3.9em; letter-spacing: -.05em; }
.cd-art { position: absolute; left: 50%; bottom: -6%; width: 48%; translate: -50% 0; pointer-events: none; filter: drop-shadow(0 6px 10px rgb(0 0 0 / .25)); z-index: 2; }
.cd-cream .cd-art { width: 62%; left: 62%; bottom: 14%; rotate: 8deg; opacity: .9; z-index: 0; }
.cd-orb { position: absolute; left: 48%; top: 36%; width: 30%; aspect-ratio: 1; border-radius: 50%; translate: -50% 0;
  background: radial-gradient(circle at 35% 30%, #fff8, transparent 40%), radial-gradient(circle at 50% 50%, #f2b35a, #b4532b 70%, #5a2318); box-shadow: 0 10px 20px rgb(0 0 0 / .3); }
.cd-sky .cd-orb { top: 40%; background: radial-gradient(circle at 35% 30%, #fff, #dfe7ef 45%, #8b9cab); }
.cd-num { position: absolute; left: 6%; bottom: 7%; margin: 0; display: grid; font: 400 .78em/1.15 'Inter', 'Segoe UI', sans-serif; z-index: 3; }
.cd-num b { font: 500 1.9em/1 'Georgia', serif; }
.cd-small { position: absolute; left: 7%; bottom: 7%; margin: 0; font: 400 .72em/1.25 'Georgia', serif; z-index: 3; }
.cd-cream .cd-small { left: 0; right: 0; text-align: center; bottom: 6%; }
.cd-note { position: absolute; right: 6%; bottom: 7%; margin: 0; text-align: center; font: 400 .82em/1.15 'Segoe Print', 'Comic Sans MS', cursive; rotate: -8deg; z-index: 3; }`,
  mount: mountCardDeck,
  defaults: { size: 300, count: 4, spread: 1, speed: 1, blue: '#1f4fb4', red: '#e8381c', paper: '#e6e1d6' },
  controls: [
    ['size', 'Size', 'range', 200, 420, 2, 'px'], ['count', 'Cards', 'range', 2, 4, 1], ['spread', 'Fan', 'range', 0, 2, 0.05, '×'], ['speed', 'Speed', 'range', 0.4, 2.5, 0.05, '×'],
    ['paper', 'Paper', 'color'], ['blue', 'Blue', 'color'], ['red', 'Red', 'color'],
  ],
  props: { size: 'Card width in px.', count: 'How many cards are in the stack.', spread: 'How loosely the stack is fanned.', speed: 'How fast cards slide out and shuffle.', paper: 'The paper card colour.', blue: 'The blue card colour.', red: 'The red title colour.' },
};

// ---- leather journal: two photos of the same red journal (closed, and lying open), cut out with their soft shadows;
// drag and the real cover swings open on its spine to the photographed spread ----
function mountJournal(host, o) {
  const root = document.createElement('div');
  root.className = 'jrnl';
  root.innerHTML = `<div class="jr-scene"><div class="jr-book" role="img" aria-label="A red leather journal. Drag across it, or click it, to open the cover; once open, drag a page to turn it.">
      <div class="jr-under"></div>
      <div class="jr-leaf" aria-hidden="true"><div class="jr-lf"></div><div class="jr-lb"></div></div>
      <div class="jr-cover"><div class="jr-front"></div><div class="jr-inside"></div></div>
    </div></div>`;
  host.append(root);
  const book = root.querySelector('.jr-book');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // p: the cover (0 shut, 1 open); q: the page being turned (0 lying right, 1 turned over to the left)
  let p = 0, q = 0, drag = null, anim = null, raf = 0, turned = 0;
  const hue = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [(h * 60 + 360) % 360, (mx + mn) / 2, d]; };
  function style() {
    root.style.setProperty('--jr-w', `${o.still || o.tile ? Math.min(o.size, (root.clientWidth || o.size) * 0.72, (root.clientHeight || o.size) * 0.9) : o.size}px`);
    root.style.setProperty('--jr-tilt', `${o.tilt}deg`);
    root.style.setProperty('--jr-closedImg', `url("${o.closedImage}")`);
    root.style.setProperty('--jr-openImg', `url("${o.openImage}")`);
    const [h, l, d] = hue(o.cover), [h0, l0, d0] = hue('#a3241c');
    root.style.setProperty('--jr-tint', o.cover.toLowerCase() === '#a3241c' ? 'none' : `hue-rotate(${Math.round(h - h0)}deg) saturate(${(Math.max(0.05, d / d0)).toFixed(2)}) brightness(${(l / l0).toFixed(2)})`);
  }
  function paint() {
    root.style.setProperty('--jr-p', Math.max(-0.04, Math.min(1.03, p)).toFixed(4));
    root.style.setProperty('--jr-q', Math.max(0, Math.min(1, q)).toFixed(4));
    root.classList.toggle('open', p > 0.5);
    root.classList.toggle('turning', q > 0.001 && q < 0.999);
  }
  // a short eased glide to where it should rest, so it lands cleanly with no slow creep at the end
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  function glide(key, to, done) {
    const from = key === 'p' ? p : q, dur = reduce ? 1 : Math.max(180, Math.abs(to - from) * (key === 'p' ? 620 : 480));
    anim = { key, from, to, t0: performance.now(), dur, done };
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0;
    if (anim) {
      const t = Math.min(1, (now - anim.t0) / anim.dur), val = anim.from + (anim.to - anim.from) * ease(t);
      if (anim.key === 'p') p = val; else q = val;
      if (t >= 1) { const a = anim; anim = null; a.done?.(); }
    }
    paint();
    if (anim) raf = requestAnimationFrame(frame);
  }
  function down(e) {
    if (anim) return;
    const r = book.getBoundingClientRect(), onRight = e.clientX > r.left + r.width * 0.487;
    // with the cover open, the right page turns over; on the left page, dragging right turns one back (or shuts the cover)
    const mode = p < 0.5 ? 'cover' : onRight ? 'page' : turned > 0 ? 'back' : 'cover';
    if (mode === 'back') { q = 1; paint(); }
    drag = { x: e.clientX, mode, start: mode === 'cover' ? p : q, moved: false };
    book.setPointerCapture(e.pointerId); root.classList.add('held');
  }
  function move(e) {
    if (!drag) return;
    const dx = e.clientX - drag.x; if (Math.abs(dx) > 4) drag.moved = true;
    const span = book.offsetWidth * (drag.mode === 'cover' ? 0.75 : 0.6);
    const val = drag.start - dx / span;
    if (drag.mode === 'cover') p = Math.max(-0.04, Math.min(1.03, val)); else q = Math.max(0, Math.min(1, val));
    paint();
  }
  // once a page lands it becomes the new left page and a fresh one lies on the right
  const pageDone = (forward) => () => { if (forward) turned++; q = 0; paint(); };
  function up() {
    if (!drag) return;
    const d = drag; drag = null; root.classList.remove('held');
    if (d.mode === 'cover') {
      const to = d.moved ? (p > (d.start > 0.5 ? 0.7 : 0.3) ? 1 : 0) : (p > 0.5 ? 0 : 1);
      glide('p', to, () => { if (to === 0) turned = 0; });
      return;
    }
    if (d.mode === 'page') {
      if (!d.moved) { glide('q', 1, pageDone(true)); return; }
      if (q > 0.35) glide('q', 1, pageDone(true)); else glide('q', 0);
      return;
    }
    // turning back
    if (!d.moved || q < 0.65) glide('q', 0, () => { turned--; paint(); }); else glide('q', 1, () => { q = 0; paint(); });
  }
  style(); paint();
  const roJ = new ResizeObserver(() => { if (o.still || o.tile) style(); }); roJ.observe(root);
  if (!o.still) { book.addEventListener('pointerdown', down); book.addEventListener('pointermove', move); book.addEventListener('pointerup', up); book.addEventListener('pointercancel', up); }
  return {
    set(nv) { o = { ...o, ...nv }; style(); },
    replay() { glide('p', p > 0.5 ? 0 : 1); },
    destroy() { cancelAnimationFrame(raf); roJ.disconnect(); root.remove(); },
  };
}

export const journal = {
  id: 'leather-journal', name: 'Leather Journal', category: 'Effects', added: '2026-12-14', ratio: '4 / 3', fills: true,
  desc: 'A photographed red leather journal seen from above, cut out with its soft shadow and no background. Drag across it, or click it, and the real cover swings open on its spine to a lined spread with ribbon bookmarks; then drag or click the right page to turn it.',
  about: 'a realistic photo of a closed red leather journal lying flat, seen from above, with a darker leather band along the spine and a thin elastic cord across the top, cut out with its soft natural shadow and no background. Drag across it and the cover lifts and swings over on its spine in 3D, catching shade as it turns, and lands flat to the left, revealing the photographed open spread of cream ruled pages with two mustard ribbon bookmarks; the book slides over so the open spread stays centred. Let go partway and it falls open or shut; a click opens or closes it. The leather colour can be changed.',
  feel: (s) => `${s.size}px wide open, ${s.cover} leather, tipped back ${s.tilt}°.`,
  css: `.jrnl { position: absolute; inset: 0; display: grid; place-items: center; overflow: hidden; }
.jr-scene { perspective: calc(var(--jr-w) * 2.6); }
/* the box is the open spread; while shut the book slides right so the closed journal sits in the middle */
.jr-book { position: relative; width: var(--jr-w); aspect-ratio: 1160 / 900; transform-style: preserve-3d; cursor: grab; touch-action: none;
  transform: rotateX(var(--jr-tilt, 14deg)) translateX(calc((1 - var(--jr-p)) * var(--jr-w) * -.235)); }
.jrnl.held .jr-book { cursor: grabbing; }
.jr-under { position: absolute; inset: 0; background: var(--jr-openImg) 0 0 / 100% 100% no-repeat; clip-path: inset(0 0 0 48.7%); filter: var(--jr-tint); }
/* the cover: the closed photo on the front, the open photo's left half (inside cover and first page) on the back */
.jr-cover { position: absolute; left: 48.7%; top: 2.2%; width: 47%; height: 79.3%; transform-style: preserve-3d; transform-origin: 0 50%;
  transform: translateZ(1px) rotateY(calc(var(--jr-p) * -180deg)); }
.jr-front, .jr-inside { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.jr-front { background: var(--jr-closedImg) 24.4% 27.8% / calc(600 / 518 * 100%) calc(820 / 748 * 100%) no-repeat;
  filter: var(--jr-tint) brightness(calc(1 - sin(var(--jr-p) * 180deg) * .35)) drop-shadow(calc(var(--jr-p) * -10px) 6px 8px rgb(0 0 0 / calc(.15 + sin(var(--jr-p) * 180deg) * .25))); }
.jr-leaf { position: absolute; left: 49.4%; top: 3.3%; width: 44%; height: 77%; transform-style: preserve-3d; transform-origin: 0 50%; transform: translateZ(.5px) rotateY(calc(var(--jr-q) * -180deg)); visibility: hidden; filter: var(--jr-tint); }
.jrnl.turning .jr-leaf, .jrnl.held.open .jr-leaf { visibility: visible; }
.jr-lf, .jr-lb { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; }
.jr-lf { background: var(--jr-openImg) 88.46% 14.4% / calc(1160 / 510 * 100%) calc(900 / 692 * 100%) no-repeat;
  box-shadow: calc(var(--jr-q) * -14px) 2px 12px rgb(0 0 0 / calc(sin(var(--jr-q) * 180deg) * .3)); }
.jr-lf::after, .jr-lb::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgb(0 0 0 / calc(sin(var(--jr-q) * 180deg) * .22)), transparent 40%, rgb(255 255 255 / calc(sin(var(--jr-q) * 180deg) * .12))); }
.jr-lb { transform: rotateY(180deg); background: var(--jr-openImg) 10% 14.4% / calc(1160 / 510 * 100%) calc(900 / 692 * 100%) no-repeat; }
.jr-inside { transform: rotateY(180deg); background: var(--jr-openImg) 3.25% 10.75% / calc(1160 / 545 * 100%) calc(900 / 714 * 100%) no-repeat;
  filter: var(--jr-tint) brightness(calc(1 - sin(var(--jr-p) * 180deg) * .3)); }`,
  mount: mountJournal,
  local: { closedImage: 'portfolio/media/journal-top-closed.webp', openImage: 'portfolio/media/journal-top-open.webp' },
  defaults: { closedImage: 'portfolio/media/journal-top-closed.webp', openImage: 'portfolio/media/journal-top-open.webp', size: 330, cover: '#a3241c', tilt: 14 },
  controls: [
    ['size', 'Size', 'range', 240, 560, 2, 'px'], ['tilt', 'Tilt', 'range', 0, 40, 1, '°'], ['cover', 'Leather', 'color'],
    ['closedImage', 'Closed Photo', 'text', 300], ['openImage', 'Open Photo', 'text', 300],
  ],
  props: { size: 'The open spread\'s width in px.', tilt: 'How far the book is tipped back.', cover: 'The leather colour.', closedImage: 'The closed-journal photo.', openImage: 'The open-journal photo.' },
};

export const MEDIA = [refineFrame, flipCard, tearTicket, shredder, gradientAscii, folderFloat, mediaCube, quiltCursor, inkCursor, neonCursor, fringeText, collageGlobe, letterCrumple, pixelBot, dioramaGlobe, glassCube, letterEnvelope, welcomeCard, cardDeck, journal];
