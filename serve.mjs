// Tiny static file server for the portfolio, plus one AI endpoint for the card lab.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KIT_IDS } from './portfolio/kit/index.js';

const root = fileURLToPath(new URL('.', import.meta.url));
// the API key lives in .env.local beside this file (kept out of git); a key already
// set in the environment wins
try { process.loadEnvFile(join(root, '.env.local')); } catch { /* no .env.local: the labs work offline */ }
const port = Number(process.env.PORT || 5180);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.pdf': 'application/pdf',
  '.json': 'application/json',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.otf': 'font/otf',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.fbx': 'application/octet-stream',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

const json = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };

// POST /api/card {prompt}: a holo card spec from Claude (needs ANTHROPIC_API_KEY;
// without it the page makes the card itself)
async function cardApi(req, res) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) return json(res, 503, { error: 'No AI connected' });
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 4000) return json(res, 413, { error: 'Prompt too long' }); }
  const prompt = String(JSON.parse(body || '{}').prompt || '').trim().slice(0, 300);
  if (!prompt) return json(res, 400, { error: 'Describe the card you want' });
  try {
    const { generateCard, cleanSvg } = await import('./cardgen.mjs');
    const card = await generateCard(prompt);
    card.art = cleanSvg(card.art);
    json(res, 200, card);
  } catch (e) {
    console.error(e);
    json(res, e.status === 422 ? 422 : 502, { error: e.status === 422 ? e.message : 'The AI could not make that card right now' });
  }
}

// POST /api/chat {messages}: the "jesseGPT" chat, answering from about-me.md
async function chatApi(req, res) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) return json(res, 503, { error: 'No AI connected' });
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 20000) return json(res, 413, { error: 'Conversation too long' }); }
  try {
    const { chatReply } = await import('./chatgen.mjs');
    json(res, 200, { reply: await chatReply(JSON.parse(body || '{}').messages) });
  } catch (e) {
    console.error(e);
    json(res, e.status === 400 ? 400 : 502, { error: e.status === 400 ? e.message : 'The AI could not answer right now' });
  }
}

// POST /api/crosshair {prompt}: crosshair settings from Claude (same rules as cards)
async function crosshairApi(req, res) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) return json(res, 503, { error: 'No AI connected' });
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 4000) return json(res, 413, { error: 'Prompt too long' }); }
  const prompt = String(JSON.parse(body || '{}').prompt || '').trim().slice(0, 300);
  if (!prompt) return json(res, 400, { error: 'Describe the crosshair you want' });
  try {
    const { generateCrosshair } = await import('./cardgen.mjs');
    json(res, 200, await generateCrosshair(prompt));
  } catch (e) {
    console.error(e);
    json(res, e.status === 422 ? 422 : 502, { error: e.status === 422 ? e.message : 'The AI could not make that crosshair right now' });
  }
}

// POST /api/component {component, prompt, settings, card?, html, custom}: an open-ended
// edit. Claude sees the component's current code and returns settings, a card or a rewrite.
async function componentApi(req, res) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) return json(res, 503, { error: 'No AI connected' });
  req.setEncoding('utf8');
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 3_200_000) return json(res, 413, { error: 'That component and its attachments are too large to edit' }); }
  let b;
  try { b = JSON.parse(body || '{}'); } catch { return json(res, 400, { error: 'Bad request' }); }
  if (!b || typeof b !== 'object') return json(res, 400, { error: 'Bad request' });
  const component = ['holo-card', 'crosshair', 'radial-pop-out', 'flaming-dollar', 'build', ...KIT_IDS].includes(b.component) ? b.component : null;
  const prompt = String(b.prompt || '').trim().slice(0, 600);
  if (!component) return json(res, 400, { error: 'Unknown component' });
  if (!prompt) return json(res, 400, { error: 'Describe the change you want' });
  const list = (value, max) => Array.isArray(value) ? value.slice(0, max) : [];
  const name = (item, fallback) => typeof item.name === 'string' ? item.name.slice(0, 100) : fallback;
  const images = list(b.context?.images, 2);
  if (images.some((image) => !image || !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(image.type)
    || typeof image.data !== 'string' || image.data.length > 1_350_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(image.data))) {
    return json(res, 400, { error: 'An attached image is too large or has an unsupported format' });
  }
  const context = {
    images: images.map((image) => ({ name: name(image, 'Image'), type: image.type, data: image.data })),
    code: list(b.context?.code, 3).filter((item) => typeof item?.text === 'string')
      .map((item) => ({ name: name(item, 'Code snippet'), text: item.text.slice(0, 12000) })),
    components: [...new Set(list(b.context?.components, 2))].filter((id) => ['holo-card', 'crosshair', 'radial-pop-out', 'flaming-dollar', ...KIT_IDS].includes(id)),
  };
  // the answer streams as one JSON event per line: thinking, steps and code progress, then done or error
  res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
  const send = (event) => { if (!res.writableEnded) res.write(JSON.stringify(event) + '\n'); };
  const stop = new AbortController();
  res.on('close', () => { if (!res.writableEnded) stop.abort(); });
  try {
    const { editComponent, cleanSvg } = await import('./cardgen.mjs');
    const origin = `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}`;
    const out = await editComponent({ component, prompt, context, settings: b.settings || {}, card: b.card || null, html: String(b.html || '').slice(0, 120000), custom: !!b.custom, controls: Array.isArray(b.controls) ? b.controls.slice(0, 20) : null }, send, stop.signal, origin);
    if (out.card) {
      out.card.art = out.card.art ? cleanSvg(out.card.art) : null;
      if (out.card.image && !/^https?:\/\//i.test(out.card.image)) delete out.card.image;
    }
    send({ type: 'done', result: out });
  } catch (e) {
    if (stop.signal.aborted) return;
    console.error(e);
    send({ type: 'error', error: e.status === 422 ? e.message : 'The AI could not make that change right now. Try again.' });
  }
  res.end();
}

// /mcp: the component library for a visitor's own agent (see mcp.mjs). JSON-RPC over POST, no sessions.
async function mcpApi(req, res) {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
  for (const [k, v] of Object.entries(cors)) res.setHeader(k, v);
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const rpcError = (status, code, message) => json(res, status, { jsonrpc: '2.0', error: { code, message }, id: null });
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return rpcError(405, -32000, 'Send MCP requests as JSON-RPC over POST.'); }
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 200_000) return rpcError(413, -32600, 'Request too large'); }
  let parsed;
  try { parsed = JSON.parse(body); } catch { return rpcError(400, -32700, 'Parse error'); }
  const origin = `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}`;
  try {
    const { handleMcp } = await import('./mcp.mjs');
    await handleMcp(req, res, parsed, origin);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) rpcError(500, -32603, 'Internal error');
  }
}

http.createServer(async (req, res) => {
  if (new URL(req.url, 'http://x').pathname === '/mcp') return mcpApi(req, res);
  if (new URL(req.url, 'http://x').pathname.startsWith('/r/') && req.method === 'GET') {
    const { registryApi } = await import('./registry.mjs');
    return registryApi(req, res, `${req.headers['x-forwarded-proto'] || 'http'}://${req.headers.host}`);
  }
  if (new URL(req.url, 'http://x').pathname === '/api/component' && req.method === 'POST') return componentApi(req, res);
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/api/card' && req.method === 'POST') return cardApi(req, res);
  if (path === '/api/chat' && req.method === 'POST') return chatApi(req, res);
  if (path === '/api/crosshair' && req.method === 'POST') return crosshairApi(req, res);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(root, path));
  if (!file.startsWith(normalize(root))) { res.writeHead(403); return res.end(); }
  // never hand out dotfiles (.env.local holds the API key) or the server's own code
  if (/(^|[\\/])\./.test(file.slice(normalize(root).length)) || /^[\\/]?[^\\/]+\.(mjs|md)$/.test(file.slice(normalize(root).length))) { res.writeHead(404); return res.end('Not found'); }
  try {
    const data = await readFile(file);
    // video players ask for the file in pieces (Range requests); answer with just that piece
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range && extname(file) === '.mp4') {
      const size = data.length;
      const start = range[1] === '' ? Math.max(0, size - Number(range[2])) : Number(range[1]);
      const end = range[1] !== '' && range[2] !== '' ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start >= size || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end(); }
      res.writeHead(206, { 'Content-Type': 'video/mp4', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1, 'Cache-Control': 'no-store' });
      return res.end(data.subarray(start, end + 1));
    }
    // images may be drawn into WebGL by components installed on other sites, which needs CORS
    const image = ['.jpg', '.png', '.webp', '.svg'].includes(extname(file));
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', ...(image ? { 'Access-Control-Allow-Origin': '*' } : {}) });
    res.end(data);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
}).listen(port, () => console.log(`Jesse Bishop portfolio at http://localhost:${port}`));
