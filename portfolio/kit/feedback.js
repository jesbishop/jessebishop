// Telling people things, and lists they act on: tooltips, toasts, a code input, swipeable rows, a menu.
// Every mount function is self-contained (it's copied out as-is) and returns { set, replay, destroy }.

// ---- Warm Tooltip ---------------------------------------------------------------------------
function mountWarmTooltip(host, o) {
  const root = document.createElement('div');
  root.className = 'wt';
  root.setAttribute('role', 'toolbar');
  root.setAttribute('aria-label', 'Formatting');
  const TOOLS = [['Bold', '⌘B', '<b>B</b>'], ['Italic', '⌘I', '<i>I</i>'], ['Underline', '⌘U', '<u>U</u>'],
    ['Link', '⌘K', '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>'],
    ['Image', '', '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m5 17 4.5-4.5 3.5 3.5 2.5-2.5L20 18"/></svg>'],
    ['More options', '', '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/></svg>']];
  root.innerHTML = `${TOOLS.map(([n, k, g], i) => `<button type="button" class="wt-btn" data-i="${i}" aria-label="${n}" aria-keyshortcuts="${k.replace('⌘', 'Meta+')}">${g}</button>`).join('')}
    <span class="wt-tip" role="tooltip" id="wt-tip-${Math.random().toString(36).slice(2, 7)}"><span class="wt-text"></span><kbd></kbd></span>`;
  host.append(root);
  const tip = root.querySelector('.wt-tip'), tipText = tip.querySelector('.wt-text'), kbd = tip.querySelector('kbd'), btns = [...root.querySelectorAll('.wt-btn')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let warm = false, shown = -1, waitT = 0, coolT = 0;
  function style() { root.classList.toggle('below', o.side === 'bottom'); root.classList.toggle('glide', !!o.glide && !reduce); }
  function place(i, slide) {
    const b = btns[i];
    tipText.textContent = TOOLS[i][0]; kbd.textContent = TOOLS[i][1]; kbd.hidden = !TOOLS[i][1];
    const x = b.offsetLeft + b.offsetWidth / 2;
    tip.style.transition = slide ? '' : 'none';
    tip.style.setProperty('--x', `${x}px`);
    if (!slide) void tip.offsetWidth;
    tip.style.transition = '';
    btns.forEach((b2, j) => { if (j === i) b2.setAttribute('aria-describedby', tip.id); else b2.removeAttribute('aria-describedby'); });
  }
  // the first one waits; while the group is warm the rest open at once and the tip slides over
  function show(i) {
    clearTimeout(coolT); clearTimeout(waitT);
    if (warm) { place(i, shown >= 0); shown = i; root.classList.add('on'); return; }
    waitT = setTimeout(() => { warm = true; place(i, false); shown = i; root.classList.add('on'); }, o.delay);
  }
  function hide() {
    clearTimeout(waitT);
    root.classList.remove('on'); shown = -1;
    clearTimeout(coolT);
    coolT = setTimeout(() => { warm = false; }, o.cooldown);
  }
  root.addEventListener('pointerover', (e) => { const b = e.target.closest('.wt-btn'); if (b) show(+b.dataset.i); });
  root.addEventListener('pointerleave', hide);
  root.addEventListener('focusin', (e) => { const b = e.target.closest('.wt-btn'); if (b && b.matches(':focus-visible')) { warm = true; show(+b.dataset.i); } });
  root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) hide(); });
  root.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); const i = (btns.indexOf(document.activeElement) + d + btns.length) % btns.length; btns[i].focus(); }
    else if (e.key === 'Escape') hide();
  });
  root.addEventListener('click', (e) => { const b = e.target.closest('.wt-btn'); if (b && +b.dataset.i < 3) b.classList.toggle('pressed'); });
  style();
  if (o.still) { root.style.pointerEvents = 'none'; btns.forEach((b) => { b.tabIndex = -1; }); requestAnimationFrame(() => { place(5, false); root.classList.add('on'); }); }
  return {
    set(p) { o = { ...o, ...p }; style(); },
    replay() {
      warm = false; hide();
      [0, 1, 2, 3, 4, 5].forEach((i, n) => setTimeout(() => root.isConnected && show(i), 200 + (n ? o.delay + n * 260 : 0)));
      setTimeout(() => root.isConnected && hide(), 200 + o.delay + 6 * 260 + 500);
    },
    destroy() { clearTimeout(waitT); clearTimeout(coolT); root.remove(); },
  };
}

export const warmTooltip = {
  id: 'warm-tooltip', name: 'Warm Tooltip', category: 'Feedback', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Toolbar tooltips where the first label waits, then siblings open instantly while the group is warm, with one tip that glides between buttons.',
  about: 'a small formatting toolbar (bold, italic, underline, link, image, more) with a single shared tooltip. Hovering the first button waits a beat before the tooltip appears; once it has, the group is "warm": moving to any sibling shows its label instantly, and the one tooltip glides over and resizes rather than blinking out and in. Leaving the toolbar hides it, and it stays warm for a short cool-down so coming straight back is instant too. Tooltips show the keyboard shortcut in a small key cap. Keyboard focus shows them straight away.',
  feel: (s) => `First tooltip after ${s.delay}ms; warm for ${s.cooldown}ms after leaving. Tooltips sit ${s.side === 'bottom' ? 'below' : 'above'} the buttons and ${s.glide ? 'glide between them' : 'jump between them'}. Arrow keys move along the toolbar.`,
  css: `.wt { position: relative; display: inline-flex; gap: 2px; padding: 4px; border-radius: 12px; font-family: inherit; background: color-mix(in srgb, currentColor 6%, transparent); }
.wt-btn { appearance: none; margin: 0; border: 0; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 8px; font: inherit; font-size: 15px; color: inherit; background: none; cursor: pointer; opacity: .75; }
.wt-btn:hover, .wt-btn.pressed { opacity: 1; background: color-mix(in srgb, currentColor 9%, transparent); }
.wt-btn:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
.wt-btn svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.wt-btn circle { fill: currentColor; stroke: none; } .wt-btn rect + circle { fill: none; stroke: currentColor; }
.wt-tip { position: absolute; left: 0; bottom: calc(100% + 8px); display: inline-flex; align-items: center; gap: 6px; padding: 5px 8px; border-radius: 7px; white-space: nowrap; pointer-events: none;
  font-size: 12px; font-weight: 500; color: inherit; background: currentColor; translate: calc(var(--x, 0px) - 50%) 4px; opacity: 0; scale: .92;
  transition: opacity .15s, scale .15s, translate .15s; }
.wt-tip > * { color: var(--kit-bg, #fff); }
.wt.below .wt-tip { bottom: auto; top: calc(100% + 8px); translate: calc(var(--x, 0px) - 50%) -4px; }
.wt.on .wt-tip { opacity: 1; scale: 1; translate: calc(var(--x, 0px) - 50%) 0; }
.wt.glide.on .wt-tip { transition: opacity .15s, scale .15s, translate .3s cubic-bezier(.3,1.25,.5,1); }
.wt-tip kbd { font: inherit; font-size: 11px; opacity: .6; }`,
  mount: mountWarmTooltip,
  defaults: { delay: 600, cooldown: 500, side: 'top', glide: true },
  controls: [['side', 'Side', 'select', [['top', 'Top'], ['bottom', 'Bottom']]], ['delay', 'First Delay', 'range', 0, 1500, 50, 'ms'], ['cooldown', 'Stays Warm', 'range', 0, 3000, 50, 'ms'], ['glide', 'Glide', 'toggle']],
  props: { delay: 'How long the first tooltip waits.', cooldown: 'How long the group stays warm after the pointer leaves.', glide: 'Slide the one tooltip between buttons instead of jumping.' },
};

// ---- Swipe Toast ----------------------------------------------------------------------------
function mountSwipeToast(host, o) {
  const root = document.createElement('div');
  root.className = 'st';
  root.innerHTML = '<button type="button" class="st-show"></button><ol class="st-stack" aria-live="polite"></ol>';
  host.append(root);
  const showBtn = root.querySelector('.st-show'), stack = root.querySelector('.st-stack');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let toasts = [], raf = 0, last = 0, paused = false, n = 0;
  const lines = () => String(o.messages).split(',').map((m) => m.split('|').map((x) => x.trim())).filter(([t]) => t);
  function layout() {
    // newest in front; older ones tuck behind, smaller, peeking out above (or fanned out while hovered)
    toasts.forEach((t, i) => {
      const k = toasts.length - 1 - i, open = paused;
      const y = open ? -k * 66 : -k * 10, s = open ? 1 : 1 - k * 0.05;
      t.el.style.setProperty('--ty', `${y + t.dy}px`);
      t.el.style.setProperty('--s', String(s));
      t.el.style.opacity = k > 2 ? '0' : String(1 - (open ? 0 : k * 0.15) - Math.max(0, t.dy) / 160);
      t.el.style.zIndex = String(10 + i);
      t.el.classList.toggle('drag', !!t.dragging);
    });
  }
  function add() {
    const [title, sub] = lines()[n++ % Math.max(1, lines().length)] || ['Done', ''];
    const el = document.createElement('li');
    el.className = 'st-toast';
    el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.7 2.7L16 9.5"/></svg><span><b></b><small></small></span><button type="button">Undo</button><i class="st-fuse"></i>`;
    el.querySelector('b').textContent = title; el.querySelector('small').textContent = sub || '';
    const t = { el, left: 1, dy: 0, dragging: false };
    el.querySelector('button').addEventListener('click', () => dismiss(t, 'up'));
    el.addEventListener('pointerdown', (e) => grab(t, e));
    stack.append(el);
    toasts.push(t);
    if (toasts.length > 4) dismiss(toasts[0], 'fade');
    if (!reduce) el.animate([{ translate: '0 30px', opacity: 0, scale: 0.9 }, { translate: '0 0', opacity: 1, scale: 1 }], { duration: 380, easing: 'cubic-bezier(.3,1.3,.5,1)' });
    layout(); run();
  }
  function dismiss(t, how) {
    toasts = toasts.filter((x) => x !== t);
    t.el.style.pointerEvents = 'none';
    const to = how === 'down' ? `0 ${t.dy + 120}px` : how === 'up' ? '0 -16px' : '0 0';
    if (!reduce) t.el.animate([{ translate: `0 ${t.dy}px`, opacity: t.el.style.opacity || 1 }, { translate: to, opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' }).onfinish = () => t.el.remove();
    else t.el.remove();
    t.dy = 0; layout();
  }
  // drag down to throw it away; up barely moves; a short drag springs back
  function grab(t, e) {
    if (e.target.closest('button')) return;
    const sy = e.clientY, st = e.timeStamp;
    t.dragging = true;
    t.el.setPointerCapture(e.pointerId);
    const move = (ev) => { const d = ev.clientY - sy; t.dy = d > 0 ? d : d * 0.15; layout(); };
    const up = (ev) => {
      t.el.removeEventListener('pointermove', move); t.el.removeEventListener('pointerup', up); t.el.removeEventListener('pointercancel', up);
      t.dragging = false;
      const v = t.dy / Math.max(1, ev.timeStamp - st);
      if (t.dy > 60 || v > 0.6) dismiss(t, 'down');
      else { t.dy = 0; layout(); }
    };
    t.el.addEventListener('pointermove', move); t.el.addEventListener('pointerup', up); t.el.addEventListener('pointercancel', up);
  }
  function frame(now) {
    const dt = Math.min(1 / 20, (now - last) / 1000 || 1 / 60);
    last = now;
    for (const t of [...toasts]) {
      if (!paused && !t.dragging) t.left -= dt / o.duration;
      t.el.style.setProperty('--left', String(Math.max(0, t.left)));
      if (t.left <= 0) dismiss(t, 'down');
    }
    raf = toasts.length ? requestAnimationFrame(frame) : 0;
  }
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  showBtn.addEventListener('click', add);
  stack.addEventListener('pointerenter', () => { paused = !!o.pause; layout(); });
  stack.addEventListener('pointerleave', () => { paused = false; layout(); });
  function style() { showBtn.textContent = o.buttonLabel; root.style.setProperty('--st-c', o.color); }
  style();
  if (o.still) { root.style.pointerEvents = 'none'; add(); add(); toasts.forEach((t, i) => { t.left = 0.4 + i * 0.3; t.el.style.setProperty('--left', String(t.left)); }); cancelAnimationFrame(raf); raf = 0; }
  return {
    set(p) { o = { ...o, ...p }; style(); },
    replay() { add(); setTimeout(() => root.isConnected && add(), 450); },
    destroy() { cancelAnimationFrame(raf); root.remove(); },
  };
}

export const swipeToast = {
  id: 'swipe-toast', name: 'Swipe Toast', category: 'Feedback', added: '2026-11-11', ratio: '4 / 3',
  desc: 'Toasts that stack, burn a thin fuse for their remaining time, fan out and pause when hovered, and swipe down to dismiss.',
  about: 'a "Show toast" button that drops toasts into a stack at the bottom: each one has a check, a title ("File archived") and a quiet subtitle, an Undo button, and a thin glowing fuse along its bottom edge that burns down for its remaining time. Newer toasts sit in front and older ones tuck behind, a little smaller, peeking out above. Hovering the stack fans them out and pauses every fuse. Dragging a toast down throws it away (with velocity), dragging up barely moves it, and a short drag springs back.',
  feel: (s) => `Each toast lasts ${s.duration}s; hover ${s.pause ? 'pauses and fans out the stack' : 'does nothing'}. A drag over 60px or a quick flick dismisses. The fuse colour is ${s.color}. The stack is an aria-live region.`,
  css: `.st { position: relative; width: 340px; height: 250px; display: flex; flex-direction: column; align-items: center; font-family: inherit; font-size: 13px; }
.st-show { appearance: none; margin: 8px 0 0; border: 0; padding: 7px 14px; border-radius: 999px; font: inherit; font-weight: 500; color: inherit; background: color-mix(in srgb, currentColor 8%, transparent); cursor: pointer; }
.st-show:hover { background: color-mix(in srgb, currentColor 13%, transparent); } .st-show:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.st-stack { list-style: none; margin: 0; padding: 0; position: absolute; left: 10px; right: 10px; bottom: 10px; height: 60px; }
.st-toast { position: absolute; inset: 0; display: flex; align-items: center; gap: 10px; padding: 0 10px 0 12px; border-radius: 14px; overflow: hidden; touch-action: none; cursor: grab;
  background: var(--kit-bg, #fff); box-shadow: 0 0 0 1px color-mix(in srgb, currentColor 9%, transparent), 0 10px 24px -8px rgb(0 0 0 / .22);
  translate: 0 var(--ty, 0px); scale: var(--s, 1); transform-origin: top center; transition: translate .4s cubic-bezier(.3,1.2,.5,1), scale .4s, opacity .3s; }
.st-toast.drag { transition: none; cursor: grabbing; }
.st-toast > svg { width: 20px; height: 20px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.st-toast span { flex: 1; display: grid; } .st-toast b { font-weight: 600; } .st-toast small { font-size: 12px; opacity: .55; }
.st-toast button { appearance: none; margin: 0; border: 0; padding: 5px 10px; border-radius: 7px; font: inherit; font-size: 12px; font-weight: 600; color: inherit; background: color-mix(in srgb, currentColor 9%, transparent); cursor: pointer; }
.st-toast button:hover { background: color-mix(in srgb, currentColor 15%, transparent); }
.st-fuse { position: absolute; left: 12px; right: 12px; bottom: 0; height: 2px; border-radius: 2px; background: var(--st-c, #f76b15); transform-origin: left; transform: scaleX(var(--left, 1)); }
.st-fuse::after { content: ''; position: absolute; right: -2px; top: -2px; width: 6px; height: 6px; border-radius: 50%; background: #ffd9a8; box-shadow: 0 0 6px 2px var(--st-c, #f76b15); transform: scaleX(calc(1 / max(var(--left, 1), .02))); }`,
  mount: mountSwipeToast,
  defaults: { duration: 5, pause: true, color: '#f76b15', buttonLabel: 'Show toast', messages: 'File archived | Moved to Archive, Link copied | Anyone with it can view, Draft saved | 2 minutes ago' },
  controls: [['duration', 'Lasts', 'range', 2, 15, 0.5, 's'], ['pause', 'Hover Pauses', 'toggle'], ['color', 'Fuse', 'color'], ['buttonLabel', 'Button', 'text', 24], ['messages', 'Messages', 'text', 200]],
  props: { duration: 'Seconds each toast stays.', pause: 'Hovering the stack fans it out and pauses the fuses.', messages: 'Toast texts as "Title | subtitle", comma separated; they take turns.' },
};

// ---- Code Slots -----------------------------------------------------------------------------
function mountCodeSlots(host, o) {
  const root = document.createElement('div');
  root.className = 'cs';
  root.innerHTML = '<div class="cs-slots" aria-hidden="true"></div><input class="cs-input" inputmode="numeric" autocomplete="one-time-code" aria-label="One-time code"><span class="cs-ok" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span><p class="cs-msg" aria-live="polite"></p>';
  host.append(root);
  const slotsEl = root.querySelector('.cs-slots'), input = root.querySelector('input'), msg = root.querySelector('.cs-msg');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let slots = [], value = '', resetT = 0;
  function build() {
    const n = Math.round(o.length);
    input.maxLength = n;
    slotsEl.replaceChildren(...Array.from({ length: n }, (_, i) => {
      const s = document.createElement('span');
      s.className = 'cs-slot';
      if (o.split && n === 6 && i === 3) s.classList.add('gap');
      s.innerHTML = '<b></b><i class="cs-caret"></i>';
      return s;
    }));
    slots = [...slotsEl.children];
    root.style.setProperty('--cs-r', `${o.radius}px`);
    render('');
  }
  function render(next, stagger = 0) {
    const prev = value;
    value = next.replace(/\D/g, '').slice(0, slots.length);
    slots.forEach((s, i) => {
      const d = value[i] || '', b = s.firstElementChild;
      if (b.textContent !== d) {
        b.textContent = d;
        // a new digit springs up into its slot; a deleted one just goes
        if (d && !reduce) b.animate([{ translate: '0 60%', scale: 0.4, opacity: 0 }, { translate: '0 -8%', scale: 1.15, opacity: 1, offset: 0.6 }, { translate: '0 0', scale: 1 }], { duration: 380, delay: stagger * (i - prev.length), easing: 'ease-out', fill: 'backwards' });
      }
      s.classList.toggle('filled', !!d);
      s.classList.toggle('active', document.activeElement === input && i === Math.min(value.length, slots.length - 1) && !root.classList.contains('ok'));
    });
    input.value = value;
    if (value.length === slots.length) setTimeout(() => complete(), stagger * slots.length + 200);
  }
  function complete() {
    if (value.length !== slots.length || root.classList.contains('ok')) return;
    const good = !o.code || value === String(o.code);
    if (good) {
      // the slots close ranks into one bar with a check
      root.classList.add('ok'); msg.textContent = o.okLabel; input.blur();
      clearTimeout(resetT); resetT = setTimeout(reset, 2600);
    } else {
      msg.textContent = o.wrongLabel;
      if (!reduce) slotsEl.animate([0, -10, 9, -6, 4, -2, 0].map((x) => ({ translate: `${x}px 0` })), { duration: 420 });
      root.classList.add('bad');
      setTimeout(() => { root.classList.remove('bad'); render(''); }, 700);
    }
  }
  function reset() { if (!root.isConnected) return; root.classList.remove('ok'); msg.textContent = ''; render(''); }
  input.addEventListener('input', () => { if (!root.classList.contains('ok')) render(input.value); });
  input.addEventListener('paste', (e) => { e.preventDefault(); if (!root.classList.contains('ok')) render((e.clipboardData?.getData('text') || ''), 60); });
  input.addEventListener('focus', () => render(value)); input.addEventListener('blur', () => render(value));
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') render(''); });
  build();
  if (o.still) { root.style.pointerEvents = 'none'; input.tabIndex = -1; render('221'); slots[3].classList.add('active'); }
  return {
    set(p) { const re = p.length !== o.length || p.split !== o.split; o = { ...o, ...p }; if (re) build(); root.style.setProperty('--cs-r', `${o.radius}px`); },
    replay() {
      reset(); input.focus({ preventScroll: true });
      const code = (o.code ? String(o.code) : '424242').padEnd(slots.length, '7').slice(0, slots.length);
      [...code.slice(0, 2)].forEach((c, i) => setTimeout(() => render(value + c), 250 + i * 260));
      setTimeout(() => render(code, 60), 250 + 2 * 260 + 400);
    },
    destroy() { clearTimeout(resetT); root.remove(); },
  };
}

export const codeSlots = {
  id: 'code-slots', name: 'Code Slots', category: 'Controls', added: '2026-11-11', ratio: '4 / 3',
  desc: 'One-time code input whose digits spring into their slots, with paste and SMS autofill. A right code closes the slots into a check; a wrong one shakes.',
  about: 'a one-time code input of six square slots (split 3 and 3). Typing puts each digit into the next slot with a small spring up from below; the active slot shows a blinking caret. Pasting or SMS autofill fills them one after another in a quick ripple. When the code is complete and right, the slots close ranks into a single ink bar with a check; when it\'s wrong, they shake and clear. It\'s one real input (autocomplete="one-time-code", numeric keyboard) behind the slots.',
  feel: (s) => `${s.length} slots${s.split && s.length === 6 ? ' in two groups of three' : ''}, radius ${s.radius}px. ${s.code ? `Only ${s.code} is accepted.` : 'Any complete code is accepted.'} Pasted digits land 60ms apart.`,
  css: `.cs { position: relative; display: grid; justify-items: center; gap: 12px; font-family: inherit; }
.cs-slots { display: flex; gap: 8px; transition: gap .4s cubic-bezier(.3,1.2,.5,1); }
.cs-slot { position: relative; width: 40px; height: 48px; display: grid; place-items: center; border-radius: var(--cs-r, 10px); font-size: 20px; font-weight: 600; font-variant-numeric: tabular-nums;
  background: color-mix(in srgb, currentColor 7%, transparent); box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 10%, transparent); transition: box-shadow .2s, background-color .3s, border-radius .4s, margin .4s; }
.cs-slot.gap { margin-left: 10px; }
.cs-slot.filled { background: color-mix(in srgb, currentColor 11%, transparent); }
.cs-slot.active { box-shadow: inset 0 0 0 2px currentColor; }
.cs-caret { position: absolute; width: 1.5px; height: 20px; background: currentColor; opacity: 0; }
.cs-slot.active:not(.filled) .cs-caret { animation: cs-blink 1s steps(1) infinite; }
.cs-input { position: absolute; inset: 0; width: 100%; height: 48px; opacity: 0; border: 0; padding: 0; caret-color: transparent; font-size: 16px; cursor: text; }
.cs.ok .cs-slots { gap: 0; }
.cs.ok .cs-slot { margin: 0; border-radius: 0; background: currentColor; box-shadow: none; }
.cs.ok .cs-slot:first-child { border-radius: var(--cs-r, 10px) 0 0 var(--cs-r, 10px); } .cs.ok .cs-slot:last-child { border-radius: 0 var(--cs-r, 10px) var(--cs-r, 10px) 0; }
.cs.ok .cs-slot b { opacity: 0; transition: opacity .2s; }
.cs-ok { position: absolute; top: 12px; left: 50%; translate: -50% 0; color: var(--kit-bg, #fff); opacity: 0; scale: .4; pointer-events: none; transition: opacity .25s .25s, scale .4s .25s cubic-bezier(.3,1.6,.5,1); }
.cs-ok svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
.cs.ok .cs-ok { opacity: 1; scale: 1; }
.cs.bad .cs-slot { box-shadow: inset 0 0 0 2px #e5484d; }
.cs-msg { margin: 0; min-height: 1.2em; font-size: 12px; opacity: .55; }
@keyframes cs-blink { 50% { opacity: 1; } }`,
  mount: mountCodeSlots,
  defaults: { length: 6, split: true, radius: 10, code: '', okLabel: 'Verified', wrongLabel: 'That code didn\'t work' },
  controls: [['length', 'Digits', 'range', 4, 8, 1], ['radius', 'Radius', 'range', 0, 24, 1, 'px'], ['split', 'Split 3 + 3', 'toggle'], ['code', 'Correct Code', 'text', 8], ['okLabel', 'Success Text', 'text', 30], ['wrongLabel', 'Error Text', 'text', 40]],
  props: { length: 'How many digits.', split: 'Put a gap in the middle of a six-digit code.', code: 'The only code accepted; empty accepts any complete code.' },
};

// ---- Swipe Row ------------------------------------------------------------------------------
function mountSwipeRow(host, o) {
  const root = document.createElement('ul');
  root.className = 'sr';
  host.append(root);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICONS = ['<path d="M7 4h7l4 4v12H7z"/><path d="M14 4v4h4M10 12h5M10 15.5h5"/>', '<path d="M3 13.5 21 7l-4.5 12-3.5-5-5 3 1-5z"/>', '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 9h6M9 12.5h6M9 16h3"/>'];
  function build() {
    const rows = String(o.rows).split(';').map((r) => r.split('|').map((x) => x.trim())).filter(([t]) => t).slice(0, 5);
    root.replaceChildren(...rows.map(([title, sub, meta], i) => {
      const li = document.createElement('li');
      li.className = 'sr-row';
      li.innerHTML = `<div class="sr-actions"><button type="button" class="sr-act pin" tabindex="-1"><svg viewBox="0 0 24 24"><path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/></svg>Pin</button><span class="sr-fill"></span>
        <button type="button" class="sr-act arch" tabindex="-1"><svg viewBox="0 0 24 24"><path d="M4 7h16v3H4zM5.5 10v8.5h13V10M10 13.5h4"/></svg>Archive</button>
        <button type="button" class="sr-act del" tabindex="-1"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4.5h4V7M6.5 7l1 12.5h9l1-12.5"/></svg>Delete</button></div>
        <div class="sr-face" tabindex="0"><span class="sr-ic"><svg viewBox="0 0 24 24">${ICONS[i % 3]}</svg></span><span class="sr-txt"><b></b><small></small></span><span class="sr-meta"></span></div>`;
      li.querySelector('b').textContent = title; li.querySelector('small').textContent = sub || ''; li.querySelector('.sr-meta').textContent = meta || '';
      wire(li);
      return li;
    }));
  }
  function wire(li) {
    const face = li.querySelector('.sr-face');
    let x = 0, sx = 0, drag = false, base = 0;
    const W = () => li.offsetWidth, OPEN = -150, PIN = 80;
    function paint(animate) {
      face.style.transition = animate && !reduce ? '' : 'none';
      face.style.transform = `translateX(${x}px)`;
      const w = W(), p = Math.min(1, -x / 150);
      li.style.setProperty('--p', p.toFixed(3));
      li.style.setProperty('--pin', Math.min(1, Math.max(0, x / PIN)).toFixed(3));
      // past the full-swipe point the delete action takes over the whole row
      li.classList.toggle('full', -x > w * o.full);
    }
    function settle() {
      if (-x > W() * o.full) return remove();
      if (x > PIN) { li.classList.toggle('pinned'); x = 0; }
      else x = -x > 70 ? OPEN : 0;
      paint(true);
    }
    function remove() {
      x = -W() - 20; paint(true);
      li.classList.add('gone');
      setTimeout(() => {
        if (reduce) { li.remove(); return; }
        li.animate([{ height: `${li.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0, marginTop: '-6px' }], { duration: 260, easing: 'ease-in' }).onfinish = () => li.remove();
      }, 220);
    }
    face.addEventListener('pointerdown', (e) => { drag = true; sx = e.clientX; base = x; face.setPointerCapture(e.pointerId); });
    face.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const d = base + e.clientX - sx;
      x = d > 0 ? Math.min(PIN + 30, d * 0.6) : d;
      paint(false);
    });
    const up = () => { if (drag) { drag = false; settle(); } };
    face.addEventListener('pointerup', up); face.addEventListener('pointercancel', up);
    face.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { x = x === OPEN ? 0 : OPEN; paint(true); }
      else if (e.key === 'ArrowRight' || e.key === 'Escape') { x = 0; paint(true); }
      else if (e.key === 'Delete' || e.key === 'Backspace') remove();
    });
    li.querySelector('.del').addEventListener('click', remove);
    li.querySelector('.arch').addEventListener('click', remove);
    li._swipe = (to) => { x = to; paint(true); };
    li._remove = remove;
  }
  build();
  if (o.still) { root.style.pointerEvents = 'none'; root.querySelectorAll('.sr-face').forEach((f) => { f.tabIndex = -1; }); requestAnimationFrame(() => root.children[0]?._swipe(-150)); }
  return {
    set(p) { const re = p.rows !== o.rows; o = { ...o, ...p }; if (re) build(); },
    replay() {
      build();
      const first = root.children[0], second = root.children[1];
      setTimeout(() => first?._swipe(-150), 300);
      setTimeout(() => first?._swipe(0), 1300);
      setTimeout(() => second?._remove(), 1800);
    },
    destroy() { root.remove(); },
  };
}

export const swipeRow = {
  id: 'swipe-row', name: 'Swipe Row', category: 'Lists', added: '2026-11-11', ratio: '4 / 3',
  desc: 'List rows that swipe open to reveal actions that grow in as you pull, delete on a full swipe, and pin on a swipe the other way.',
  about: 'a list of rows (an icon tile, a title with a quiet subtitle, and a meta value on the right). Swiping a row left slides it over to reveal Archive and Delete behind it; the actions scale and fade in as they are uncovered. Let go past halfway and it stays open; swipe past the full-swipe point and Delete stretches across the whole row, then the row slides away and the list closes up. Swiping right reveals a yellow Pin that toggles a pin mark. Keyboard: Left opens, Right closes, Delete removes.',
  feel: (s) => `A full swipe is ${Math.round(s.full * 100)}% of the row's width. Rows open to 150px. Archive and Delete both remove the row in this demo.`,
  css: `.sr { list-style: none; margin: 0; padding: 0; width: 340px; display: grid; gap: 6px; font-family: inherit; font-size: 13px; }
.sr-row { position: relative; border-radius: 12px; overflow: hidden; }
.sr-actions { position: absolute; inset: 0; display: flex; justify-content: flex-end; align-items: stretch; }
.sr-act { appearance: none; margin: 0; border: 0; width: 75px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; font: inherit; font-size: 11px; font-weight: 600; color: #fff; cursor: pointer;
  opacity: var(--p, 0); transition: width .25s cubic-bezier(.3,1.3,.5,1); }
.sr-act svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; scale: calc(.5 + var(--p, 0) * .5); }
.sr-act.arch { background: #0090ff; } .sr-act.del { background: #e5484d; }
.sr-act.pin { position: absolute; left: 0; top: 0; bottom: 0; width: 80px; background: #ffb224; opacity: var(--pin, 0); }
.sr-act.pin svg { scale: calc(.5 + var(--pin, 0) * .5); }
.sr-fill { flex: 1; }
.sr-row.full .sr-act.arch { width: 0; padding: 0; overflow: hidden; } .sr-row.full .sr-act.del { width: 100%; }
.sr-face { position: relative; display: flex; align-items: center; gap: 10px; padding: 9px 12px 9px 9px; background: color-mix(in srgb, currentColor 6%, var(--kit-bg, #fff)); touch-action: pan-y; cursor: grab; outline: none;
  transition: transform .35s cubic-bezier(.3,1.2,.5,1); }
.sr-face:focus-visible { box-shadow: inset 0 0 0 2px currentColor; }
.sr-ic { width: 32px; height: 32px; flex: none; display: grid; place-items: center; border-radius: 8px; background: color-mix(in srgb, currentColor 8%, transparent); }
.sr-ic svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.sr-txt { flex: 1; display: grid; min-width: 0; } .sr-txt b { font-weight: 600; } .sr-txt small { font-size: 12px; opacity: .5; }
.sr-meta { font-size: 12px; opacity: .5; font-variant-numeric: tabular-nums; }
.sr-row.pinned .sr-txt b::after { content: ' •'; color: #ffb224; }`,
  mount: mountSwipeRow,
  defaults: { full: 0.7, rows: 'Design review notes | Edited 2 min ago | 4:12; Flight to Lisbon | Gate changes to B12 | Tue; Invoice #1042 | Due in 3 days | $1,240' },
  controls: [['full', 'Full Swipe', 'range', 0.5, 0.9, 0.05, '×'], ['rows', 'Rows', 'text', 240]],
  props: { full: 'How far, as a share of the row, counts as a full swipe that deletes.', rows: 'Rows as "Title | subtitle | meta", separated by semicolons.' },
};

// ---- Branched Menu --------------------------------------------------------------------------
function mountBranchedMenu(host, o) {
  const root = document.createElement('nav');
  root.className = 'bm';
  root.innerHTML = '<svg class="bm-lines" aria-hidden="true"><path class="bm-trunk"/><g class="bm-twigs"></g><path class="bm-trace"/></svg><div class="bm-tree"></div>';
  host.append(root);
  const svg = root.querySelector('svg'), tree = root.querySelector('.bm-tree'), trunk = root.querySelector('.bm-trunk'), twigs = root.querySelector('.bm-twigs'), trace = root.querySelector('.bm-trace');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pick = null, raf = 0, until = 0;
  function build() {
    const sections = String(o.sections).split(';').map((s) => s.split(':')).filter(([h]) => h && h.trim()).slice(0, 4);
    tree.replaceChildren(...sections.map(([h, items = ''], si) => {
      const sec = document.createElement('section');
      sec.className = 'bm-sec open';
      sec.innerHTML = '<button type="button" class="bm-head" aria-expanded="true"><span></span><svg viewBox="0 0 16 16"><path d="M4.5 6.5 8 10l3.5-3.5"/></svg></button><ul class="bm-items"></ul>';
      sec.querySelector('.bm-head span').textContent = h.trim();
      const ul = sec.querySelector('ul');
      items.split(',').map((x) => x.trim()).filter(Boolean).forEach((name, i) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = '#'; a.textContent = name;
        if (si === 1 && i === 0 && !pick) pick = a;
        li.append(a); ul.append(li);
      });
      return sec;
    }));
    tree.querySelectorAll('a').forEach((a) => a.toggleAttribute('aria-current', a === pick));
    root.style.setProperty('--bm-c', o.color);
    follow(0);
  }
  // the lines: a trunk down the left, a curved twig to each item, and the path to the chosen one traced over them
  function draw() {
    const W = root.offsetWidth, H = root.offsetHeight, x = 7, r = o.curve;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    // everything inside is measured from the menu itself (its nearest positioned ancestor)
    const ys = [...tree.querySelectorAll('.bm-sec')].map((sec) => {
      const ul = sec.querySelector('.bm-items'), bottom = ul.offsetTop + ul.offsetHeight;
      return { top: ul.offsetTop, links: [...ul.querySelectorAll('a')].map((a) => { const y = a.offsetTop + a.offsetHeight / 2; return { a, y, vis: y < bottom }; }) };
    });
    let d = '', tw = '', tr = '';
    for (const s of ys) {
      const vis = s.links.filter((l) => l.vis);
      if (!vis.length) continue;
      const last = vis[vis.length - 1].y;
      d += `M${x} ${s.top}V${last - r}`;
      for (const l of vis) tw += `M${x} ${l.y - r}Q${x} ${l.y} ${x + r} ${l.y}H${x + 14}`;
      const chosen = vis.find((l) => l.a === pick);
      if (chosen) tr = `M${x} ${s.top}V${chosen.y - r}Q${x} ${chosen.y} ${x + r} ${chosen.y}H${x + 14}`;
    }
    trunk.setAttribute('d', d); twigs.innerHTML = `<path d="${tw}"/>`;
    if (trace.getAttribute('d') !== tr) {
      trace.setAttribute('d', tr);
      const len = tr ? trace.getTotalLength() : 0;
      trace.style.strokeDasharray = `${len} ${len}`;
      if (!reduce && tr && !drawing) { trace.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: o.trace * 1000, easing: 'cubic-bezier(.5,0,.2,1)' }); }
    }
  }
  let drawing = false;
  // keep the lines glued to the items while sections open and close
  function follow(ms) {
    until = performance.now() + ms;
    drawing = ms > 0;
    const step = () => { draw(); if (performance.now() < until) raf = requestAnimationFrame(step); else { raf = 0; drawing = false; } };
    cancelAnimationFrame(raf); step();
  }
  function choose(a) {
    if (!a || a === pick) return;
    pick = a;
    tree.querySelectorAll('a').forEach((x) => x.toggleAttribute('aria-current', x === a));
    trace.removeAttribute('d'); drawing = false; draw();
  }
  root.addEventListener('click', (e) => {
    const head = e.target.closest('.bm-head'), a = e.target.closest('a');
    if (a) { e.preventDefault(); choose(a); }
    if (head) {
      const sec = head.parentElement, open = !sec.classList.contains('open');
      sec.classList.toggle('open', open); head.setAttribute('aria-expanded', String(open));
      const ul = sec.querySelector('.bm-items');
      ul.style.height = open ? `${ul.scrollHeight}px` : '0px';
      follow(460);
    }
  });
  const ro = new ResizeObserver(() => draw());
  ro.observe(root);
  build();
  requestAnimationFrame(() => tree.querySelectorAll('.bm-items').forEach((ul) => { ul.style.height = `${ul.scrollHeight}px`; }));
  if (o.still) root.style.pointerEvents = 'none';
  return {
    set(p) { const re = p.sections !== o.sections; o = { ...o, ...p }; if (re) { pick = null; build(); requestAnimationFrame(() => tree.querySelectorAll('.bm-items').forEach((ul) => { ul.style.height = `${ul.scrollHeight}px`; })); } else { root.style.setProperty('--bm-c', o.color); draw(); } },
    replay() {
      const links = [...tree.querySelectorAll('.bm-sec.open a')];
      [1, links.length - 2, 2].forEach((i, n) => setTimeout(() => root.isConnected && choose(links[i]), n * (o.trace * 1000 + 350)));
    },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); root.remove(); },
  };
}

export const branchedMenu = {
  id: 'branched-menu', name: 'Branched Menu', category: 'Navigation', added: '2026-11-11', ratio: '3 / 4',
  desc: 'Collapsible menu that branches each section from a trunk and traces a coloured line down the tree to whatever you pick.',
  about: 'a documentation-style side menu: section headings ("Getting started", "Components") that collapse, each with its items. A thin trunk runs down the left of each section and every item hangs off it on a small curved twig. Choosing an item traces a coloured line from the top of its section, down the trunk and round its twig to the item, which goes bold; picking another retraces it. Opening and closing a section animates its height and the lines follow along.',
  feel: (s) => `Twigs curve with a ${s.curve}px radius; the trace takes ${s.trace}s and is ${s.color}. Each heading is a button with aria-expanded; the chosen item has aria-current.`,
  css: `.bm { position: relative; width: 240px; font-family: inherit; font-size: 13px; }
.bm-lines { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; fill: none; stroke-linecap: round; }
.bm-trunk, .bm-twigs path { stroke: currentColor; stroke-width: 1.2; opacity: .18; }
.bm-trace { stroke: var(--bm-c, #0090ff); stroke-width: 1.8; }
.bm-tree { display: grid; gap: 4px; }
.bm-head { appearance: none; margin: 0; border: 0; display: flex; align-items: center; justify-content: space-between; width: 100%; padding: 6px 4px; border-radius: 6px; font: inherit; font-weight: 600; color: inherit; background: none; cursor: pointer; }
.bm-head:hover { background: color-mix(in srgb, currentColor 6%, transparent); } .bm-head:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
.bm-head svg { width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; opacity: .5; transition: rotate .3s; }
.bm-sec:not(.open) .bm-head svg { rotate: -90deg; }
.bm-items { list-style: none; margin: 0; padding: 0 0 4px; overflow: hidden; transition: height .45s cubic-bezier(.3,1,.4,1); }
.bm-items a { display: block; margin-left: 24px; padding: 5px 8px; border-radius: 6px; color: inherit; text-decoration: none; opacity: .6; transition: opacity .2s, background-color .2s; }
.bm-items a:hover { opacity: 1; background: color-mix(in srgb, currentColor 6%, transparent); }
.bm-items a:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
.bm-items a[aria-current] { opacity: 1; font-weight: 600; color: var(--bm-c, #0090ff); }`,
  mount: mountBranchedMenu,
  defaults: { sections: 'Getting started: Installation, Quick start, Configuration, Theming; Components: Buttons, Typography, Overlays, Toasts', curve: 8, trace: 0.7, color: '#0090ff' },
  controls: [['curve', 'Twig Curve', 'range', 2, 14, 1, 'px'], ['trace', 'Trace Time', 'range', 0.2, 1.6, 0.05, 's'], ['color', 'Trace', 'color'], ['sections', 'Sections', 'text', 300]],
  props: { sections: 'Sections as "Heading: item, item", separated by semicolons.', curve: 'Radius of the curve where each twig leaves the trunk.', trace: 'How long the line takes to reach your pick.' },
};

export const FEEDBACK = [warmTooltip, swipeToast, codeSlots, swipeRow, branchedMenu];
