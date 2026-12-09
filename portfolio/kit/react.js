// React versions of the interactive components. Each one is the same plain-JavaScript component the
// site runs, plus a small React wrapper that mounts it, turns its settings into typed props and
// passes prop changes through. They're served as shadcn registry items, so
// `npx shadcn@latest add <url>` drops one into a React app. Pure: no DOM, so the server builds them too.
//
// A spec is: { id, name, desc, css, mount (the mount function), settings (the tuned values, used as
// the defaults), props: [[key, tsType, about]], media: [[key, tsType, about, default, mountKey?]],
// fills? }. Media are passed to the mount function as a third argument (images and the like), under
// mountKey when the prop is named differently; `fills` means it fills its container, so needs a height.
import { sanitize, absolutize } from './source.js';

export const pascal = (name) => name.replace(/[^a-z0-9]+/gi, ' ').trim().split(' ').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
const camel = (name) => { const p = pascal(name); return p[0].toLowerCase() + p.slice(1); };
const RESERVED = new Set(['key', 'ref', 'children', 'className', 'style', 'background']);

export function specFromDef(def, settings = {}, origin) {
  const props = def.controls.map((c) => {
    const [k, label, type] = c;
    const t = type === 'range' ? 'number' : type === 'toggle' ? 'boolean' : type === 'select' ? c[3].map(([v]) => `'${v}'`).join(' | ') : 'string';
    return [k, t, def.props?.[k] || `${label}.`];
  });
  return { id: def.id, name: def.name, desc: def.desc, css: def.css, mount: def.mount, settings: absolutize(def, sanitize(def, settings), origin), props, media: [], fills: def.fills };
}

function jsModule(spec) {
  return `// ${spec.id}-core.js: ${spec.name}. ${spec.desc}
// Plain JavaScript with no dependencies. ${pascal(spec.name)} wraps it for React; it also works on its own:
// ${spec.mount.name}(element, settings${spec.media.length ? ', media' : ''}) returns { set, replay, destroy }.
export const CSS = ${JSON.stringify(spec.css)};

export ${spec.mount.toString()}
`;
}

function dts(spec) {
  const P = pascal(spec.name);
  return `export declare const CSS: string;

export interface ${P}Instance {
  set(settings: Record<string, unknown>): void;
  replay(): void;
  destroy(): void;
}

export declare function ${spec.mount.name}(host: HTMLElement, settings: Record<string, unknown>${spec.media.length ? ', media?: Record<string, unknown>' : ''}): ${P}Instance;
`;
}

function wrapper(spec, ts) {
  const P = pascal(spec.name), c = camel(spec.name), m = spec.mount.name;
  const props = spec.props.filter(([k]) => !RESERVED.has(k));
  const media = spec.media.filter(([k]) => !RESERVED.has(k));
  const mediaKeys = media.map(([k]) => k);
  const T = (s) => (ts ? s : '');
  const doc = (about) => `  /** ${about.replace(/\*\//g, '*\\/')} */\n`;
  return `'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
${ts ? "import type { CSSProperties } from 'react';\n" : ''}import { CSS, ${m} } from './${spec.id}-core.js';

/** The settings this copy was tuned with. Every prop falls back to these. */
export const ${c}Defaults = ${JSON.stringify(spec.settings, null, 2)};
${media.length ? `\n/** The default ${mediaKeys.join(', ')}. */\nexport const ${c}Media = ${JSON.stringify(Object.fromEntries(media.map(([k, , , d]) => [k, d])), null, 2)};\n` : ''}${ts ? `
export interface ${P}Props {
${props.map(([k, t, about]) => `${doc(about)}  ${k}?: ${t};`).join('\n')}
${media.map(([k, t, about]) => `${doc(about)}  ${k}?: ${t};`).join('\n')}${media.length ? '\n' : ''}  /** The colour behind the component, for the few places it cuts text out of its ink. Defaults to white. */
  background?: string;
  className?: string;
  style?: CSSProperties;
}

export interface ${P}Handle {
  /** Plays the component's little demo. */
  replay(): void;
}
` : ''}
export const ${P} = forwardRef${T(`<${P}Handle, ${P}Props>`)}(function ${P}({ background, className, style${mediaKeys.length ? `, ${mediaKeys.join(', ')}` : ''}, ...props }, ref) {
  const host = useRef${T('<HTMLDivElement>')}(null);
  const ui = useRef${T(`<ReturnType<typeof ${m}> | null>`)}(null);
  const shown = useRef('');
  const given = Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined));
  const settings = { ...${c}Defaults, ...given };
  const changed = JSON.stringify(settings);
${media.length ? `  const media = { ${media.map(([k, , , , mk]) => `${mk || k}: ${k} ?? ${c}Media.${k}`).join(', ')} };\n  const mediaKey = JSON.stringify(media);\n` : ''}
  useImperativeHandle(ref, () => ({ replay: () => ui.current?.replay() }), []);

  // mounted once (again if the media change); later prop changes go through set()
  useEffect(() => {
    if (!document.getElementById('${spec.id}-css')) {
      const tag = document.createElement('style');
      tag.id = '${spec.id}-css';
      tag.textContent = CSS;
      document.head.append(tag);
    }
    ui.current = ${m}(host.current${T('!')}, settings${media.length ? ', media' : ''});
    shown.current = changed;
    return () => { ui.current?.destroy(); ui.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [${media.length ? 'mediaKey' : ''}]);

  useEffect(() => {
    if (!ui.current || shown.current === changed) return;
    shown.current = changed;
    ui.current.set(settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changed]);

  return (
    <div
      ref={host}
      className={className}
      style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', ...(background ? { '--kit-bg': background } : null), ...style }${T(' as CSSProperties')}}
    />
  );
});

export default ${P};
`;
}

export function reactFiles(spec, variant = 'ts') {
  const ts = variant !== 'js', P = pascal(spec.name), ext = ts ? 'tsx' : 'jsx';
  return [
    [`${P}.${ext}`, wrapper(spec, ts)],
    [`${spec.id}-core.js`, jsModule(spec)],
    ...(ts ? [[`${spec.id}-core.d.ts`, dts(spec)]] : []),
  ];
}

export function registryItem(spec, variant = 'ts', origin = '') {
  const dir = `components/interactive/${spec.id}`;
  return {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: variant === 'js' ? `${spec.id}-js` : spec.id,
    type: 'registry:component',
    title: spec.name,
    description: spec.desc,
    author: 'Jesse Bishop',
    ...(origin ? { docs: `Live demo and sliders: ${origin}/#/components/${spec.id}` } : {}),
    dependencies: [],
    files: reactFiles(spec, variant).map(([name, content]) => ({ path: `interactive/${spec.id}/${name}`, type: 'registry:component', target: `${dir}/${name}`, content })),
  };
}

export function registryIndex(specs, origin = '') {
  return {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: 'jesse-bishop-interactive',
    homepage: origin || undefined,
    items: specs.flatMap((s) => ['ts', 'js'].map((v) => {
      const item = registryItem(s, v, origin);
      return { ...item, $schema: undefined, files: item.files.map(({ content, ...f }) => f) };
    })),
  };
}

// only the settings that differ from the component's own defaults travel in the install URL
const b64 = (s) => (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, 'utf8').toString('base64')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function installCommand(origin, id, changed = {}, variant = 'ts') {
  const q = Object.keys(changed).length ? `?s=${b64(JSON.stringify(changed))}` : '';
  return `npx shadcn@latest add "${origin}/r/${id}${variant === 'js' ? '-js' : ''}.json${q}"`;
}
export function decodeSettings(s) {
  try { return JSON.parse(Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')) || {}; } catch { return {}; }
}

export function usageSnippet(spec) {
  const P = pascal(spec.name);
  const fills = spec.fills ?? /position: absolute; inset: 0/.test(spec.css.split('\n')[0]);
  return `import { ${P} } from '@/components/interactive/${spec.id}/${P}';

export default function Example() {
  // the settings you tuned here are already its defaults; any prop overrides one
  return <${P}${fills ? " style={{ height: 480 }}" : ''} />;
}
`;
}
