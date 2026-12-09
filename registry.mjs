// /r/: a shadcn registry of the interactive components' React versions (see portfolio/kit/react.js).
//   /r/registry.json        every item
//   /r/<id>.json            TypeScript version   /r/<id>-js.json   JavaScript version
//   ?s=<base64url JSON>      settings tuned on the site, baked in as the component's defaults
import { KIT } from './portfolio/kit/index.js';
import { specFromDef, registryItem, registryIndex, decodeSettings } from './portfolio/kit/react.js';
import { popoutReactSpec } from './portfolio/popout.js';
import { flamingReactSpec } from './portfolio/flaming.js';
import { crosshairReactSpec } from './portfolio/crosshair.js';

const SPECS = {
  crosshair: crosshairReactSpec,
  'radial-pop-out': popoutReactSpec,
  'flaming-dollar': flamingReactSpec,
  ...Object.fromEntries(KIT.map((d) => [d.id, (s, origin) => specFromDef(d, s, origin)])),
};

export function registryApi(req, res, origin) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const url = new URL(req.url, origin);
  const name = url.pathname.replace(/^\/r\//, '').replace(/\.json$/, '');
  let body = null;
  if (name === 'registry') body = registryIndex(Object.values(SPECS).map((make) => make({}, origin)), origin);
  else {
    const js = name.endsWith('-js'), id = js ? name.slice(0, -3) : name;
    if (SPECS[id]) body = registryItem(SPECS[id](decodeSettings(url.searchParams.get('s') || ''), origin), js ? 'js' : 'ts', origin);
  }
  if (!body) { res.writeHead(404, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: `No component called "${name}". See /r/registry.json` })); }
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body, null, 2));
}
