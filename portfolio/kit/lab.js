// The kit in the page: any component described in kit/*.js gets the same lab as the hand-built
// ones (preview, AI composer, Customize panel, code, props), a live tile preview and a still thumb.

import { mountLab, store, esc } from '../complab.js';
import { sanitize, standalone, agentPrompt, propsOf, filesOf, offline, fmt } from './source.js';
import { specFromDef, installCommand, usageSnippet } from './react.js';

// the same settings as DialKit controls: sliders, toggles, menus, colours and text
function dialConfig(def, s) {
  return Object.fromEntries(def.controls.map((c) => {
    const [k, , type] = c;
    if (type === 'range') return [k, [s[k], c[3], c[4], c[5]]];
    if (type === 'select') return [k, { type: 'select', options: c[3].map(([value, label]) => ({ value, label })) }];
    return [k, s[k]];
  }));
}

const keyOf = (def) => `kit-${def.id}`;
export const savedKit = (def) => sanitize(def, store.get(keyOf(def)) || {});

function injectStyle(def) {
  const id = `kit-style-${def.id}`;
  if (document.getElementById(id)) return;
  const st = document.createElement('style');
  st.id = id; st.textContent = def.css;
  document.head.append(st);
}

// the component sits in the middle of a box that fills the host, shrunk to fit when the host is small
function mountIn(def, host, o, { fit = true } = {}) {
  injectStyle(def);
  const box = document.createElement('div');
  box.className = 'kit-box';
  host.append(box);
  // on the site, default images come from local copies; the copied code keeps the public URLs
  const local = (s) => { const x = { ...s }; for (const [k, path] of Object.entries(def.local || {})) if (x[k] === def.defaults[k]) x[k] = path; return x; };
  const ui = def.mount(box, local(o));
  let ro = null;
  // fills components already stretch to the host; shrinking them leaves a fake frame around them
  if (fit && !def.fills) {
    const shrink = () => {
      const el = box.firstElementChild;
      if (!el) return;
      el.style.scale = '';
      const w = el.offsetWidth, h = el.offsetHeight, bw = box.clientWidth, bh = box.clientHeight;
      if (!w || !h || !bw || !bh) return;
      const k = Math.min(1, (bw - 16) / w, (bh - 16) / h);
      if (k < 1) el.style.scale = String(Math.max(0.1, k));
    };
    ro = new ResizeObserver(shrink);
    ro.observe(box);
    requestAnimationFrame(shrink);
  }
  return {
    set: (p) => ui?.set?.(local(p)),
    replay: () => ui?.replay?.(),
    destroy() { ro?.disconnect(); ui?.destroy?.(); box.remove(); },
  };
}

const rows = (def, s) => def.controls.filter((c) => c[2] === 'range').slice(0, 3).map((c) => [c[1], (s[c[0]] - c[3]) / (c[4] - c[3]), fmt(c, s[c[0]])]);

// a live component for the home card (or a still one when the box is tiny); returns slider values for the hover peek
export function kitPreview(def, stage, width) {
  stage._kit?.destroy();
  stage.replaceChildren();
  const s = savedKit(def);
  if (width && width < 80) { stage._kit = mountIn(def, stage, { ...s, still: true }); return rows(def, s); }
  // with dozens of live tiles, each one only runs while it's on (or near) the screen
  let ui = null;
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !ui) ui = mountIn(def, stage, { ...s, tile: true });
    else if (!e.isIntersecting && ui) { ui.destroy(); ui = null; }
  }, { rootMargin: '200px' });
  io.observe(stage);
  stage._kit = { set: (p) => ui?.set(p), replay: () => ui?.replay(), destroy() { io.disconnect(); ui?.destroy(); ui = null; } };
  return rows(def, s);
}

// a small still picture of it, as it was (for the conversation, search and the before/after squares)
export function kitThumb(def, box, snap) {
  box._kit?.destroy();
  box.replaceChildren();
  box._kit = mountIn(def, box, { ...sanitize(def, snap?.base?.settings || store.get(keyOf(def)) || {}), still: true });
}

function controlHTML(c) {
  const [k, label, type] = c;
  if (type === 'select') return `<label class="cl-row cl-select"><span>${esc(label)}</span><select data-k="${k}">${c[3].map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;
  if (type === 'range') return `<label class="cl-row cl-slider"><span>${esc(label)}</span><input type="range" data-k="${k}" min="${c[3]}" max="${c[4]}" step="${c[5]}" /><i class="cl-fill"></i><output></output></label>`;
  if (type === 'toggle') return `<label class="cl-row cl-toggle"><span>${esc(label)}</span><input type="checkbox" data-k="${k}" /><i></i></label>`;
  if (type === 'color') return `<label class="cl-row cl-color"><span>${esc(label)}</span><input type="color" data-k="${k}" /><code></code></label>`;
  return '';
}

export function initKitLab(def, section, { detail = false, compact = null } = {}) {
  let s = savedKit(def), ui = null, view = 'preview';
  const order = ['select', 'range', 'toggle', 'color'];
  const shown = def.controls.filter((c) => c[2] !== 'text').sort((a, b) => order.indexOf(a[2]) - order.indexOf(b[2]));

  const lab = mountLab(section, {
    id: def.id, detail, compact: !!compact, ask: compact?.ask,
    placeholder: def.placeholder || `Describe the ${def.name.toLowerCase()}…`,
    working: def.working || 'Working on it…',
    stageClass: 'kit-stage',
    thumb: (box, snap) => kitThumb(def, box, snap),
    stageHTML: '',
    panelHTML: shown.map(controlHTML).join(''),
    props: propsOf(def),
    filename: () => `${def.id}.html`,
    standalone: () => standalone(def, s, location.origin),
    agentPrompt: () => agentPrompt(def, s, location.origin),
    files: () => filesOf(def, s, location.origin),
    // its React version, with whatever's been tuned here baked in as the defaults
    react: {
      install: (variant) => installCommand(location.origin, def.id, Object.fromEntries(Object.entries(s).filter(([k, v]) => v !== def.defaults[k])), variant),
      usage: () => usageSnippet(specFromDef(def, s, location.origin)),
    },
    onView(v) { view = v; mount(); },
    onCustom() { mount(); },
    restart() { if (ui) { ui.destroy(); ui = null; } mount(); setTimeout(() => ui?.replay(), 60); },
    settings: () => ({ ...s }),
    snapshot: () => ({ settings: { ...s } }),
    restore(b) { s = sanitize(def, { ...b.settings }); syncControls(); apply(); },
    applySettings(p) { s = sanitize(def, { ...s, ...p }); syncControls(); apply(); },
    offline(prompt) {
      s = offline(def, prompt, s); syncControls(); apply();
      ui?.replay();
      return 'Set it up here in the page from your words. Connect the AI (ANTHROPIC_API_KEY on the server) to change anything about it.';
    },
    cleanup() { ui?.destroy(); ui = null; dial?.destroy(); dial = null; },
  });
  let dial = null, quiet = false;
  const { $ } = lab;
  const stage = $('.kit-stage');

  function mount() {
    ui?.destroy();
    ui = view === 'preview' && !lab?.isCustom() ? mountIn(def, stage, s) : null;
  }
  function apply() {
    // settings that change how it's built remount it; the rest update it in place
    if (ui && def.rebuild?.some((k) => k in (apply.prev || {}) && apply.prev[k] !== s[k])) mount();
    else ui?.set(s);
    apply.prev = { ...s };
    lab.renderCode();
    store.set(keyOf(def), s);
    // changes from the Customize panel or the AI show up in the DialKit panel too
    if (dial && !quiet) { quiet = true; dial.setValues({ ...s }); quiet = false; }
  }
  apply.prev = { ...s };
  function syncControls() {
    for (const c of shown) {
      const [k, , type] = c, inp = $(`[data-k="${k}"]`), row = inp.parentElement;
      if (type === 'toggle') inp.checked = !!s[k];
      else inp.value = s[k];
      if (type === 'range') { row.querySelector('output').textContent = fmt(c, s[k]); row.querySelector('.cl-fill').style.width = `${((s[k] - c[3]) / (c[4] - c[3])) * 100}%`; }
      if (type === 'color') { const cd = row.querySelector('code'); cd.textContent = s[k]; cd.style.setProperty('--sw', s[k]); }
    }
  }

  $('.cl-grid').addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    s[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value;
    syncControls(); apply();
  });
  syncControls(); mount();
}
