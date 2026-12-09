// The kit: components described as data (CSS, one mount function, settings and their controls),
// turned here into everything an agent or the lab needs from them: clean settings, a self-contained
// HTML file, a build prompt, a props table and the split files. Nothing here touches the DOM, so
// the MCP and AI servers import it too.
//
// A control is [key, label, type, ...]:
//   ['gap', 'Gap', 'range', min, max, step, unit]   ['size', 'Size', 'select', [[value, label], …]]
//   ['shadow', 'Shadow', 'toggle']   ['accent', 'Accent', 'color']   ['labels', 'Labels', 'text', maxLength]
// Text settings aren't in the Customize panel; the AI and the props change them.

export const slug = (def) => def.id;

export function fmt(c, v) {
  if (c[2] !== 'range') return String(v);
  const step = c[5], unit = c[6] || '';
  return `${(+v).toFixed(step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0)}${unit}`;
}

// whatever comes back from the AI, a person or storage is forced into range before it's used
export function sanitize(def, n = {}) {
  const s = { ...def.defaults };
  if (!n || typeof n !== 'object') return s;
  for (const c of def.controls) {
    const [k, , type] = c, v = n[k];
    if (v == null) continue;
    if (type === 'range') { const [, , , min, max, step] = c; s[k] = +(Math.round(Math.min(max, Math.max(min, +v || 0)) / step) * step).toFixed(4); }
    else if (type === 'select') { if (c[3].some(([o]) => o === String(v))) s[k] = String(v); }
    else if (type === 'toggle') { if (typeof v === 'boolean') s[k] = v; }
    else if (type === 'color') { if (/^#[0-9a-f]{6}$/i.test(String(v))) s[k] = String(v).toLowerCase(); }
    else if (type === 'text') { if (typeof v === 'string' && v.trim()) s[k] = v.replace(/\s+/g, ' ').trim().slice(0, c[3] || 80); }
  }
  return s;
}

export function propsOf(def) {
  return def.controls.map((c) => {
    const [k, label, type] = c;
    const t = type === 'range' ? 'number' : type === 'toggle' ? 'boolean' : type === 'select' ? c[3].map(([v]) => `'${v}'`).join(' | ') : 'string';
    const d = def.defaults[k], shown = typeof d === 'string' ? `'${d}'` : String(d);
    return [k, t, shown, def.props?.[k] || `${label}.`];
  });
}

// images kept on this site are relative paths; anything that leaves the site gets full URLs instead
export function absolutize(def, s, origin) {
  if (!origin || !def.absolute) return s;
  const x = { ...s };
  for (const k of def.absolute) if (typeof x[k] === 'string' && x[k] && !/^([a-z]+:|\/\/)/i.test(x[k])) x[k] = new URL(x[k].replace(/^\.?\//, ''), `${origin}/`).href;
  return x;
}

const settingsList = (def, s) => def.controls.map((c) => `- ${c[1]}: ${c[2] === 'text' ? `"${s[c[0]]}"` : fmt(c, s[c[0]])}`).join('\n');

export function standalone(def, s, origin) {
  s = absolutize(def, s, origin);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${def.name}</title>
<style>
body { margin: 0; min-height: 100vh; background: #f4f4f6; color: #18181b; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; --kit-bg: #f4f4f6; }
.stage { position: relative; height: 100vh; display: grid; place-items: center; overflow: hidden; }
${def.css}
</style>
</head>
<body>
<div class="stage"></div>
<script>
${def.mount.toString()}
${def.mount.name}(document.querySelector('.stage'), ${JSON.stringify(s)});
</script>
</body>
</html>
`;
}

export function agentPrompt(def, s, origin) {
  s = absolutize(def, s, origin);
  return `Build a ${def.name} component in exactly this style: ${def.about}

${def.feel ? `${def.feel(s)}\n\n` : ''}Settings:
${settingsList(def, s)}

It works with the mouse, keyboard and touch, uses the page's text colour (currentColor) for its ink so it fits light and dark themes, and respects prefers-reduced-motion. Respect the settings exactly; the look and the motion should match the reference.

Reference implementation (one self-contained file; split it into a component for my framework and turn the settings into props):

\`\`\`html
${standalone(def, s)}\`\`\`
`;
}

export function filesOf(def, s, origin) {
  s = absolutize(def, s, origin);
  const name = slug(def);
  return {
    usage: `<link rel="stylesheet" href="${name}.css" />

<!-- any element works as the area; the component sits in its middle -->
<div class="stage" style="display: grid; place-items: center; min-height: 420px"></div>

<script type="module">
  import { ${def.mount.name} } from './${name}.js';
  const ui = ${def.mount.name}(document.querySelector('.stage'), ${JSON.stringify(s, null, 2).replace(/\n/g, '\n  ')});
  // later: ui.set({ … }), ui.replay() or ui.destroy()
</script>
`,
    js: `// ${name}.js: ${def.desc}\nexport ${def.mount.toString()}\n`,
    css: def.css + '\n',
  };
}

// the component as an agent gets it, the same as "Copy for AI" (the MCP server serves this)
export function sourceOf(def, settings = {}, origin) {
  const s = absolutize(def, sanitize(def, settings), origin);
  return { settings: s, html: standalone(def, s), prompt: agentPrompt(def, s), props: propsOf(def), files: { js: filesOf(def, s).js, css: def.css } };
}

// without the AI, the page reads the prompt for the settings it can recognise
const COLORS = { red: '#e5484d', orange: '#f76b15', amber: '#ffb224', yellow: '#f5d90a', green: '#30a46c', teal: '#12a594', blue: '#0090ff', indigo: '#3e63dd',
  purple: '#8e4ec6', violet: '#6e56cf', pink: '#e93d82', black: '#111111', white: '#ffffff', gray: '#8b8d98', grey: '#8b8d98' };
export function offline(def, prompt, base) {
  const p = prompt.toLowerCase(), s = { ...base }, has = (re) => re.test(p);
  const ctl = (k) => def.controls.find((c) => c[0] === k);
  const toward = (k, f) => { const c = ctl(k); if (c && c[2] === 'range') s[k] = c[3] + (c[4] - c[3]) * f; };
  if (has(/bouncy|bouncier|springy|jelly|wobbl|playful/)) { toward('bounce', 0.85); toward('stretch', 0.85); }
  if (has(/calm|subtle|gentle|minimal|quiet|stiff/)) { toward('bounce', 0.15); toward('stretch', 0.2); }
  if (has(/slow(er)?|dreamy|lazy/)) { toward('speed', 0.2); toward('duration', 0.85); }
  if (has(/fast(er)?|snappy|quick/)) { toward('speed', 0.85); toward('duration', 0.15); }
  if (has(/big(ger)?|large(r)?/)) toward('size', 0.85); else if (has(/small(er)?|tiny|compact/)) toward('size', 0.15);
  if (has(/round(er)?|pill/)) toward('radius', 1); else if (has(/square|sharp/)) toward('radius', 0.1);
  const color = Object.keys(COLORS).find((c) => new RegExp(`\\b${c}\\b`).test(p));
  if (color) { const c = def.controls.find((x) => x[2] === 'color'); if (c) s[c[0]] = COLORS[color]; }
  for (const [re, patch] of def.words || []) if (re.test(p)) Object.assign(s, typeof patch === 'function' ? patch(s) : patch);
  const quoted = prompt.match(/["“]([^"”]{1,80})["”]/), text = def.controls.find((c) => c[2] === 'text');
  if (quoted && text) s[text[0]] = quoted[1];
  return sanitize(def, s);
}
