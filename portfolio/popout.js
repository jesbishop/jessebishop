// Radial Pop-out lab: a cover card that bursts a ring of photos out from behind it
// on hover (or click). Each photo springs to its spot with a small tilt, and the
// whole stack leans toward the pointer. Ask the AI for a feel ("slow dreamy fan")
// or tune the sliders, then copy it for an agent. The component's CSS and mount
// function below are also exactly what "Copy for AI" hands over.

import { mountLab, store } from './complab.js';
import { installCommand, usageSnippet } from './kit/react.js';

// ---- the component: one stylesheet + one function, used here and in the copied code ----
const RPO_CSS = `.rpo { position: relative; flex: none; margin: auto; -webkit-tap-highlight-color: transparent; }
.rpo-ring { position: absolute; inset: 0; transform: translate(var(--rpo-mx, 0px), var(--rpo-my, 0px)); transition: transform .45s cubic-bezier(.2, .8, .2, 1); pointer-events: none; }
.rpo-photo { position: absolute; left: 50%; top: 50%; margin: 0; overflow: hidden; background: #d9d4cc; opacity: 0; pointer-events: none;
  transform: translate(0, 0) rotate(0deg) scale(.5);
  transition: transform var(--rpo-out) cubic-bezier(.5, 0, .75, 0) calc(var(--rpo-st) * var(--j) * .5), opacity var(--rpo-out) ease-in calc(var(--rpo-st) * var(--j) * .5); }
.rpo-photo img { display: block; width: 100%; height: 100%; object-fit: cover; user-select: none; -webkit-user-drag: none; }
.rpo.open .rpo-photo { opacity: 1; pointer-events: auto; transform: translate(var(--x), var(--y)) rotate(var(--r)) scale(1);
  transition: transform var(--rpo-in) var(--rpo-ease) calc(var(--rpo-st) * var(--i)), opacity calc(var(--rpo-in) * .35) ease-out calc(var(--rpo-st) * var(--i)); }
.rpo.shadow .rpo-photo { box-shadow: 0 14px 34px rgb(0 0 0 / .3), 0 2px 6px rgb(0 0 0 / .16); }
.rpo-cover { position: absolute; inset: 0; z-index: 2; overflow: hidden; border-radius: var(--rpo-radius); cursor: pointer; outline: none;
  transform: translate(var(--rpo-cx, 0px), var(--rpo-cy, 0px)) scale(1); transition: transform .55s cubic-bezier(.3, 1.5, .5, 1); }
.rpo.open .rpo-cover { transform: translate(var(--rpo-cx, 0px), var(--rpo-cy, 0px)) scale(var(--rpo-lift)); }
.rpo.shadow .rpo-cover { box-shadow: 0 18px 40px rgb(0 0 0 / .32), 0 3px 8px rgb(0 0 0 / .18); }
.rpo-cover:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
.rpo-cover > svg, .rpo-cover > img { display: block; width: 100%; height: 100%; object-fit: cover; user-select: none; -webkit-user-drag: none; }
.rpo.still, .rpo.still * { transition: none !important; pointer-events: none !important; }
@media (prefers-reduced-motion: reduce) { .rpo-photo, .rpo.open .rpo-photo, .rpo-cover, .rpo-ring { transition-duration: .01s !important; transition-delay: 0s !important; } }`;

// mounts the pop-out in the middle of `host`; media is { photos: [urls], cover: an <svg> string or an image url, label? }
function mountPopout(host, o, media) {
  const root = document.createElement('div');
  root.className = 'rpo';
  root.innerHTML = '<div class="rpo-ring"></div><div class="rpo-cover"></div>';
  const ring = root.firstElementChild, cover = root.lastElementChild;
  const art = media.cover || '';
  if (/^\s*</.test(art)) cover.innerHTML = art;
  else if (art) cover.innerHTML = `<img src="${art}" alt="" draggable="false">`;
  if (o.still) root.classList.add('open', 'still');
  else {
    cover.setAttribute('role', 'button');
    cover.tabIndex = 0;
    cover.setAttribute('aria-label', media.label || 'Show photos');
    cover.setAttribute('aria-expanded', 'false');
  }
  host.append(root);
  let open = !!o.still, S = 0, n = -1, kind = 'mouse', replayT = 0;
  // a steady pseudo-random number in [-1, 1] per photo, so the layout never jumps between renders
  const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

  function layout() {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    S = Math.round(Math.max(10, Math.min(240, Math.min(r.width, r.height) * 0.42)));
    const count = Math.max(1, Math.min(o.count, media.photos.length));
    if (count !== n) {
      ring.innerHTML = media.photos.slice(0, count).map((src) => `<figure class="rpo-photo"><img src="${src}" alt="" draggable="false"></figure>`).join('');
      n = count;
    }
    root.style.cssText = `width:${S}px;height:${S}px;--rpo-radius:${(o.radius * S / 240).toFixed(1)}px;--rpo-in:${o.duration}s;--rpo-out:${(o.duration * 0.55).toFixed(2)}s;`
      + `--rpo-st:${o.stagger}s;--rpo-ease:cubic-bezier(.34,${(1 + o.bounce * 1.1).toFixed(2)},.64,1);--rpo-lift:${o.lift}`;
    root.classList.toggle('shadow', !!o.shadow);
    [...ring.children].forEach((f, i) => {
      const tall = i % 3 === 2;
      const w = S * o.size * (tall ? 0.78 : 1), h = w * (tall ? 4 / 3 : 3 / 4);
      let a, rx, ry;
      if (o.layout === 'arc') { a = -168 + (n === 1 ? 78 : i * 156 / (n - 1)); rx = 0.74; ry = 0.62; }
      else if (o.layout === 'scatter') { a = -90 + i * 360 / n + rnd(i, 1) * 40; const k = 0.5 + (rnd(i, 2) + 1) * 0.17; rx = k * 1.15; ry = k; }
      else { a = -90 + i * 360 / n + rnd(i, 1) * 7; rx = 0.7; ry = 0.58; }
      const rad = a * Math.PI / 180, d = 1 + rnd(i, 3) * 0.06;
      const x = Math.cos(rad) * S * rx * o.spread * d;
      const y = Math.sin(rad) * S * ry * o.spread * d - (o.layout === 'arc' ? S * 0.08 : 0);
      f.style.cssText = `--i:${i};--j:${n - 1 - i};width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;margin:${(-h / 2).toFixed(1)}px 0 0 ${(-w / 2).toFixed(1)}px;`
        + `--x:${x.toFixed(1)}px;--y:${y.toFixed(1)}px;--r:${(rnd(i, 4) * o.tilt).toFixed(1)}deg;border-radius:calc(var(--rpo-radius) * .8)`;
    });
  }
  function lean(dx, dy) {
    const p = o.parallax;
    root.style.setProperty('--rpo-mx', `${(dx * p).toFixed(1)}px`); root.style.setProperty('--rpo-my', `${(dy * p).toFixed(1)}px`);
    root.style.setProperty('--rpo-cx', `${(dx * p * 0.35).toFixed(1)}px`); root.style.setProperty('--rpo-cy', `${(dy * p * 0.35).toFixed(1)}px`);
  }
  function setOpen(v) {
    if (open === v) return;
    open = v;
    root.classList.toggle('open', v);
    cover.setAttribute('aria-expanded', String(v));
    if (!v) lean(0, 0);
  }
  // touch has no hover, so a tap toggles it whatever the trigger
  const fine = () => kind !== 'touch';
  function enter(e) { kind = e.pointerType; if (o.trigger === 'hover' && fine()) setOpen(true); }
  function leave(e) { kind = e.pointerType; if (o.trigger === 'hover' && fine()) setOpen(false); else lean(0, 0); }
  function move(e) {
    if (!open) return;
    const r = root.getBoundingClientRect(), c = (v) => Math.max(-1, Math.min(1, v));
    lean(c((e.clientX - r.left - r.width / 2) / S), c((e.clientY - r.top - r.height / 2) / S));
  }
  function click() { if (o.trigger === 'click' || !fine()) setOpen(!open); }
  function key(e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(!open); }
    else if (e.key === 'Escape') setOpen(false);
  }
  function outside(e) { kind = e.pointerType; if (open && !root.contains(e.target)) setOpen(false); }
  const ro = new ResizeObserver(layout);
  ro.observe(host);
  if (!o.still) {
    root.addEventListener('pointerenter', enter);
    root.addEventListener('pointerleave', leave);
    root.addEventListener('pointermove', move);
    cover.addEventListener('click', click);
    cover.addEventListener('keydown', key);
    document.addEventListener('pointerdown', outside);
  }
  layout();
  return {
    set(p) { o = { ...o, ...p }; layout(); },
    // plays the pop again: closes, springs open, and settles back unless the pointer is on it
    replay() {
      clearTimeout(replayT);
      const wait = open ? o.duration * 550 + 80 : 0;
      setOpen(false);
      replayT = setTimeout(() => {
        setOpen(true);
        replayT = setTimeout(() => { if (!root.matches(':hover')) setOpen(false); }, 1600);
      }, wait);
    },
    destroy() {
      clearTimeout(replayT);
      ro.disconnect();
      document.removeEventListener('pointerdown', outside);
      root.remove();
    },
  };
}

// ---- the cover: a Japan trip poster, drawn so the copied code needs no image for it ----
const INK = '#1f2b4f', RED = '#d63a35', PAPER = '#f4e7d7';
const DISPLAY = "Impact, Haettenschweiler, 'Arial Narrow Bold', sans-serif";
const JP = "'Yu Gothic', 'Hiragino Sans', 'Noto Sans JP', sans-serif";
const leaf = (x, y, a, s = 1) => `<path d="M0 0 C${6 * s} ${-3 * s} ${16 * s} ${-3 * s} ${24 * s} 0 C${16 * s} ${3 * s} ${6 * s} ${3 * s} 0 0Z" transform="translate(${x} ${y}) rotate(${a})"/>`;
const POSTER = `<svg viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Japan Trip poster">
<rect width="240" height="240" fill="${PAPER}"/>
<circle cx="94" cy="140" r="56" fill="${RED}"/>
<g fill="#fbf6ef"><ellipse cx="58" cy="122" rx="34" ry="6.5"/><ellipse cx="50" cy="115" rx="13" ry="8"/><ellipse cx="67" cy="112" rx="11" ry="9"/>
<ellipse cx="146" cy="158" rx="28" ry="5"/><ellipse cx="140" cy="152" rx="10" ry="6.5"/><ellipse cx="153" cy="151" rx="8" ry="6"/></g>
<g stroke="${RED}" stroke-width="1.3" fill="none" stroke-linecap="round"><path d="M116 168l4 3 4-3"/><path d="M128 162l3 2.4 3-2.4"/><path d="M106 176l3 2 3-2"/></g>
<g stroke="${INK}" stroke-linecap="round"><path d="M206 240V16" stroke-width="4.5"/><path d="M224 240V42" stroke-width="3.2"/>
<path d="M202 64h8M202 112h8M202 160h8M221 92h6M221 142h6M221 190h6" stroke-width="2"/></g>
<g fill="${INK}">${leaf(206, 40, 200)}${leaf(206, 44, 160, 0.9)}${leaf(206, 88, 210, 1.1)}${leaf(206, 92, 150)}${leaf(224, 66, 215, 0.8)}${leaf(224, 70, -25, 0.7)}
${leaf(206, 132, 195, 0.95)}${leaf(224, 116, 205, 0.75)}${leaf(224, 120, -30, 0.7)}${leaf(206, 182, 200, 0.85)}</g>
<path d="M64 216Q116 208 146 178L160 162L174 178Q204 208 256 216V228Q204 224 160 198Q116 224 64 228Z" fill="${INK}"/>
<g stroke="#3b4a78" stroke-width="1.4" fill="none"><path d="M160 166Q132 200 84 218"/><path d="M160 166Q146 200 112 222"/><path d="M160 166Q174 200 208 222"/><path d="M160 166Q188 200 236 218"/></g>
<path d="M64 228Q116 224 160 198Q204 224 256 228" stroke="${RED}" stroke-width="2.4" fill="none"/>
<path d="M160 162V146" stroke="${INK}" stroke-width="2"/><circle cx="160" cy="143" r="3" fill="${RED}"/>
<rect x="108" y="228" width="104" height="12" fill="#e7d6c1"/><g fill="${RED}"><rect x="118" y="228" width="5" height="12"/><rect x="157" y="228" width="5" height="12"/><rect x="196" y="228" width="5" height="12"/></g>
<text x="14" y="28" font-family="${JP}" font-size="11" font-weight="700" fill="${RED}">日本の旅</text>
<text x="11" y="80" font-family="${DISPLAY}" font-size="60" fill="${RED}" textLength="166" lengthAdjust="spacingAndGlyphs">JAPAN</text>
<text x="13" y="108" font-family="${DISPLAY}" font-size="29" fill="${INK}" textLength="62" lengthAdjust="spacingAndGlyphs">TRIP</text>
<g font-family="system-ui, sans-serif" font-size="5.2" font-weight="700" fill="${INK}"><text x="14" y="120">A JOURNEY.</text><text x="14" y="127">A MEMORY.</text><text x="14" y="134">A FEELING.</text></g>
<g font-family="${JP}" font-size="9" font-weight="700" fill="${RED}" text-anchor="middle"><text x="20" y="156">日</text><text x="20" y="167">本</text><text x="20" y="178">旅</text><text x="20" y="189">行</text></g>
<circle cx="20" cy="196" r="1.8" fill="${RED}"/>
<rect x="13" y="203" width="30" height="31" fill="none" stroke="${INK}" stroke-width=".8"/>
<g font-family="system-ui, sans-serif" font-size="4.4" font-weight="700" fill="${INK}"><text x="16" y="210">TOKYO</text><text x="16" y="216">KYOTO</text><text x="16" y="222">OSAKA</text><text x="16" y="228">NARA</text><text x="16" y="234" fill="${RED}">FUJI</text></g>
<circle cx="150" cy="108" r="14" fill="none" stroke="${INK}" stroke-width=".9"/><circle cx="150" cy="108" r="11" fill="none" stroke="${INK}" stroke-width=".5"/>
<path d="M142 103h16M144 106h12M145.5 103v12M154.5 103v12" stroke="${RED}" stroke-width="1.4"/>
<rect x="186" y="12" width="32" height="32" rx="2" fill="${INK}"/>
<text x="202" y="22" text-anchor="middle" font-family="system-ui, sans-serif" font-size="5.6" font-weight="700" fill="${PAPER}">VOL.</text>
<text x="202" y="38" text-anchor="middle" font-family="${DISPLAY}" font-size="15" fill="${PAPER}">01</text>
</svg>`;

// the photos that pop out: the gallery's pictures in colour (the local copies are black and white),
// from Picsum so the copied code finds them anywhere
const PHOTO_IDS = ['1015', '1016', '1036', '1043', '1018', '1039', '1069', '1029', '1011', '1056', '1019', '1040'];
const photoUrls = () => PHOTO_IDS.map((id) => `https://picsum.photos/id/${id}/480/480`);
const media = () => ({ photos: photoUrls(), cover: POSTER, label: 'Japan Trip: show photos' });

// ---- settings ----------------------------------------------------------------------------
const DEFAULTS = { trigger: 'hover', layout: 'ring', count: 8, spread: 1, tilt: 10, size: 0.72, duration: 0.6, bounce: 0.5, stagger: 0.03, parallax: 10, lift: 1.06, radius: 14, shadow: true };
const SELECTS = [
  ['trigger', 'Trigger', [['hover', 'Hover'], ['click', 'Click']]],
  ['layout', 'Layout', [['ring', 'Ring'], ['arc', 'Arc'], ['scatter', 'Scatter']]],
];
const SLIDERS = [
  ['count', 'Photos', 3, 10, 1, (v) => `${v}`], ['spread', 'Spread', 0.6, 1.6, 0.05, (v) => `${v.toFixed(2)}×`], ['tilt', 'Tilt', 0, 30, 1, (v) => `${v}°`],
  ['size', 'Photo Size', 0.4, 1, 0.02, (v) => `${Math.round(v * 100)}%`], ['duration', 'Duration', 0.2, 1.2, 0.05, (v) => `${v.toFixed(2)}s`],
  ['bounce', 'Bounce', 0, 1, 0.05, (v) => v.toFixed(2)], ['stagger', 'Stagger', 0, 0.12, 0.005, (v) => `${Math.round(v * 1000)}ms`],
  ['parallax', 'Parallax', 0, 30, 1, (v) => `${v}px`], ['lift', 'Cover Lift', 1, 1.2, 0.01, (v) => `${v.toFixed(2)}×`], ['radius', 'Radius', 0, 28, 1, (v) => `${v}px`],
];
const TOGGLES = [['shadow', 'Shadows']];
const clampN = (v, a, z) => Math.min(z, Math.max(a, +v || 0));
// whatever comes back from the AI (or storage) is forced into range before it's used
function sanitize(n) {
  const s = { ...DEFAULTS };
  for (const [k, , opts] of SELECTS) if (opts.some(([v]) => v === n[k])) s[k] = n[k];
  for (const [k, , min, max, step] of SLIDERS) if (n[k] != null) s[k] = +(Math.round(clampN(n[k], min, max) / step) * step).toFixed(3);
  for (const [k] of TOGGLES) if (typeof n[k] === 'boolean') s[k] = n[k];
  return s;
}

// without the AI, the page reads the prompt for the settings it can recognise
function localPopout(prompt, base) {
  const p = prompt.toLowerCase(), s = { ...base }, has = (re) => re.test(p);
  if (has(/click|tap|press/)) s.trigger = 'click'; else if (has(/hover/)) s.trigger = 'hover';
  if (has(/\b(fan|arc|above|crown)\b/)) s.layout = 'arc'; else if (has(/scatter|messy|chaos|random|explod/)) s.layout = 'scatter'; else if (has(/\b(ring|circle|around)\b/)) s.layout = 'ring';
  if (has(/bouncy|springy|playful|jelly/)) Object.assign(s, { bounce: 0.9, duration: Math.max(s.duration, 0.65) });
  if (has(/calm|subtle|gentle|quiet|minimal/)) Object.assign(s, { bounce: 0.1, tilt: 4, parallax: 4, lift: 1.02 });
  if (has(/dreamy|slow|floaty|lazy/)) Object.assign(s, { duration: 1, stagger: 0.07 });
  if (has(/snappy|fast|quick|instant/)) Object.assign(s, { duration: 0.3, stagger: 0.01 });
  if (has(/wide|far|big spread|spread out/)) s.spread = 1.4; else if (has(/tight|close|compact/)) s.spread = 0.75;
  if (has(/wild|crooked|messy|tilted/)) s.tilt = 22; else if (has(/straight|no tilt|level/)) s.tilt = 0;
  if (has(/no shadow|flat/)) s.shadow = false; else if (has(/shadow/)) s.shadow = true;
  if (has(/square|sharp corners/)) s.radius = 0; else if (has(/round/)) s.radius = 24;
  if (has(/big(ger)? photos|large photos/)) s.size = 0.9; else if (has(/small(er)? photos|tiny photos/)) s.size = 0.5;
  const count = p.match(/(\d+)\s*(photos|pictures|images|cards)/);
  if (count) s.count = +count[1];
  return sanitize(s);
}

// ---- the copied code ------------------------------------------------------------------------
function standalone(s) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Radial Pop-out</title>
<style>
body { margin: 0; min-height: 100vh; background: #f4f4f6; color: #18181b; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; }
.stage { position: relative; height: 100vh; display: grid; place-items: center; overflow: hidden; }
${RPO_CSS}
</style>
</head>
<body>
<div class="stage"></div>
<script>
${mountPopout.toString()}
mountPopout(document.querySelector('.stage'), ${JSON.stringify(s)}, {
  label: 'Japan Trip: show photos',
  photos: ${JSON.stringify(photoUrls(), null, 2).replace(/\n/g, '\n  ')},
  cover: ${JSON.stringify(POSTER)},
});
</script>
</body>
</html>
`;
}
function agentPrompt(s) {
  return `Build a radial pop-out component in exactly this style. A square cover card (here a Japan travel poster) sits in the middle with ${s.count} photos stacked hidden behind it. On ${s.trigger === 'hover' ? 'hover (a tap on touch screens)' : 'click or tap'}, the photos burst outward ${s.layout === 'arc' ? 'into a fan above the cover' : s.layout === 'scatter' ? 'into a loose scatter around the cover' : 'into a ring around the cover'}, each springing to its place with a small tilt, while the cover grows slightly and stays on top. Moving the pointer leans the whole stack toward it. Leaving${s.trigger === 'click' ? ', clicking again, clicking outside' : ''} or pressing Escape tucks the photos back behind the cover, in reverse order and faster.

Settings:
- Layout ${s.layout}, spread ${s.spread}× the cover, photos ${Math.round(s.size * 100)}% of the cover's width (every third one portrait), tilt up to ${s.tilt}°.
- Spring: ${s.duration}s per photo, bounce ${s.bounce} (overshoot, 0 is a plain ease-out), ${Math.round(s.stagger * 1000)}ms between photos.
- Pointer parallax ${s.parallax}px, cover lift ${s.lift}×, corner radius ${s.radius}px at a 240px cover, shadows ${s.shadow ? 'on' : 'off'}.
- The cover is a keyboard button (Enter or Space toggles, aria-expanded reflects the state). Respect prefers-reduced-motion. Respect the settings exactly; the look should match the reference.

Reference implementation (one self-contained file; split it into a component for my framework and turn the photos and cover into props):

\`\`\`html
${standalone(s)}\`\`\`
`;
}

// ---- the lab ----------------------------------------------------------------------------------
const PROPS = [
  ['photos', 'string[]', 'gallery photos', 'Image URLs that pop out from behind the cover. Up to 10 are used.'],
  ['cover', 'string', 'Japan Trip poster', 'The card in the middle: an <svg> string or an image URL.'],
  ['trigger', "'hover' | 'click'", "'hover'", 'Open on hover, or on click. Touch screens always toggle with a tap.'],
  ['layout', "'ring' | 'arc' | 'scatter'", "'ring'", 'Ring surrounds the cover, arc fans the photos out above it, scatter throws them loosely around it.'],
  ['count', 'number', '8', 'How many photos pop out, from 3 to 10.'],
  ['spread', 'number', '1', 'How far the photos travel, as a multiple of the cover size.'],
  ['tilt', 'number', '10', 'The largest rotation of a photo in degrees.'],
  ['size', 'number', '0.72', "Photo width as a share of the cover's width."],
  ['duration', 'number', '0.6', 'Seconds each photo takes to spring out. Closing takes about half as long.'],
  ['bounce', 'number', '0.5', 'How much the photos overshoot their spot, from 0 to 1.'],
  ['stagger', 'number', '0.03', 'Seconds between one photo and the next.'],
  ['parallax', 'number', '10', 'How far, in px, the stack leans toward the pointer.'],
  ['lift', 'number', '1.06', 'How much the cover grows while open.'],
  ['radius', 'number', '14', 'Corner radius in px at a 240px cover; it scales with the cover.'],
  ['shadow', 'boolean', 'true', 'Soft shadows under the cover and the photos.'],
];

// the component as an agent gets it, the same as "Copy for AI" (the MCP server serves this)
export function popoutSource(settings = {}) {
  const s = sanitize(settings);
  return { settings: s, html: standalone(s), prompt: agentPrompt(s), props: PROPS, files: { js: `export ${mountPopout.toString()}\n`, css: RPO_CSS } };
}

// the component as its React version sees it (kit/react.js): the photos and cover are media props
export function popoutReactSpec(settings = {}) {
  const keys = Object.keys(DEFAULTS);
  return {
    id: 'radial-pop-out', name: 'Radial Pop-out', fills: true, css: RPO_CSS, mount: mountPopout, settings: sanitize(settings),
    desc: 'A cover card that bursts a ring of photos out from behind it on hover. Each one springs into place with a tilt, and the stack leans toward the pointer.',
    props: PROPS.filter(([k]) => keys.includes(k)).map(([k, t, , about]) => [k, t, about]),
    media: [['photos', 'string[]', PROPS[0][3], photoUrls()], ['cover', 'string', PROPS[1][3], POSTER], ['label', 'string', 'Accessible name for the cover button.', 'Japan Trip: show photos']],
  };
}

function injectStyle() {
  if (document.getElementById('rpo-style')) return;
  const st = document.createElement('style');
  st.id = 'rpo-style'; st.textContent = RPO_CSS;
  document.head.append(st);
}
const saved = () => sanitize(store.get('popout-settings') || {});
const rows = (s) => SLIDERS.slice(0, 3).map(([k, label, min, max, , fmt]) => [label, (s[k] - min) / (max - min), fmt(+s[k])]);

// a live pop-out for the home page card (or a still one when the box is tiny); returns slider values for the hover peek
export function popoutPreview(stage, width) {
  injectStyle();
  stage._rpo?.destroy();
  stage.replaceChildren();
  const s = saved();
  stage._rpo = mountPopout(stage, { ...s, still: !!width && width < 80 }, media());
  return rows(s);
}

// a small still picture of the pop-out, open, as it was (for the conversation and search)
export function popoutThumb(box, snap) {
  injectStyle();
  box._rpo?.destroy();
  box.replaceChildren();
  box._rpo = mountPopout(box, { ...sanitize(snap.base?.settings || {}), still: true }, media());
}

export function initPopoutLab(section, { detail = false, compact = null } = {}) {
  injectStyle();
  let s = saved(), rpo = null, view = 'preview';

  const lab = mountLab(section, {
    id: 'radial-pop-out', detail, compact: !!compact, ask: compact?.ask,
    placeholder: 'Describe the pop-out… try “slow dreamy fan of photos”',
    working: 'Tuning your pop-out…',
    stageClass: 'rpo-stage',
    thumb: popoutThumb,
    stageHTML: '<p class="rpo-hint">Hover the cover</p>',
    panelHTML: `
      ${SELECTS.map(([k, label, opts]) => `<label class="cl-row cl-select"><span>${label}</span><select data-k="${k}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`).join('')}
      ${SLIDERS.map(([k, label, min, max, step]) => `<label class="cl-row cl-slider"><span>${label}</span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" /><i class="cl-fill"></i><output></output></label>`).join('')}
      ${TOGGLES.map(([k, label]) => `<label class="cl-row cl-toggle"><span>${label}</span><input type="checkbox" data-k="${k}" /><i></i></label>`).join('')}`,
    props: PROPS,
    react: {
      install: (variant) => installCommand(location.origin, 'radial-pop-out', Object.fromEntries(Object.entries(s).filter(([k, v]) => v !== DEFAULTS[k])), variant),
      usage: () => usageSnippet(popoutReactSpec(s)),
    },
    filename: () => 'radial-pop-out.html',
    standalone: () => standalone(s),
    agentPrompt: () => agentPrompt(s),
    files: () => ({
      usage: `<link rel="stylesheet" href="radial-pop-out.css" />

<!-- any element works as the area; the pop-out sits in its middle and sizes itself to it -->
<div class="stage" style="height: 560px"></div>

<script type="module">
  import { mountPopout } from './radial-pop-out.js';
  const popout = mountPopout(document.querySelector('.stage'), ${JSON.stringify(s, null, 2).replace(/\n/g, '\n  ')}, {
    photos: ['/photos/fuji.jpg', '/photos/kyoto.jpg', '/photos/shibuya.jpg'],
    cover: '/photos/cover.jpg', // or an <svg> string
  });
  // later: popout.set({ layout: 'arc' }), popout.replay() or popout.destroy()
</script>
`,
      js: `// radial-pop-out.js: a cover card that bursts a ring of photos out from behind it\nexport ${mountPopout.toString()}\n`,
      css: RPO_CSS + '\n',
    }),
    onView(v) { view = v; mount(); },
    onCustom() { mount(); },
    restart() { rpo?.replay(); },
    settings: () => ({ ...s }),
    snapshot: () => ({ settings: { ...s } }),
    restore(b) { s = sanitize({ ...b.settings }); syncControls(); apply(); },
    applySettings(p) { s = sanitize({ ...s, ...p }); syncControls(); apply(); },
    offline(prompt) {
      s = localPopout(prompt, s); syncControls(); apply();
      rpo?.replay();
      return 'Set it up here in the page from your words. Connect the AI (ANTHROPIC_API_KEY on the server) to change anything about it.';
    },
    cleanup() { rpo?.destroy(); rpo = null; },
  });
  const { $ } = lab;
  const stage = $('.rpo-stage');

  function mount() {
    rpo?.destroy();
    rpo = view === 'preview' && !lab?.isCustom() ? mountPopout(stage, s, media()) : null;
  }
  function apply() {
    rpo?.set(s);
    lab.renderCode();
    store.set('popout-settings', s);
  }
  function syncControls() {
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
    syncControls(); apply();
  });
  syncControls(); mount();
}
