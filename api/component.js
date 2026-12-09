import { KIT_IDS } from '../portfolio/kit/index.js';
import { editComponent, cleanSvg } from '../cardgen.mjs';

const COMPONENTS = ['holo-card', 'crosshair', 'radial-pop-out', 'flaming-dollar', 'build', ...KIT_IDS];

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    return res.status(503).json({ error: 'No AI connected' });
  }

  const b = req.body;
  if (!b || typeof b !== 'object') return res.status(400).json({ error: 'Bad request' });
  const component = COMPONENTS.includes(b.component) ? b.component : null;
  const prompt = String(b.prompt || '').trim().slice(0, 600);
  if (!component) return res.status(400).json({ error: 'Unknown component' });
  if (!prompt) return res.status(400).json({ error: 'Describe the change you want' });

  const list = (value, max) => (Array.isArray(value) ? value.slice(0, max) : []);
  const name = (item, fallback) => (typeof item.name === 'string' ? item.name.slice(0, 100) : fallback);
  const images = list(b.context?.images, 2);
  if (images.some((image) => !image || !['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(image.type)
    || typeof image.data !== 'string' || image.data.length > 1_350_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(image.data))) {
    return res.status(400).json({ error: 'An attached image is too large or has an unsupported format' });
  }
  const context = {
    images: images.map((image) => ({ name: name(image, 'Image'), type: image.type, data: image.data })),
    code: list(b.context?.code, 3).filter((item) => typeof item?.text === 'string')
      .map((item) => ({ name: name(item, 'Code snippet'), text: item.text.slice(0, 12000) })),
    components: [...new Set(list(b.context?.components, 2))].filter((id) => ['holo-card', 'crosshair', 'radial-pop-out', 'flaming-dollar', ...KIT_IDS].includes(id)),
  };

  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Accel-Buffering', 'no');
  res.statusCode = 200;

  const send = (event) => { res.write(`${JSON.stringify(event)}\n`); };
  const stop = new AbortController();
  req.on('close', () => { if (!res.writableEnded) stop.abort(); });

  try {
    const proto = req.headers['x-forwarded-proto'] || 'https';
    const host = req.headers.host;
    const origin = `${proto}://${host}`;
    const out = await editComponent({
      component,
      prompt,
      context,
      settings: b.settings || {},
      card: b.card || null,
      html: String(b.html || '').slice(0, 120000),
      custom: !!b.custom,
      controls: Array.isArray(b.controls) ? b.controls.slice(0, 20) : null,
    }, send, stop.signal, origin);
    if (out.card) {
      out.card.art = out.card.art ? cleanSvg(out.card.art) : null;
      if (out.card.image && !/^https?:\/\//i.test(out.card.image)) delete out.card.image;
    }
    send({ type: 'done', result: out });
  } catch (e) {
    if (!stop.signal.aborted) {
      console.error(e);
      send({ type: 'error', error: e.status === 422 ? e.message : 'The AI could not make that change right now. Try again.' });
    }
  }
  res.end();
}

export const config = {
  api: { bodyParser: { sizeLimit: '4mb' } },
  maxDuration: 60,
};
