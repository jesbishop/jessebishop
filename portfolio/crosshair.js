// Crosshair lab: a crosshair cursor with live coordinates that locks onto links,
// buttons and headings and measures them. Ask the AI for a look ("red dashed
// sniper scope") or tune the sliders, then copy it for an agent. The component's
// CSS and mount function below are also exactly what "Copy for AI" hands over.

import { mountLab, store } from './complab.js';
import { installCommand, usageSnippet } from './kit/react.js';

// ---- the component: one stylesheet + one function, used here and in the copied code ----
const XH_CSS = `.xh { position: absolute; inset: 0; z-index: 5; pointer-events: none; overflow: hidden; opacity: 0; transition: opacity .2s; }
.xh.page { position: fixed; z-index: 9999; }
.xh.on { opacity: 1; }
.xh-l { position: absolute; left: 0; top: 0; opacity: var(--xh-o); will-change: transform; }
.xh-h { height: 0; border-top: var(--xh-t) var(--xh-s) currentColor; }
.xh-v { width: 0; border-left: var(--xh-t) var(--xh-s) currentColor; }
.xh-h.a { -webkit-mask: linear-gradient(to right, rgb(0 0 0 / calc(1 - var(--xh-f))), #000); mask: linear-gradient(to right, rgb(0 0 0 / calc(1 - var(--xh-f))), #000); }
.xh-h.b { -webkit-mask: linear-gradient(to left, rgb(0 0 0 / calc(1 - var(--xh-f))), #000); mask: linear-gradient(to left, rgb(0 0 0 / calc(1 - var(--xh-f))), #000); }
.xh-v.a { -webkit-mask: linear-gradient(to bottom, rgb(0 0 0 / calc(1 - var(--xh-f))), #000); mask: linear-gradient(to bottom, rgb(0 0 0 / calc(1 - var(--xh-f))), #000); }
.xh-v.b { -webkit-mask: linear-gradient(to top, rgb(0 0 0 / calc(1 - var(--xh-f))), #000); mask: linear-gradient(to top, rgb(0 0 0 / calc(1 - var(--xh-f))), #000); }
.xh-tag { position: absolute; left: 0; top: 0; padding: 3px 5px; border-radius: 4px; font: 600 10px/1 ui-monospace, SFMono-Regular, Menlo, monospace; font-variant-numeric: tabular-nums; white-space: nowrap;
  background: color-mix(in srgb, currentColor 14%, transparent); }
.xh-box { position: absolute; left: 0; top: 0; opacity: 0; transition: opacity .15s;
  --k: 10px; --b: max(1.5px, var(--xh-t));
  background: linear-gradient(currentColor 0 0) 0 0 / var(--k) var(--b), linear-gradient(currentColor 0 0) 0 0 / var(--b) var(--k),
    linear-gradient(currentColor 0 0) 100% 0 / var(--k) var(--b), linear-gradient(currentColor 0 0) 100% 0 / var(--b) var(--k),
    linear-gradient(currentColor 0 0) 0 100% / var(--k) var(--b), linear-gradient(currentColor 0 0) 0 100% / var(--b) var(--k),
    linear-gradient(currentColor 0 0) 100% 100% / var(--k) var(--b), linear-gradient(currentColor 0 0) 100% 100% / var(--b) var(--k);
  background-repeat: no-repeat; }
.xh.hit .xh-box { opacity: 1; }
.xh-size { position: absolute; left: 50%; top: calc(100% + 6px); transform: translateX(-50%); padding: 3px 6px; border-radius: 4px; font: 600 10px/1 ui-monospace, SFMono-Regular, Menlo, monospace; white-space: nowrap;
  background: currentColor; }
.xh-size b { font-weight: 600; color: var(--xh-ink, #fff); }
.xh-ring { position: absolute; left: 0; top: 0; width: 44px; height: 44px; margin: -22px 0 0 -22px; border: var(--xh-t) solid currentColor; border-radius: 50%; animation: xh-pulse .5s cubic-bezier(.2, .8, .2, 1) forwards; }
@keyframes xh-pulse { from { scale: .15; opacity: 1; } to { scale: 1; opacity: 0; } }
.xh-nocursor, .xh-nocursor * { cursor: none !important; }`;

// mounts the crosshair on `scope` (an element, or the whole page when o.scope is 'page')
function mountCrosshair(scope, o) {
  const page = o.scope === 'page', host = page ? document.body : scope;
  const el = document.createElement('div');
  el.className = page ? 'xh page' : 'xh';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<i class="xh-l xh-h a"></i><i class="xh-l xh-h b"></i><i class="xh-l xh-v a"></i><i class="xh-l xh-v b"></i>' +
    '<div class="xh-box"><span class="xh-size"><b></b></span></div><span class="xh-tag"></span><span class="xh-tag"></span>';
  host.append(el);
  const [ha, hb, va, vb] = el.querySelectorAll('.xh-l'), box = el.querySelector('.xh-box'), size = el.querySelector('.xh-size b');
  const [tx, ty] = el.querySelectorAll('.xh-tag');
  const TARGETS = 'a, button, h1, h2, h3, [data-crosshair-target]';
  let px = 0, py = 0, x = 0, y = 0, inside = false, raf = 0, hit = null, b = null;

  const rect = () => (page ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : scope.getBoundingClientRect());
  function style() {
    el.style.cssText = `color:${o.color === 'auto' ? 'inherit' : o.color};--xh-t:${o.thickness}px;--xh-s:${o.lineStyle};--xh-o:${o.opacity};--xh-f:${o.fade};mix-blend-mode:${o.blend}`;
    // the size label's text: whichever of black/white reads on the line colour
    const m = getComputedStyle(el).color.match(/\d+/g) || [0, 0, 0];
    el.style.setProperty('--xh-ink', m[0] * 0.3 + m[1] * 0.59 + m[2] * 0.11 > 150 ? '#111' : '#fff');
    tx.hidden = ty.hidden = !o.coordinates;
    (page ? document.documentElement : scope).classList.toggle('xh-nocursor', !!o.hideCursor);
  }
  function frame() {
    const r = rect(), W = r.width, H = r.height, g = o.gap, t = o.thickness;
    let gx = px, gy = py;
    if (hit && hit.isConnected) {
      const h = hit.getBoundingClientRect();
      const to = { x: h.left - r.left - 6, y: h.top - r.top - 6, w: h.width + 12, h: h.height + 12, W: h.width, H: h.height };
      if (!b) b = { ...to, x: px - 4, y: py - 4, w: 8, h: 8 };
      if (o.target === 'lock') { gx = to.x + to.w / 2; gy = to.y + to.h / 2; }
      const k = 1 - Math.min(o.smoothing, 0.9) * 0.8;
      for (const p of ['x', 'y', 'w', 'h']) b[p] += (to[p] - b[p]) * k;
      box.style.cssText = `transform:translate(${b.x}px,${b.y}px);width:${b.w}px;height:${b.h}px`;
      size.textContent = `${Math.round(to.W)} × ${Math.round(to.H)}`;
    } else b = null;
    el.classList.toggle('hit', !!b);
    const k = 1 - Math.min(o.smoothing, 0.95);
    x += (gx - x) * k; y += (gy - y) * k;
    ha.style.cssText = `transform:translate(0,${y - t / 2}px);width:${Math.max(0, x - g)}px`;
    hb.style.cssText = `transform:translate(${x + g}px,${y - t / 2}px);width:${Math.max(0, W - x - g)}px`;
    va.style.cssText = `transform:translate(${x - t / 2}px,0);height:${Math.max(0, y - g)}px`;
    vb.style.cssText = `transform:translate(${x - t / 2}px,${y + g}px);height:${Math.max(0, H - y - g)}px`;
    tx.textContent = Math.round(x); ty.textContent = Math.round(y);
    tx.style.transform = `translate(${Math.min(Math.max(x - tx.offsetWidth / 2, 4), W - tx.offsetWidth - 4)}px,6px)`;
    ty.style.transform = `translate(6px,${Math.min(Math.max(y - ty.offsetHeight / 2, 4), H - ty.offsetHeight - 4)}px)`;
    el.classList.toggle('on', inside);
    raf = inside ? requestAnimationFrame(frame) : 0;
  }
  function move(e) {
    if (page && !scope.getClientRects().length) { if (inside) leave(); return; }
    const r = rect();
    const was = inside;
    inside = page || (e.clientX >= r.left && e.clientX < r.left + r.width && e.clientY >= r.top && e.clientY < r.top + r.height);
    px = e.clientX - r.left; py = e.clientY - r.top;
    if (!was) { x = px; y = py; }
    const t = o.target !== 'none' && e.target.closest?.(TARGETS);
    hit = t && (page || scope.contains(t)) && !el.contains(t) ? t : null;
    if (inside && !raf) raf = requestAnimationFrame(frame);
  }
  function leave() { inside = false; hit = null; el.classList.remove('on', 'hit'); }
  function down(e) {
    if (!o.pulse || !inside || e.button !== 0) return;
    const ring = document.createElement('span');
    ring.className = 'xh-ring';
    ring.style.transform = `translate(${x}px,${y}px)`;
    ring.addEventListener('animationend', () => ring.remove());
    el.append(ring);
  }
  const src = page ? document : scope;
  src.addEventListener('pointermove', move);
  src.addEventListener('pointerdown', down);
  if (page) document.documentElement.addEventListener('pointerleave', leave); else scope.addEventListener('pointerleave', leave);
  style();
  return {
    set(n) { o = { ...o, ...n }; style(); },
    destroy() {
      cancelAnimationFrame(raf);
      src.removeEventListener('pointermove', move); src.removeEventListener('pointerdown', down);
      (page ? document.documentElement : scope).removeEventListener('pointerleave', leave);
      (page ? document.documentElement : scope).classList.remove('xh-nocursor');
      el.remove();
    },
  };
}

// ---- settings ----------------------------------------------------------------------------
const DEFAULTS = { color: 'auto', scope: 'container', target: 'lock', lineStyle: 'solid', blend: 'normal', thickness: 1, opacity: 0.85, gap: 0, fade: 0, smoothing: 0.35, coordinates: true, pulse: true, hideCursor: false };
const SELECTS = [
  ['scope', 'Scope', [['container', 'Container'], ['page', 'Whole page']]],
  ['target', 'Target Effect', [['lock', 'Lock'], ['brackets', 'Brackets'], ['none', 'None']]],
  ['lineStyle', 'Line Style', [['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted']]],
  ['blend', 'Blend Mode', [['normal', 'Normal'], ['difference', 'Difference'], ['exclusion', 'Exclusion'], ['multiply', 'Multiply'], ['screen', 'Screen']]],
];
const SLIDERS = [
  ['thickness', 'Thickness', 1, 6, 1, (v) => `${v}px`], ['opacity', 'Opacity', 0.1, 1, 0.05, (v) => v.toFixed(2)], ['gap', 'Gap', 0, 40, 1, (v) => `${v}px`],
  ['fade', 'Fade', 0, 1, 0.05, (v) => +v.toFixed(2)], ['smoothing', 'Smoothing', 0, 0.9, 0.05, (v) => +v.toFixed(2)],
];
const TOGGLES = [['coordinates', 'Coordinates'], ['pulse', 'Click Pulse'], ['hideCursor', 'Hide Cursor']];
const clampN = (v, a, z) => Math.min(z, Math.max(a, +v || 0));
// whatever comes back from the AI (or storage) is forced into range before it's used
function sanitize(n) {
  const s = { ...DEFAULTS };
  if (n.color === 'auto' || /^#[0-9a-f]{6}$/i.test(n.color)) s.color = n.color.toLowerCase();
  for (const [k, , opts] of SELECTS) if (opts.some(([v]) => v === n[k])) s[k] = n[k];
  for (const [k, , min, max, step] of SLIDERS) if (n[k] != null) s[k] = +(Math.round(clampN(n[k], min, max) / step) * step).toFixed(2);
  for (const [k] of TOGGLES) if (typeof n[k] === 'boolean') s[k] = n[k];
  return s;
}

// without the AI, the page reads the prompt for the settings it can recognise
const COLORS = { red: '#ef4444', orange: '#f97316', yellow: '#facc15', gold: '#eab308', green: '#22c55e', lime: '#84cc16', teal: '#14b8a6', cyan: '#06b6d4', blue: '#3b82f6',
  navy: '#1e3a8a', purple: '#a855f7', violet: '#8b5cf6', pink: '#ec4899', magenta: '#d946ef', white: '#ffffff', black: '#111111', grey: '#71717a', gray: '#71717a', neon: '#39ff14' };
function localCrosshair(prompt, base) {
  const p = prompt.toLowerCase(), s = { ...base }, has = (re) => re.test(p);
  if (has(/sniper|scope|target/)) Object.assign(s, { gap: 14, thickness: 1, fade: 0.4, target: 'lock', color: COLORS.red });
  if (has(/blueprint|architect|engineer/)) Object.assign(s, { color: COLORS.blue, lineStyle: 'dashed', coordinates: true, fade: 0.2 });
  if (has(/terminal|hacker|matrix|retro/)) Object.assign(s, { color: '#22c55e', lineStyle: 'dotted', thickness: 2 });
  if (has(/minimal|subtle|quiet|calm/)) Object.assign(s, { opacity: 0.4, fade: 0.6, coordinates: false, pulse: false });
  const hex = p.match(/#[0-9a-f]{6}\b/);
  const named = Object.keys(COLORS).find((c) => new RegExp(`\\b${c}\\b`).test(p));
  if (hex) s.color = hex[0]; else if (named) s.color = COLORS[named];
  if (has(/\b(auto|default colou?r|page colou?r)\b/)) s.color = 'auto';
  if (has(/dash/)) s.lineStyle = 'dashed'; else if (has(/dot/)) s.lineStyle = 'dotted'; else if (has(/solid/)) s.lineStyle = 'solid';
  const px = p.match(/(\d+)\s*px/);
  if (px) s.thickness = +px[1]; else if (has(/\b(thick|bold|heavy|chunky)\b/)) s.thickness = 3; else if (has(/\b(thin|fine|hairline)\b/)) s.thickness = 1;
  if (has(/floaty|lazy|smooth|soft|drift/)) s.smoothing = 0.75; else if (has(/snappy|instant|fast|precise|tight/)) s.smoothing = 0;
  if (has(/\bfad/)) s.fade = Math.max(s.fade, 0.6);
  if (has(/\bgap|hollow|open cent/)) s.gap = Math.max(s.gap, 12);
  if (has(/invert|difference/)) s.blend = 'difference'; else if (has(/exclusion/)) s.blend = 'exclusion';
  if (has(/bracket|frame only|don.?t lock|no lock/)) s.target = 'brackets'; else if (has(/ignore (links|buttons)|no target/)) s.target = 'none';
  if (has(/no (coord|numbers|labels)|without (coord|numbers)/)) s.coordinates = false;
  if (has(/no (pulse|click)/)) s.pulse = false;
  if (has(/hide (the )?(system )?cursor|no cursor|without (the )?cursor/)) s.hideCursor = true;
  if (has(/whole page|full page|entire page|everywhere/)) s.scope = 'page';
  if (has(/faint|transparent|ghost/)) s.opacity = 0.4; else if (has(/bright|strong|vivid|neon/)) s.opacity = 1;
  return sanitize(s);
}

// ---- the copied code ------------------------------------------------------------------------
function standalone(s) {
  const dark = s.color !== 'auto' && /^#(f|e|d)/i.test(s.color);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Crosshair</title>
<style>
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: ${dark ? '#0b0b0c' : '#f4f4f6'}; color: ${dark ? '#f1f1f1' : '#18181b'}; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; }
.stage { position: relative; width: min(760px, 92vw); height: 380px; display: grid; place-items: center; text-align: center; border: 1px solid ${dark ? '#26262b' : '#e4e4e7'}; border-radius: 16px; overflow: hidden; }
.stage h3 { margin: 0 0 8px; font-size: 40px; letter-spacing: -.03em; display: inline-block; }
.stage p { margin: 0 0 22px; opacity: .6; }
.stage button { height: 40px; padding: 0 18px; margin: 0 4px; border-radius: 999px; border: 1px solid currentColor; background: none; color: inherit; font: 500 14px inherit; cursor: pointer; }
.stage button.solid { background: currentColor; } .stage button.solid span { color: ${dark ? '#0b0b0c' : '#fff'}; }
${XH_CSS}
</style>
</head>
<body>
<div class="stage">
  <div>
    <h3>Built to the pixel</h3>
    <p>Move around, then hover the buttons and the heading.</p>
    <button class="solid"><span>Get started</span></button><button>View on GitHub</button>
  </div>
</div>
<script>
${mountCrosshair.toString()}
mountCrosshair(document.querySelector('.stage'), ${JSON.stringify(s)});
</script>
</body>
</html>
`;
}
function agentPrompt(s) {
  return `Build a crosshair cursor component in exactly this style. It draws full-length horizontal and vertical lines through the pointer${s.scope === 'page' ? ' across the whole page' : ' inside its container'}, shows live x/y coordinates on the axes, and ${s.target === 'lock' ? 'locks onto links, buttons and headings, framing them with corner brackets and a width × height label' : s.target === 'brackets' ? 'frames links, buttons and headings with corner brackets and a width × height label while the lines keep following the pointer' : 'ignores the elements under it'}.

Settings:
- Colour ${s.color === 'auto' ? 'follows the page text colour' : s.color}, ${s.lineStyle} ${s.thickness}px lines at ${s.opacity} opacity, blend mode ${s.blend}.
- Gap around the pointer: ${s.gap}px. Fade toward the edges: ${s.fade}. Smoothing (how lazily it follows): ${s.smoothing}.
- Coordinates: ${s.coordinates ? 'on' : 'off'}. Click pulse ring: ${s.pulse ? 'on' : 'off'}. Hide the system cursor: ${s.hideCursor ? 'yes' : 'no'}.
- Any element with data-crosshair-target is also a target. Respect the settings exactly; the look should match the reference.

Reference implementation (one self-contained file; split it into a component for my framework):

\`\`\`html
${standalone(s)}\`\`\`
`;
}

// ---- the lab ----------------------------------------------------------------------------------
const PROPS = [
  ['color', "'auto' | string", "'auto'", 'Line colour as a hex. Auto follows the page text colour, so it flips with light and dark mode.'],
  ['scope', "'container' | 'page'", "'container'", 'Draw the crosshair inside the element you mount it on, or across the whole page.'],
  ['target', "'lock' | 'brackets' | 'none'", "'lock'", 'Lock snaps the crosshair onto links, buttons and headings and frames them; brackets only frames them; none ignores them.'],
  ['lineStyle', "'solid' | 'dashed' | 'dotted'", "'solid'", 'How the lines are drawn.'],
  ['blend', "'normal' | 'difference' | 'exclusion' | 'multiply' | 'screen'", "'normal'", 'Blend mode of the lines against the page. Difference keeps them visible on any background.'],
  ['thickness', 'number', '1', 'Line thickness in px.'],
  ['opacity', 'number', '0.85', 'Opacity of the lines.'],
  ['gap', 'number', '0', 'Empty space around the pointer in px, like a scope.'],
  ['fade', 'number', '0', 'How much the lines fade toward the edges, from 0 to 1.'],
  ['smoothing', 'number', '0.35', 'How lazily the crosshair follows the pointer, from 0 (instant) to 0.9 (floaty).'],
  ['coordinates', 'boolean', 'true', 'Live x / y tags on the edges.'],
  ['pulse', 'boolean', 'true', 'A ring pulses out from the point on click.'],
  ['hideCursor', 'boolean', 'false', 'Hide the system cursor so only the crosshair shows.'],
  ['data-crosshair-target', 'attribute', '—', 'Add it to any element to make the crosshair lock onto it too.'],
];

// the component as an agent gets it, the same as "Copy for AI" (the MCP server serves this)
// the component as its React version sees it (kit/react.js)
export function crosshairReactSpec(settings = {}) {
  const keys = Object.keys(DEFAULTS);
  return {
    id: 'crosshair', name: 'Crosshair', fills: true, css: XH_CSS, mount: mountCrosshair, settings: sanitize(settings),
    desc: 'Crosshair cursor with live coordinates that locks onto links and buttons and measures them.',
    props: PROPS.filter(([k]) => keys.includes(k)).map(([k, t, , about]) => [k, t, about]),
    media: [],
  };
}

export function crosshairSource(settings = {}) {
  const s = sanitize(settings);
  return { settings: s, html: standalone(s), prompt: agentPrompt(s), props: PROPS, files: { js: `export ${mountCrosshair.toString()}\n`, css: XH_CSS } };
}

// a small live crosshair for the home page; returns slider values for the hover peek
export function crosshairPreview(stage) {
  if (!document.getElementById('xh-style')) {
    const st = document.createElement('style');
    st.id = 'xh-style'; st.textContent = XH_CSS;
    document.head.append(st);
  }
  stage._xh?.destroy();
  const saved = sanitize(store.get('crosshair-settings') || {});
  stage.innerHTML = `<div class="xh-mini"><h3 data-crosshair-target>Built to the pixel</h3><span class="xh-chip" data-crosshair-target>Get started</span></div>`;
  stage._xh = mountCrosshair(stage, { ...saved, scope: 'container' });
  return SLIDERS.slice(0, 3).map(([k, label, min, max, , fmt]) => [label, (saved[k] - min) / (max - min), fmt(+saved[k])]);
}

// a small still picture of the crosshair as it was, for the conversation
let thumbN = 0;
export function crosshairThumb(box, snap) {
  const s = sanitize(snap.base?.settings || {}), n = thumbN++;
  const W = 128, H = 90, cx = 70, cy = 46, g = s.gap * 0.4, sw = Math.max(1, s.thickness * 0.7);
  const col = s.color === 'auto' ? 'currentColor' : s.color;
  const dash = s.lineStyle === 'dashed' ? '5 3' : s.lineStyle === 'dotted' ? '0.1 3.2' : 'none';
  const cap = s.lineStyle === 'dotted' ? 'round' : 'butt';
  const grad = (id, x1, x2) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="0" x2="${x2}" y2="0"><stop offset="0" stop-color="${col}" stop-opacity="${(1 - s.fade).toFixed(2)}"/><stop offset="1" stop-color="${col}"/></linearGradient>`;
  const gradV = (id, y1, y2) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}"><stop offset="0" stop-color="${col}" stop-opacity="${(1 - s.fade).toFixed(2)}"/><stop offset="1" stop-color="${col}"/></linearGradient>`;
  const ln = (x1, y1, x2, y2, id) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="url(#${id})" stroke-width="${sw}" stroke-dasharray="${dash}" stroke-linecap="${cap}" opacity="${s.opacity}"/>`;
  const tag = (x, y, t) => s.coordinates ? `<rect x="${x - 9}" y="${y - 5}" width="18" height="10" rx="2.5" fill="currentColor" opacity=".12"/><text x="${x}" y="${y + 2.6}" text-anchor="middle" font-size="6.5" font-family="ui-monospace,monospace" fill="currentColor">${t}</text>` : '';
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" aria-hidden="true">
    <defs>${grad(`xa${n}`, 0, cx - g)}${grad(`xb${n}`, W, cx + g)}${gradV(`ya${n}`, 0, cy - g)}${gradV(`yb${n}`, H, cy + g)}</defs>
    <text x="${W / 2}" y="40" text-anchor="middle" font-size="12" font-weight="700" font-family="system-ui,sans-serif" fill="currentColor">Built to the pixel</text>
    <rect x="${W / 2 - 22}" y="52" width="44" height="14" rx="7" fill="currentColor"/><text x="${W / 2}" y="61.4" text-anchor="middle" font-size="6.5" font-family="system-ui,sans-serif" fill="var(--s-bg)">Get started</text>
    ${ln(0, cy, cx - g, cy, `xa${n}`)}${ln(cx + g, cy, W, cy, `xb${n}`)}${ln(cx, 0, cx, cy - g, `ya${n}`)}${ln(cx, cy + g, cx, H, `yb${n}`)}
    ${tag(cx, 8, Math.round(cx * 4.2))}${tag(14, cy, Math.round(cy * 4.2))}</svg>`;
  box.style.color = 'var(--s-fg)';
}

export function initCrosshairLab(section, { detail = false, compact = null } = {}) {
  if (!document.getElementById('xh-style')) {
    const st = document.createElement('style');
    st.id = 'xh-style'; st.textContent = XH_CSS;
    document.head.append(st);
  }
  let s = sanitize(store.get('crosshair-settings') || {}), xh = null, view = 'preview';

  const lab = mountLab(section, {
    id: 'crosshair', detail, compact: !!compact, ask: compact?.ask,
    placeholder: 'Describe a crosshair… try “red dashed sniper scope”',
    working: 'Tuning your crosshair…',
    stageClass: 'xh-stage',
    thumb: crosshairThumb,
    stageHTML: `<div class="xh-demo">
        <h3 class="xh-title">Built to the pixel</h3>
        <p>Move around, then hover the buttons and the heading.</p>
        <div class="xh-btns"><button class="pill solid" type="button">Get started</button><button class="pill" type="button">View on GitHub</button></div>
      </div>`,
    panelHTML: `
      <label class="cl-row cl-color"><span>Color</span><input type="color" data-k="color" /><code></code><button class="xh-auto" type="button" data-auto>Auto</button></label>
      ${SELECTS.map(([k, label, opts]) => `<label class="cl-row cl-select"><span>${label}</span><select data-k="${k}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`).join('')}
      ${SLIDERS.map(([k, label, min, max, step]) => `<label class="cl-row cl-slider"><span>${label}</span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" /><i class="cl-fill"></i><output></output></label>`).join('')}
      ${TOGGLES.map(([k, label]) => `<label class="cl-row cl-toggle"><span>${label}</span><input type="checkbox" data-k="${k}" /><i></i></label>`).join('')}`,
    props: PROPS,
    react: {
      install: (variant) => installCommand(location.origin, 'crosshair', Object.fromEntries(Object.entries(s).filter(([k, v]) => v !== DEFAULTS[k])), variant),
      usage: () => usageSnippet(crosshairReactSpec(s)),
    },
    filename: () => 'crosshair.html',
    standalone: () => standalone(s),
    agentPrompt: () => agentPrompt(s),
    files: () => ({
      usage: `<link rel="stylesheet" href="crosshair.css" />

<!-- any element works as the area; give it position: relative -->
<div class="stage" style="position: relative; height: 380px">
  <h3>Built to the pixel</h3>
  <button>Get started</button>
</div>

<script type="module">
  import { mountCrosshair } from './crosshair.js';
  const crosshair = mountCrosshair(document.querySelector('.stage'), ${JSON.stringify(s, null, 2).replace(/\n/g, '\n  ')});
  // later: crosshair.set({ color: '#ef4444' }) or crosshair.destroy()
</script>
`,
      js: `// crosshair.js: full-length lines through the pointer, live coordinates, and a lock onto links, buttons and headings\nexport ${mountCrosshair.toString()}\n`,
      css: XH_CSS + '\n',
    }),
    onView(v) { view = v; mount(); },
    // a custom version replaces the live crosshair; the original comes back with it
    onCustom() { mount(); },
    settings: () => ({ ...s }),
    snapshot: () => ({ settings: { ...s } }),
    restore(b) { const re = b.settings.scope !== s.scope; s = sanitize({ ...b.settings }); syncControls(); apply(re); },
    applySettings(p) { const re = p.scope && p.scope !== s.scope; s = sanitize({ ...s, ...p }); syncControls(); apply(re); },
    offline(prompt) {
      const next = localCrosshair(prompt, s), re = next.scope !== s.scope;
      s = next; syncControls(); apply(re);
      return 'Set it up here in the page from your words. Connect the AI (ANTHROPIC_API_KEY on the server) to change anything about it.';
    },
    cleanup() { xh?.destroy(); xh = null; mo.disconnect(); },
  });
  const { $ } = lab;
  const stage = $('.xh-stage');

  function mount() {
    xh?.destroy();
    xh = view === 'preview' && !lab?.isCustom() ? mountCrosshair(stage, s) : null;
  }
  function apply(remount) {
    if (remount) mount(); else xh?.set(s);
    lab.renderCode();
    store.set('crosshair-settings', s);
  }
  function syncControls() {
    const auto = s.color === 'auto';
    $('[data-k="color"]').value = auto ? (document.documentElement.dataset.theme === 'dark' ? '#f1f1f1' : '#18181b') : s.color;
    $('.cl-color code').textContent = auto ? 'auto' : s.color;
    $('.cl-color code').style.setProperty('--sw', auto ? 'var(--s-fg)' : s.color);
    $('[data-auto]').hidden = auto;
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
    syncControls(); apply(k === 'scope');
  });
  $('[data-auto]').addEventListener('click', (e) => { e.preventDefault(); s.color = 'auto'; syncControls(); apply(); });
  // the auto colour follows the theme switch
  const mo = new MutationObserver(() => { syncControls(); xh?.set(s); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  syncControls(); mount();
}
