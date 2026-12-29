// The frame both component labs share (holo card, crosshair). On the home page a
// lab is compact: preview, the AI composer under it, then the sliders. Clicking the
// preview or its title opens the component's own page (#/components/<id>), which
// adds the description, a props table, the code split into Install / Usage / JS /
// CSS, related components and previous / next.

export const COMPONENTS = [
  { id: 'holo-card', name: 'Holo Card', category: 'Components', added: '2026-10-20', desc: 'Collectible trading card with a holographic foil and glitter that sparkles as it tilts. Ask the AI for any card; the style never changes.' },
  // taken out of the library (their code stays in crosshair.js and popout.js in case one comes back)
  // { id: 'crosshair', name: 'Crosshair', category: 'Micro', added: '2026-11-05', desc: 'Crosshair cursor with live coordinates that locks onto links and buttons and measures them.' },
  // { id: 'radial-pop-out', name: 'Radial Pop-out', category: 'Media', added: '2026-11-10', desc: 'A cover card that bursts a ring of photos out from behind it on hover. Each one springs into place with a tilt, and the stack leans toward the pointer.' },
  { id: 'flaming-dollar', name: 'Flaming Dollar', category: 'Effects', added: '2026-11-10', desc: 'A dollar bill seen through a thermal camera, over a landscape painting. Hover and it catches fire: the heat climbs to 451°F, flames rise off the bill, and your pointer leaves warm marks that slowly cool.' },
  ...KIT.map(({ id, name, category, added, desc }) => ({ id, name, category, added, desc })),
];
export const BUILDER = {
  id: 'build', name: 'Component Builder', desc: 'Describe a component to build from scratch, then preview it and refine it here.',
};

export function initBuilderLab(section) {
  const blank = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>New component</title></head><body></body></html>';
  return mountLab(section, {
    id: BUILDER.id,
    detail: true,
    working: 'Building your component…',
    stageHTML: '<p class="builder-empty">Your component preview will appear here.</p>',
    panelHTML: '<p class="cx-none">Build a component to see its controls here.</p>',
    props: [],
    filename: () => 'new-component.html',
    standalone: () => blank,
    files: () => ({ usage: blank, js: '', css: '' }),
    agentPrompt: () => 'Build a self-contained web component with HTML, CSS, and JavaScript. Ask me what it should do, then implement the design and behavior.',
    settings: () => ({}),
    offline: () => { throw new Error('Connect the component AI to build a new component.'); },
  });
}

import { glassFilter, GLASS } from './glass.js';
import { KIT } from './kit/index.js';

export const ROBOT = '<svg class="bot" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M5 0h2v1H5zM5.5 1h1v1h-1zM2 2h8v1H2zM1 3h10v6H1zM2 9h8v1H2zM4 10h4v1H4zM0 5h1v2H0zM11 5h1v2h-1z"/><path fill="var(--bot-face, #fff)" d="M3 4h2v2H3zM7 4h2v2H7zM4 7h4v1H4z"/></svg>';

// a card's glass: a layer over its live preview that bends whatever is under it at the rim
const lenses = new Map();
export function glassCard(card, id = 'card') {
  const layer = card.querySelector('.cc-glass');
  if (!layer) return;
  let f = lenses.get(id);
  if (!f) { f = glassFilter(`lg-card-${id}`, GLASS.blur, GLASS.saturate); if (f) lenses.set(id, f); }
  if (!f) return;
  layer.style.backdropFilter = `url(#lg-card-${id})`;
  new ResizeObserver(() => f.fit(layer.offsetWidth, layer.offsetHeight, { bezel: GLASS.bezel, radius: 26, scale: GLASS.scale, res: 0.5 })).observe(layer);
}

// open labs by component id (so the sidebar conversation can send prompts to them), and a
// prompt waiting for a page to open (typed into a home card's popup)
export const labs = {};
export const pending = { id: null, prompt: '', context: null, restore: null };

// a custom version takes the page's look: the page's colour scheme (otherwise the browser paints a
// white backdrop behind a frame on a dark page), a transparent background, and data-theme on its root
const pageTheme = () => document.documentElement.dataset.theme || 'dark';
const THEME = () => `<style>html, body { background: transparent !important; }</style><script>(function () {
  const set = (t) => { const r = document.documentElement; r.dataset.theme = t; r.style.setProperty('color-scheme', t === 'dark' ? 'dark' : 'light', 'important'); };
  set(${JSON.stringify(pageTheme())});
  addEventListener('message', (e) => { if (e.data && e.data.type === 'lab-theme') set(e.data.theme); });
})();</script>`;
// tells every custom version on the page that the appearance changed
export function broadcastTheme(theme) {
  document.querySelectorAll('iframe').forEach((f) => f.contentWindow?.postMessage({ type: 'lab-theme', theme }, '*'));
}

// a rewritten version as a card's preview: the whole component, scaled to fit the card's box. It
// takes the pointer so hover works; a click asks the page to open the component.
export function customStage(box, c) {
  const f = document.createElement('iframe');
  f.setAttribute('sandbox', 'allow-scripts');
  f.className = 'cc-custom';
  f.tabIndex = -1;
  f.srcdoc = withBefore(c.html, `${THEME()}<script>(function () { const v = ${JSON.stringify(c.values || {})}; const go = () => { if (typeof window.labSet === 'function') for (const k in v) window.labSet(k, v[k]); }; if (document.readyState === 'complete') go(); else addEventListener('load', go); addEventListener('click', () => parent.postMessage({ type: 'lab-open' }, '*')); })();</script>${FIT}`);
  box.replaceChildren(f);
  requestAnimationFrame(() => { f.style.transform = `scale(${Math.min(box.clientWidth / 560, box.clientHeight / 460)})`; });
}

// a small picture of a rewritten version: it runs scaled down in a frame nobody can touch
export function customThumb(box, c) {
  const f = document.createElement('iframe');
  f.setAttribute('sandbox', 'allow-scripts');
  f.className = 'ans-frame';
  f.tabIndex = -1;
  f.srcdoc = withBefore(c.html, `${THEME()}<script>(function () { const v = ${JSON.stringify(c.values || {})}; const go = () => { if (typeof window.labSet === 'function') for (const k in v) window.labSet(k, v[k]); }; if (document.readyState === 'complete') go(); else addEventListener('load', go); })();</script>${FIT}`);
  box.replaceChildren(f);
}

let promptN = 0;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const ic = (name) => `<span class="msr" aria-hidden="true">${name}</span>`;
export const escapeClose = `${ic('close')}<kbd aria-hidden="true">ESC</kbd>`;
// a component's versions, settings and conversation last for the visit, so every new
// visit opens each component as it was built
export const store = {
  get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } },
};
// places a component link can be shared to: [id, label, icon]
const SHARE_TARGETS = [
  ['x', 'Share on X', 'tag'],
  ['linkedin', 'Share on LinkedIn', 'work'],
  ['facebook', 'Share on Facebook', 'thumb_up'],
  ['reddit', 'Share on Reddit', 'forum'],
  ['email', 'Send by email', 'mail'],
];
const shareURL = (id, url, title) => {
  const u = encodeURIComponent(url), t = encodeURIComponent(title);
  return {
    x: `https://x.com/intent/post?url=${u}&text=${t}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    reddit: `https://www.reddit.com/submit?url=${u}&title=${t}`,
    email: `mailto:?subject=${t}&body=${u}`,
  }[id];
};
// favourites are the one thing kept between visits
const keep = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } },
};
// earlier builds kept versions between visits; drop them so they can't come back
try {
  for (const k of Object.keys(localStorage)) if (/^(lab-custom-|cardlab-|crosshair-settings$|popout-settings$|comp-chat-)/.test(k)) localStorage.removeItem(k);
} catch { /* storage blocked */ }

const codeLines = (text) => text.replace(/\n$/, '').split('\n').map((l) => `<span>${esc(l) || ' '}</span>`).join('');

// spec: { id, detail, placeholder, stageHTML, stageClass, panelHTML, props: [[name, type, default, description]],
//   files(): { usage, js, css }, standalone(), agentPrompt(), filename(), settings(), applySettings(partial),
//   applyCard?(card), cardInfo?(), offline(prompt) → status text, onCustom?(on), thumb?(box, snapshot) }
//
// Any prompt goes to Claude with the component's current code. It answers with new
// settings, a new card, or a rewrite: a whole new version of the component that runs in a
// sandboxed frame, with its own list of controls (sliders added, replaced or removed to fit
// it). The frame is driven by calling window.labSet(key, value) inside it.

// keeps a custom version whole inside its frame: measures what's actually drawn (anything clipped
// by an overflow-hidden parent, like a carousel's off-screen slides, doesn't count) and, when it
// spills out, scales it down and centres it. Runs on load, on resize, after animations settle and
// after each control change, never continuously, so moving parts don't make it jitter.
const FIT = `<script>(function () {
  const PAD = 12, INF = { l: -1e9, t: -1e9, r: 1e9, b: 1e9 };
  const cut = (a, b) => ({ l: Math.max(a.l, b.l), t: Math.max(a.t, b.t), r: Math.min(a.r, b.r), b: Math.min(a.b, b.b) });
  function fit() {
    const body = document.body;
    if (!body) return;
    body.style.transform = ''; body.style.transformOrigin = '';
    const W = innerWidth, H = innerHeight, box = { l: 1e9, t: 1e9, r: -1e9, b: -1e9 };
    let n = 0;
    (function walk(el, clip) {
      if (++n > 2500) return;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return;
      const q = el.getBoundingClientRect(), r = { l: q.left, t: q.top, r: q.right, b: q.bottom };
      const seen = cut(r, clip);
      const backdrop = q.width >= W - 1 && q.height >= H - 1;
      if (seen.r > seen.l && seen.b > seen.t && !backdrop && el !== body) {
        box.l = Math.min(box.l, seen.l); box.t = Math.min(box.t, seen.t); box.r = Math.max(box.r, seen.r); box.b = Math.max(box.b, seen.b);
      }
      if (el instanceof SVGElement) return;
      const inner = cs.overflowX !== 'visible' || cs.overflowY !== 'visible' ? cut(clip, r) : clip;
      for (const child of el.children) walk(child, inner);
    })(body, INF);
    if (box.r <= box.l) return;
    const w = box.r - box.l, h = box.b - box.t;
    const s = Math.min(1, (W - PAD * 2) / w, (H - PAD * 2) / h);
    if (s >= 1 && box.l >= 0 && box.t >= 0 && box.r <= W && box.b <= H) return;
    const b = body.getBoundingClientRect(), cx = (box.l + box.r) / 2, cy = (box.t + box.b) / 2;
    body.style.transformOrigin = (cx - b.left) + 'px ' + (cy - b.top) + 'px';
    body.style.transform = 'translate(' + (W / 2 - cx) + 'px,' + (H / 2 - cy) + 'px) scale(' + s + ')';
  }
  let t;
  window.__labFit = () => { clearTimeout(t); t = setTimeout(fit, 120); };
  addEventListener('resize', window.__labFit);
  addEventListener('load', () => { fit(); setTimeout(fit, 700); });
  if (document.readyState === 'complete') { fit(); setTimeout(fit, 700); }
  document.fonts && document.fonts.ready.then(window.__labFit);
})();</script>`;
// passes the panel's control changes into the frame
const BRIDGE = `<script>addEventListener('message', (e) => { const d = e.data; if (d && d.type === 'lab-set' && typeof window.labSet === 'function') { try { window.labSet(d.key, d.value); } catch (err) { console.error(err); } window.__labFit?.(); } });</script>${FIT}`;
const withBefore = (html, tag) => (/<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${tag}</body>`) : html + tag);
const cast = (c, v) => (c.type === 'range' ? +v : c.type === 'toggle' ? v === true || v === 'true' : String(v));
// whatever comes back is forced into a shape the panel can draw
function cleanControls(list = []) {
  return list.filter((c) => /^[a-zA-Z][\w-]{0,40}$/.test(c.key) && ['range', 'toggle', 'select', 'color'].includes(c.type)).slice(0, 16).map((c) => {
    const o = { key: c.key, label: String(c.label || c.key).slice(0, 24), type: c.type };
    if (c.type === 'range') {
      o.min = Number.isFinite(c.min) ? c.min : 0; o.max = Number.isFinite(c.max) && c.max > o.min ? c.max : o.min + 1;
      o.step = Number.isFinite(c.step) && c.step > 0 ? c.step : (o.max - o.min) / 100; o.unit = String(c.unit || '').slice(0, 4);
      o.value = Math.min(o.max, Math.max(o.min, +c.value || o.min));
    } else if (c.type === 'select') {
      o.options = (c.options || []).map(String).slice(0, 12); if (!o.options.length) o.options = [String(c.value)];
      o.value = o.options.includes(String(c.value)) ? String(c.value) : o.options[0];
    } else if (c.type === 'color') o.value = /^#[0-9a-f]{6}$/i.test(c.value) ? c.value : '#888888';
    else o.value = cast(o, c.value);
    return o;
  });
}
const fmtVal = (c, v) => (c.type === 'range' ? `${+(+v).toFixed(c.step < 1 ? 2 : 0)}${c.unit || ''}` : v);
// each agent's official logo in its own colours (OpenAI from Simple Icons, Claude and Cursor from
// LobeHub Icons). The black marks flip to white on dark themes, as those brands do (shell.css .agent-logo).
const LOGOS = {
  ChatGPT: "<svg viewBox=\"0 0 24 24\" fill=\"#000\"><path d=\"M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z\"/></svg>",
  Claude: "<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z\" fill=\"#D97757\" fill-rule=\"nonzero\"></path></svg>",
  Cursor: "<svg viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M11.925 24l10.425-6-10.425-6L1.5 18l10.425 6z\" fill=\"url(#agent-cursor-0)\"></path><path d=\"M22.35 18V6L11.925 0v12l10.425 6z\" fill=\"url(#agent-cursor-1)\"></path><path d=\"M11.925 0L1.5 6v12l10.425-6V0z\" fill=\"url(#agent-cursor-2)\"></path><path d=\"M22.35 6L11.925 24V12L22.35 6z\" fill=\"#555\"></path><path d=\"M22.35 6l-10.425 6L1.5 6h20.85z\" fill=\"#000\"></path><defs><linearGradient gradientUnits=\"userSpaceOnUse\" id=\"agent-cursor-0\" x1=\"11.925\" x2=\"11.925\" y1=\"12\" y2=\"24\"><stop offset=\".16\" stop-color=\"#000\" stop-opacity=\".39\"></stop><stop offset=\".658\" stop-color=\"#000\" stop-opacity=\".8\"></stop></linearGradient><linearGradient gradientUnits=\"userSpaceOnUse\" id=\"agent-cursor-1\" x1=\"22.35\" x2=\"11.925\" y1=\"6.037\" y2=\"12.15\"><stop offset=\".182\" stop-color=\"#000\" stop-opacity=\".31\"></stop><stop offset=\".715\" stop-color=\"#000\" stop-opacity=\"0\"></stop></linearGradient><linearGradient gradientUnits=\"userSpaceOnUse\" id=\"agent-cursor-2\" x1=\"11.925\" x2=\"1.5\" y1=\"0\" y2=\"18\"><stop stop-color=\"#000\" stop-opacity=\".6\"></stop><stop offset=\".667\" stop-color=\"#000\" stop-opacity=\".22\"></stop></linearGradient></defs></svg>",
};
const AGENTS = [
  ['ChatGPT', 'https://chatgpt.com/'],
  ['Claude', 'https://claude.ai/new'],
  ['Cursor', 'https://cursor.com/'],
];
const COPY_OPTIONS = [
  ['copy-ai', 'Copy prompt', 'auto_awesome'],
  ['copy-code', 'Copy configured code', 'code'],
  ['copy-source', 'Copy component source', 'description'],
  ['copy-install', 'Copy install command', 'terminal'],
  ['copy-react', 'Copy React install', 'deployed_code'],
];

function initPreviewSize(section) {
  const canvas = section.querySelector('.cl-preview-canvas');
  if (!canvas) return;
  const frame = canvas.firstElementChild;
  const handle = canvas.querySelector('.cl-resize');
  const label = canvas.querySelector('output');
  const desktop = section.querySelector('[data-size="desktop"]');
  const phone = section.querySelector('[data-size="phone"]');
  let preferred = null, dragStart;
  const max = () => Math.max(1, canvas.clientWidth);
  const min = () => Math.min(240, max());
  function sync() {
    if (!canvas.clientWidth) return;
    const maxWidth = max();
    const width = Math.min(maxWidth, Math.max(min(), preferred ?? maxWidth));
    const full = width === maxWidth;
    frame.style.width = full ? '100%' : `${width}px`;
    canvas.classList.toggle('is-full', full);
    label.textContent = `${width}px`;
    handle.setAttribute('aria-valuemin', min());
    handle.setAttribute('aria-valuemax', maxWidth);
    handle.setAttribute('aria-valuenow', width);
    handle.setAttribute('aria-valuetext', `${width} pixels`);
    desktop.setAttribute('aria-pressed', preferred === null);
    phone.setAttribute('aria-pressed', preferred === 375);
  }
  function resize(width) {
    preferred = width >= max() ? null : Math.max(min(), Math.round(width));
    sync();
  }
  desktop.addEventListener('click', () => { preferred = null; sync(); });
  phone.addEventListener('click', () => { preferred = 375; sync(); });
  handle.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    dragStart = { x: event.clientX, width: frame.offsetWidth };
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener('pointermove', (event) => {
    if (handle.hasPointerCapture(event.pointerId)) resize(dragStart.width + event.clientX - dragStart.x);
  });
  handle.addEventListener('keydown', (event) => {
    const width = frame.offsetWidth;
    const step = event.shiftKey ? 32 : 8;
    const next = { ArrowLeft: width - step, ArrowRight: width + step, Home: min(), End: max() }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    resize(next);
  });
  const observer = new ResizeObserver(sync);
  observer.observe(canvas);
  sync();
  return () => observer.disconnect();
}

export function mountLab(section, spec) {
  section._cleanup?.();
  const meta = spec.id === BUILDER.id ? BUILDER : COMPONENTS.find((c) => c.id === spec.id);
  const at = COMPONENTS.indexOf(meta);
  // six related components: the same category first, then the ones that follow this one
  const after = [...COMPONENTS.slice(at + 1), ...COMPONENTS.slice(0, Math.max(0, at))].filter((c) => c !== meta);
  const others = [...after.filter((c) => c.category === meta?.category), ...after.filter((c) => c.category !== meta?.category)].slice(0, 6);
  const prev = COMPONENTS[(at - 1 + COMPONENTS.length) % COMPONENTS.length], next = COMPONENTS[(at + 1) % COMPONENTS.length];
  const link = (c, inner, cls = '') => `<a class="${cls}" href="#/components/${c.id}" data-component="${c.id}">${inner}</a>`;
  let view = 'preview';
  section.classList.toggle('lab-detail', !!spec.detail);
  section.classList.toggle('lab-compact', !!spec.compact);

  section.innerHTML = `
    ${spec.detail
      ? `<a class="cx-back" href="#/components" data-component="components" aria-label="Back to components" title="Components">${ic('arrow_back')}</a><header class="cx-head"><h1>${esc(meta.name)}</h1><p>${esc(meta.desc)}</p></header>`
      : `<header class="sec-head cx-sec-head"><h2>${link(meta, `${esc(meta.name)}${ic('arrow_outward')}`, 'cx-open')}</h2></header>`}
    <div class="cl-bar">
      <div class="cl-tabs" role="tablist"><button class="cl-tab on" data-view="preview">${ic('visibility')}Preview</button><button class="cl-tab" data-view="code">${ic('code')}Code</button></div>
      <div class="cl-tools">
        ${spec.detail ? `<div class="cl-history" role="group" aria-label="Versions">
          <button type="button" data-act="undo" aria-label="Previous version" title="Back" disabled>${ic('undo')}</button>
          <button type="button" data-act="redo" aria-label="Next version" title="Forward" disabled>${ic('redo')}</button>
        </div>
        <div class="cl-tool-group cl-sizes" aria-label="Preview size">
          <button type="button" data-size="desktop" aria-label="Desktop preview" title="Desktop" aria-pressed="true">${ic('desktop_windows')}</button>
          <button type="button" data-size="phone" aria-label="Phone preview" title="Phone" aria-pressed="false">${ic('smartphone')}</button>
        </div>
        <div class="cl-tool-group" aria-label="Save and share">
          <button type="button" data-act="favorite" aria-label="Favorite component" title="Favorite" aria-pressed="false">${ic('favorite')}</button>
          <span class="cl-share"><button type="button" data-share-toggle aria-label="Share component" title="Share" aria-expanded="false">${ic('share')}</button>
            <div class="cl-menu cl-share-menu" hidden>
              <p>Share</p>
              <button type="button" data-act="share">${ic('link')}Copy link</button>
              ${SHARE_TARGETS.map(([id, label, glyph]) => `<button type="button" data-share="${id}">${ic(glyph)}${label}</button>`).join('')}
              <button type="button" data-share="native" hidden>${ic('ios_share')}More options</button>
            </div></span>
        </div>` : ''}
        <div class="cl-copy"><button type="button" class="cl-btn cl-more" aria-expanded="false">${ic('content_copy')}<span class="cl-copy-label">Copy for AI</span>${ic('expand_more')}</button>
          <div class="cl-menu" hidden>
            <p>Copy</p>
            ${COPY_OPTIONS.filter(([action]) => action !== 'copy-react' || spec.react).map(([action, label, glyph]) => `<button type="button" data-act="${action}">${ic(glyph)}${label}</button>`).join('')}
            <p>Open in</p>
            ${AGENTS.map(([name, url]) => `<a href="${url}" target="_blank" rel="noopener noreferrer" data-agent="${name}"><span class="agent-logo" aria-hidden="true">${LOGOS[name]}</span>Open in ${name}</a>`).join('')}
          </div>
          <span class="cl-feedback" role="status" hidden></span>
        </div>
      </div>
    </div>
    <div class="cx-view" data-for="preview">
      ${spec.detail ? '<div class="cl-preview-canvas"><div class="cl-preview-frame">' : ''}
      <div class="cl-stage ${spec.stageClass || ''}"${spec.detail || spec.compact ? '' : ` data-component="${meta.id}" title="Open ${esc(meta.name)}"`}>${spec.stageHTML}<iframe class="cx-frame" sandbox="allow-scripts" title="Custom ${esc(meta.name)}" hidden></iframe></div>
      ${spec.detail ? `<button type="button" class="cl-restart" data-act="restart" aria-label="Restart preview" title="Restart preview">${ic('refresh')}</button>
        <div class="cl-compare" role="group" aria-label="Before and after your last change" hidden>
          <button type="button" data-compare="before" aria-pressed="false" title="Show the version before your last change"><span class="cl-cmp-pic"></span><small>Before</small></button>
          <button type="button" data-compare="after" aria-pressed="true" title="Show the version after your last change"><span class="cl-cmp-pic"></span><small>After</small></button>
        </div>
        <output aria-hidden="true"></output>
        <button type="button" class="cl-resize" role="slider" aria-label="Preview width" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0"></button>
      </div></div>` : ''}
      ${spec.detail ? '<div class="cl-page-composer"></div>' : `<form class="cl-prompt" autocomplete="off">
        ${ic('auto_awesome')}<input name="p" placeholder="${esc(spec.placeholder)}" maxlength="200" />
        <button class="pill solid" type="submit">${ic('magic_button')}<span>Generate</span></button>
      </form>`}
      <p class="cl-status" aria-live="polite"></p>
      <div class="cl-panel">
        <div class="cl-panel-head"><b>Customize</b></div>
        <div class="cx-custom-note" hidden>${ROBOT}<span>Custom version made from your prompts. These controls were made for it, and prompts keep editing it.</span><button class="cl-btn" type="button" data-act="restore">${ic('undo')}<span>Back to original</span></button></div>
        <div class="cl-grid cx-base-grid">${spec.panelHTML}</div>
        <div class="cl-grid cx-custom-grid" hidden></div>
      </div>
      ${spec.detail && spec.props.length ? `<div class="cx-block"><div class="cx-block-head"><b>Props</b><small>${spec.props.length} properties</small></div>
        <div class="cx-table"><table class="cx-props"><thead><tr><th>Property</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody>
        ${spec.props.map(([n, t, d, about]) => `<tr><td><code class="cx-name">${esc(n)}</code></td><td><code class="cx-type">${esc(t)}</code></td><td><code class="cx-def">${esc(d)}</code></td><td>${esc(about)}</td></tr>`).join('')}
        </tbody></table></div></div>` : ''}
    </div>
    <div class="cx-view cx-code" data-for="code" hidden></div>
    ${spec.detail ? `
    <div class="cx-block"><div class="cx-block-head"><b>Related components</b></div>
      <div class="cx-related">${others.map((c) => `<a class="comp-card comp-tile" href="#/components/${c.id}" data-component="${c.id}" aria-label="Open ${esc(c.name)}">
        <div class="cc-stage" data-preview="${c.id}"></div>
        <span class="tile-label tl" aria-hidden="true">${esc(c.name)}</span><span class="tile-label tr" aria-hidden="true">${esc(c.category)}</span></a>`).join('')}</div></div>
    ${at >= 0 ? `<nav class="cx-pn" aria-label="More components">
      ${link(prev, `${ic('arrow_back')}<span><small>Previous <kbd>[</kbd></small>${esc(prev.name)}</span>`, 'prev')}
      ${link(next, `<span><small>Next <kbd>]</kbd></small>${esc(next.name)}</span>${ic('arrow_forward')}`, 'next')}
    </nav>` : ''}` : ''}`;

  const $ = (q) => section.querySelector(q);
  const status = $('.cl-status');
  const cleanupSize = initPreviewSize(section);

  // ---- code view: Install, Usage, the script, the stylesheet ----
  const texts = {};
  function renderCode() {
    if (view !== 'code') return;
    const f = custom ? { usage: `<!-- the whole component is one file: open it, or paste its parts into your page -->\n<iframe src="${spec.filename()}" title="${meta.name}" style="width: 100%; height: 520px; border: 0"></iframe>\n`, js: exportHTML(), css: '' } : spec.files();
    Object.assign(texts, { usage: f.usage, js: f.js, css: f.css });
    const react = spec.react && !custom;
    if (react) Object.assign(texts, { reactTs: spec.react.install('ts'), reactJs: spec.react.install('js'), reactUsage: spec.react.usage() });
    const block = (key, title, lang) => {
      const long = texts[key].split('\n').length > 18;
      return `<div class="cx-block"><div class="cx-block-head"><b>${title}</b>${lang ? `<small class="cx-lang">${lang}</small>` : ''}<button class="cx-copy" data-copy="${key}" aria-label="Copy ${title}">${ic('content_copy')}</button></div>
        <div class="cx-snippet${long ? ' collapsed' : ''}"><pre><code>${codeLines(texts[key])}</code></pre>${long ? '<button class="cx-expand" type="button">Expand Snippet</button>' : ''}</div></div>`;
    };
    $('.cx-code').innerHTML = `
      <div class="cx-block"><div class="cx-block-head"><b>Install</b></div>
        <div class="cx-install"><span>No dependencies: plain HTML, CSS and JavaScript. Copy the pieces below, or grab it all as one file.</span>
        <button class="cl-btn" data-act="save-file">${ic('download')}<span>${esc(spec.filename())}</span></button></div></div>
      ${react ? `<div class="cx-block"><div class="cx-block-head"><b>React</b></div>
        <div class="cx-install"><span>Add it to a React app with one command (shadcn). It comes with the settings you've tuned here as its defaults, and every setting is a prop.</span></div></div>
        ${block('reactTs', 'TypeScript', 'Terminal')}${block('reactJs', 'JavaScript', 'Terminal')}${block('reactUsage', 'React usage', 'TSX')}` : ''}
      ${block('usage', 'Usage', 'HTML')}${custom ? block('js', 'Code', 'HTML') : block('js', 'Code', 'JavaScript') + block('css', 'CSS', 'CSS')}`;
  }
  section.addEventListener('click', async (e) => {
    const cp = e.target.closest('[data-copy]');
    if (cp) {
      try { await navigator.clipboard.writeText(texts[cp.dataset.copy]); cp.innerHTML = ic('check'); }
      catch { cp.innerHTML = ic('block'); }
      setTimeout(() => { cp.innerHTML = ic('content_copy'); }, 1400);
    }
    const ex = e.target.closest('.cx-expand');
    if (ex) { const sn = ex.parentElement; sn.classList.toggle('collapsed'); ex.textContent = sn.classList.contains('collapsed') ? 'Expand Snippet' : 'Collapse Snippet'; }
  });

  // ---- Preview / Code ----
  $('.cl-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-view]');
    if (!b) return;
    view = b.dataset.view;
    section.querySelectorAll('.cl-tab').forEach((t) => t.classList.toggle('on', t === b));
    section.querySelectorAll('.cx-view').forEach((v) => { v.hidden = v.dataset.for !== view; });
    const sizes = $('.cl-sizes');
    if (sizes) sizes.hidden = view !== 'preview';
    renderCode();
    spec.onView?.(view);
  });

  // ---- Copy for AI / code / file ----
  const menu = $('.cl-copy .cl-menu');
  const menuToggle = $('.cl-more');
  const favorite = $('[data-act="favorite"]');
  const favoriteKey = `lab-favorite-${meta.id}`;
  favorite?.setAttribute('aria-pressed', !!keep.get(favoriteKey));
  const shareWrap = $('.cl-share'), shareMenu = $('.cl-share-menu'), shareToggle = $('[data-share-toggle]');
  if (shareWrap) {
    const setShare = (open) => { shareMenu.hidden = !open; shareToggle.setAttribute('aria-expanded', open); };
    const native = shareMenu.querySelector('[data-share="native"]');
    if (navigator.share) native.hidden = false;
    shareToggle.addEventListener('click', () => setShare(shareMenu.hidden));
    document.addEventListener('click', (e) => { if (!shareWrap.contains(e.target)) setShare(false); });
    section.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !shareMenu.hidden) { setShare(false); shareToggle.focus(); } });
    shareMenu.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-share]');
      if (b) {
        const url = new URL(`#/components/${meta.id}`, location.href).href, title = `${meta.name} by Jesse Bishop`;
        setShare(false);
        if (b.dataset.share === 'native') { try { await navigator.share({ title, url }); } catch { /* closed */ } return; }
        window.open(shareURL(b.dataset.share, url, title), '_blank', 'noopener,width=640,height=600');
        return;
      }
      if (e.target.closest('[data-act="share"]')) setTimeout(() => setShare(false), 0);
    });
  }
  function setMenu(open) {
    menu.hidden = !open;
    menuToggle.setAttribute('aria-expanded', open);
  }
  menuToggle.addEventListener('click', () => setMenu(menu.hidden));
  const closeMenu = (event) => {
    if (!event.target.closest('.cl-copy') || !section.contains(event.target)) setMenu(false);
  };
  document.addEventListener('click', closeMenu);
  section.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !menu.hidden) { setMenu(false); menuToggle.focus(); }
  });
  const prompt = () => custom ? customPrompt() : spec.agentPrompt();
  const copyTexts = {
    'copy-ai': prompt,
    'copy-code': () => code(),
    'copy-source': () => {
      if (custom) return custom.html;
      const { js, css } = spec.files();
      return `/* ${meta.id}.js */\n${js}\n/* ${meta.id}.css */\n${css}`;
    },
    'copy-install': () => `node -e "const fs=require('node:fs');fs.mkdirSync('public',{recursive:true});fs.copyFileSync(process.argv[1],'public/'+require('node:path').basename(process.argv[1]))" "${spec.filename()}"`,
    share: () => new URL(`#/components/${meta.id}`, location.href).href,
    'copy-react': () => spec.react.install('ts'),
  };
  menu.addEventListener('click', async (e) => {
    const agent = e.target.closest('[data-agent]');
    if (!agent) return;
    setMenu(false);
    menuToggle.focus();
    try { await navigator.clipboard.writeText(prompt()); flash(`Prompt copied for ${agent.dataset.agent}`); }
    catch { flash('Clipboard unavailable. Use the Code tab to copy manually.'); }
  });
  section.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || !section.contains(b)) return;
    const action = b.dataset.act;
    if (action === 'restart') {
      if (custom) showCustom(true);
      else if (spec.restart) spec.restart();
      else spec.onView?.('preview');
      return;
    }
    if (action === 'favorite') {
      const next = favorite.getAttribute('aria-pressed') !== 'true';
      favorite.setAttribute('aria-pressed', next);
      keep.set(favoriteKey, next);
      dispatchEvent(new CustomEvent('lab-favorite', { detail: { id: meta.id, on: next } }));
      return;
    }
    if (action === 'save-file') {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([code()], { type: 'text/html' })), download: spec.filename() });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return;
    }
    if (!Object.hasOwn(copyTexts, action)) return;
    if (menu.contains(b)) { setMenu(false); menuToggle.focus(); }
    // an AI-rewritten version is one HTML file of its own, so it has no React version
    if (action === 'copy-react' && custom) { flash('This custom version is a single HTML file. Use "Copy configured code" instead.'); return; }
    try {
      await navigator.clipboard.writeText(copyTexts[action]());
      flash(action === 'copy-install' ? 'Command copied. Download the HTML file first.' : action === 'copy-react' ? 'React install command copied' : action === 'share' ? 'Link copied' : 'Copied');
    } catch { flash('Clipboard unavailable. Use the Code tab to copy manually.'); }
  });
  let flashT;
  function flash(msg) {
    const feedback = $('.cl-feedback');
    feedback.hidden = false;
    feedback.textContent = msg;
    clearTimeout(flashT);
    flashT = setTimeout(() => { feedback.hidden = true; }, 2200);
  }

  // ---- the composer: ask the AI ----
  const form = $('.cl-prompt');
  // The compact hover lab keeps its inline prompt.
  const pf = form && glassFilter(`lg-prompt-${promptN++}`, 0, 1.6);
  if (pf) {
    form.style.backdropFilter = `url(#${pf.id})`;
    new ResizeObserver(() => pf.fit(form.offsetWidth, form.offsetHeight, { bezel: form.offsetHeight * 0.3, radius: form.offsetHeight / 2, scale: 55 })).observe(form);
  }
  // the conversation about this component: the sidebar popup listens for these
  const emit = (type, text, snap, work) => document.dispatchEvent(new CustomEvent('comp-chat', { detail: { component: meta.id, name: meta.name, type, text, snap, work } }));
  let running = false;
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.p.value.trim()) { form.p.focus(); return; }
    // in a card's popup a prompt carries on in the component's page, with the conversation beside it
    if (spec.ask) { spec.ask(form.p.value.trim()); return; }
    run(form.p.value);
  });
  async function run(raw, context = null) {
    const prompt = String(raw || '').trim();
    if (!prompt || running) return;
    const references = [
      ...(context?.images || []).map((file) => file.name),
      ...(context?.code || []).map((file) => file.name),
      ...(context?.components || []).map((id) => COMPONENTS.find((c) => c.id === id)?.name).filter(Boolean),
    ];
    running = true;
    const btn = form?.querySelector('button');
    if (btn) btn.disabled = true;
    section.classList.add('busy');
    status.textContent = spec.working || 'Working on it…';
    emit('user', references.length ? `${prompt}\n\nContext: ${references.join(', ')}` : prompt);
    // what the AI is doing, for the conversation to show live: its thinking, each step, the code so far
    const work = { started: Date.now(), phase: 'Thinking', thinking: '', steps: [], chars: 0 };
    const progress = (event) => {
      if (event.type === 'thinking') work.thinking += event.text;
      else if (event.type === 'step') { work.steps.push(event.text); status.textContent = `${event.text}…`; }
      else if (event.type === 'phase') { work.phase = event.text; work.steps.push(event.text); status.textContent = `${event.text}…`; }
      else if (event.type === 'code') work.chars = event.chars;
      emit('progress', '', undefined, work);
    };
    let failed = false;
    try {
      const out = await askAI('/api/component', {
        component: meta.id, prompt, context, custom: !!custom,
        settings: spec.settings(), card: custom ? null : spec.cardInfo?.() || null,
        html: custom ? exportHTML() : spec.standalone(),
        controls: custom ? custom.controls.map((c) => ({ ...c, value: String(custom.values[c.key]) })) : null,
      }, progress);
      if (!out && references.length) throw new Error('Connect the component AI to use attached context.');
      if (!out) status.textContent = spec.offline(prompt);
      else if (out.mode === 'rewrite') {
        const controls = cleanControls(out.controls);
        custom = { html: out.html, controls, values: Object.fromEntries(controls.map((c) => [c.key, c.value])) };
        saveCustom(); showCustom(true);
        status.textContent = out.summary || 'Rewrote it.';
      } else if (out.mode === 'values' && custom) {
        for (const { key, value } of out.values || []) { const c = custom.controls.find((x) => x.key === key); if (c) setValue(c, cast(c, value)); }
        drawControls(); saveCustom(); renderCode();
        status.textContent = out.summary || 'Done.';
      } else if (out.mode === 'card' && out.card) { spec.applyCard(out.card); status.textContent = out.summary || `Made “${out.card.name}”.`; }
      else { spec.applySettings(out.settings || {}); status.textContent = out.summary || 'Done.'; }
      if (form) form.p.value = '';
    } catch (err) { failed = true; status.textContent = err.message || 'Something went wrong. Try again.'; }
    finally { running = false; if (btn) btn.disabled = false; section.classList.remove('busy'); }
    work.secs = Math.max(1, Math.round((Date.now() - work.started) / 1000));
    if (!failed) record();
    emit(failed ? 'error' : 'assistant', status.textContent, failed ? undefined : snapshot(), work);
  }

  // ---- a custom version (from a rewrite) ----
  const frame = $('.cx-frame'), stageEl = $('.cl-stage');
  const KEY = `lab-custom-${meta.id}`;
  let custom = store.get(KEY);
  if (custom && (!custom.html || !Array.isArray(custom.controls))) custom = null;
  const saveCustom = () => store.set(KEY, custom);
  // the file as it stands: the frame's code with the current control values applied at the end
  function exportHTML() {
    return withBefore(custom.html, `<script>/* current settings */ (function () { const v = ${JSON.stringify(custom.values)}; const go = () => { if (typeof window.labSet === 'function') for (const k in v) window.labSet(k, v[k]); }; if (document.readyState === 'complete') go(); else addEventListener('load', go); })();</script>`);
  }
  const code = () => (custom ? exportHTML() : spec.standalone());
  const customPrompt = () => `Build this ${meta.name} component exactly as in the reference below. It was designed in a component lab and can be tuned through window.labSet(key, value); these are its controls and current values:\n${custom.controls.map((c) => `- ${c.label} (${c.key}, ${c.type}${c.type === 'range' ? ` ${c.min} to ${c.max}${c.unit || ''}` : c.options ? `: ${c.options.join(' / ')}` : ''}): ${custom.values[c.key]}`).join('\n')}\n\nReference implementation (one self-contained file; split it into a component for my framework and turn the controls into props):\n\n\`\`\`html\n${exportHTML()}\`\`\`\n`;
  const send = (key, value) => frame.contentWindow?.postMessage({ type: 'lab-set', key, value }, '*');
  function setValue(c, v) { custom.values[c.key] = v; send(c.key, v); }
  function drawControls() {
    $('.cx-custom-grid').innerHTML = custom.controls.map((c) => {
      const v = custom.values[c.key];
      if (c.type === 'range') return `<label class="cl-row cl-slider"><span>${esc(c.label)}</span><input type="range" data-ck="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}" /><i class="cl-fill" style="width:${((v - c.min) / (c.max - c.min)) * 100}%"></i><output>${esc(fmtVal(c, v))}</output></label>`;
      if (c.type === 'toggle') return `<label class="cl-row cl-toggle"><span>${esc(c.label)}</span><input type="checkbox" data-ck="${c.key}"${v ? ' checked' : ''} /><i></i></label>`;
      if (c.type === 'select') return `<label class="cl-row cl-select"><span>${esc(c.label)}</span><select data-ck="${c.key}">${c.options.map((o) => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
      return `<label class="cl-row cl-color"><span>${esc(c.label)}</span><input type="color" data-ck="${c.key}" value="${v}" /><code style="--sw:${v}">${esc(v)}</code></label>`;
    }).join('') || '<p class="cx-none">This version has no controls. Ask for some, e.g. “add a slider for the speed”.</p>';
  }
  function showCustom(fresh) {
    const on = !!custom;
    // the preview keeps the height it had with the original, so a new version never resizes it
    if (on && !stageEl.style.height && stageEl.offsetHeight) stageEl.style.height = `${stageEl.offsetHeight}px`;
    if (!on) stageEl.style.height = '';
    stageEl.classList.toggle('custom', on);
    frame.hidden = !on;
    $('.cx-custom-note').hidden = !on; $('.cx-custom-grid').hidden = !on; $('.cx-base-grid').hidden = on;
    if (on) {
      drawControls();
      if (fresh || !frame.srcdoc) frame.srcdoc = withBefore(custom.html, THEME() + BRIDGE);
    } else frame.removeAttribute('srcdoc');
    spec.onCustom?.(on);
    renderCode();
  }
  // once the frame has loaded, bring it up to the panel's values
  frame.addEventListener('load', () => { if (custom) for (const k in custom.values) send(k, custom.values[k]); });
  $('.cx-custom-grid').addEventListener('input', (e) => {
    const c = custom?.controls.find((x) => x.key === e.target.dataset.ck);
    if (!c) return;
    const v = c.type === 'toggle' ? e.target.checked : c.type === 'range' ? +e.target.value : e.target.value;
    setValue(c, v);
    const row = e.target.parentElement;
    if (c.type === 'range') { row.querySelector('output').textContent = fmtVal(c, v); row.querySelector('.cl-fill').style.width = `${((v - c.min) / (c.max - c.min)) * 100}%`; }
    if (c.type === 'color') { const cd = row.querySelector('code'); cd.textContent = v; cd.style.setProperty('--sw', v); }
    saveCustom(); renderCode();
  });
  section.addEventListener('click', (e) => {
    if (!e.target.closest('[data-act="restore"]')) return;
    custom = null; store.set(KEY, null); showCustom();
    status.textContent = 'Back to the original.';
  });
  // the component as it is right now (kept with each answer), and a way back to it
  function snapshot() { return { custom: custom ? JSON.parse(JSON.stringify(custom)) : null, base: spec.snapshot?.() }; }
  function restore(snap) {
    if (!snap) return;
    custom = snap.custom ? JSON.parse(JSON.stringify(snap.custom)) : null;
    saveCustom();
    if (snap.base) spec.restore?.(snap.base);
    showCustom(true);
  }

  // ---- versions: back / forward through every change, and before / after the latest one ----
  const versions = [];
  let current = -1, cmp = -1, quiet = false, recordT;
  const versionBar = $('.cl-history'), compare = $('.cl-compare');
  const thumbOf = (box, snap) => { box.replaceChildren(); if (snap.custom) customThumb(box, snap.custom); else spec.thumb?.(box, snap); };
  function record() {
    if (quiet || !versionBar) return;
    const snap = snapshot(), key = JSON.stringify(snap);
    if (versions[current]?.key === key) return;
    versions.splice(current + 1);
    versions.push({ snap, key });
    current = cmp = versions.length - 1;
    drawVersions(true);
  }
  function goTo(i) {
    if (i < 0 || i >= versions.length || i === current) return;
    current = i;
    quiet = true;
    try { restore(versions[i].snap); } finally { quiet = false; }
    drawVersions(false);
  }
  function drawVersions(fresh) {
    versionBar.querySelector('[data-act="undo"]').disabled = current <= 0;
    versionBar.querySelector('[data-act="redo"]').disabled = current >= versions.length - 1;
    compare.hidden = cmp < 1;
    if (cmp < 1) return;
    const [before, after] = compare.querySelectorAll('[data-compare]');
    if (fresh) { thumbOf(before.firstElementChild, versions[cmp - 1].snap); thumbOf(after.firstElementChild, versions[cmp].snap); }
    before.setAttribute('aria-pressed', current === cmp - 1);
    after.setAttribute('aria-pressed', current === cmp);
  }
  if (versionBar) {
    section.addEventListener('click', (e) => {
      const b = e.target.closest('.cl-history [data-act], [data-compare]');
      if (!b || !section.contains(b)) return;
      if (b.dataset.compare) goTo(b.dataset.compare === 'before' ? cmp - 1 : cmp);
      else goTo(current + (b.dataset.act === 'undo' ? -1 : 1));
    });
    // a slider let go, a toggle or a menu changed: each is a version to go back to
    const later = () => { clearTimeout(recordT); recordT = setTimeout(record, 250); };
    const panel = $('.cl-panel');
    panel.addEventListener('change', (e) => { if (!e.target.matches('[data-file]')) later(); });
    panel.addEventListener('click', (e) => { if (e.target.closest('[data-act="restore"], [data-auto]')) later(); });
    setTimeout(record, 0);
  }

  if (!spec.compact) labs[meta.id] = { section, run, restore: (snap) => { restore(snap); record(); }, isRunning: () => running };
  if (!spec.compact && pending.id === meta.id) {
    const { prompt: p, context, restore: r } = pending;
    Object.assign(pending, { id: null, prompt: '', context: null, restore: null });
    setTimeout(() => { if (section.isConnected) { if (r) restore(r); if (p) run(p, context); } }, 450);
  }

  section._cleanup = () => {
    if (labs[meta.id]?.section === section) delete labs[meta.id];
    document.removeEventListener('click', closeMenu);
    clearTimeout(flashT);
    clearTimeout(recordT);
    cleanupSize?.();
    spec.cleanup?.();
  };
  if (custom) queueMicrotask(() => showCustom(true));
  return { $, renderCode, status: (t) => { status.textContent = t; }, view: () => view, isCustom: () => !!custom };
}

// ask the server's AI endpoint; null means no AI is connected (the lab then works offline).
// A streamed answer (one JSON event per line) reports its progress to onEvent as it arrives.
const LOST = 'Lost the connection to the server before the AI finished. Keep this tab open and try again.';
export async function askAI(path, body, onEvent) {
  let r;
  // only a server with no AI (503) means "work offline"; a dropped connection is an error to show
  try { r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
  catch { throw new Error(LOST); }
  if (!(r.headers.get('content-type') || '').includes('ndjson')) {
    const data = await r.json().catch(() => ({}));
    if (r.status === 503) return null;
    if (!r.ok) throw new Error(data.error || 'Something went wrong. Try again.');
    return data;
  }
  const reader = r.body.getReader(), decoder = new TextDecoder();
  let buffer = '', result = null;
  for (;;) {
    let chunk;
    try { chunk = await reader.read(); } catch { throw new Error(LOST); }
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });
    for (let i; (i = buffer.indexOf('\n')) >= 0;) {
      const line = buffer.slice(0, i).trim();
      buffer = buffer.slice(i + 1);
      if (!line) continue;
      const event = JSON.parse(line);
      if (event.type === 'done') result = event.result;
      else if (event.type === 'error') throw new Error(event.error);
      else onEvent?.(event);
    }
  }
  if (!result) throw new Error(LOST);
  return result;
}
