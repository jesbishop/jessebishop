// Turns a short prompt ("make a sloth card") into a holo card spec with Claude.
// The card's look is fixed by the page; Claude only fills in the content: a name,
// stats, an attack, flavour text and a small SVG illustration for the art window.
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import * as z from 'zod/v4';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KIT } from './portfolio/kit/index.js';

const TYPES = ['electric', 'fire', 'water', 'grass', 'psychic', 'dark', 'fairy', 'steel', 'normal', 'earth'];

const CardSpec = z.object({
  name: z.string().describe('Short creature name, 1-2 words, max 14 characters'),
  hp: z.number().int().describe('Hit points, a multiple of 10 between 30 and 250'),
  type: z.enum(TYPES).describe('The elemental type that best fits the subject'),
  stage: z.enum(['BASIC', 'STAGE 1', 'STAGE 2']),
  species: z.string().describe('A short "___ Card" species line, e.g. "Sleepy Card"'),
  ability: z.object({
    name: z.string().describe('A utility move with no damage, 1-2 words, e.g. "Charge Up"'),
    text: z.string().describe('One short sentence describing it'),
  }),
  attack: z.object({
    name: z.string().describe('Attack name, 1-3 words'),
    cost: z.number().int().describe('Energy cost, 1 to 3'),
    damage: z.number().int().describe('Damage, a multiple of 10'),
    text: z.string().describe('One short sentence describing the attack effect'),
  }),
  weakness: z.enum(TYPES),
  resistance: z.enum(TYPES),
  retreat: z.number().int().describe('Retreat cost, 0 to 3'),
  flavor: z.string().describe('One or two playful sentences of flavour text, max 140 characters'),
  art: z.string().describe(
    'A complete <svg viewBox="0 0 300 420" xmlns="http://www.w3.org/2000/svg">...</svg> full-art portrait illustration that fills ' +
    'the whole card edge to edge: a dynamic scenic background (sky, energy, landscape) covering every pixel, and the creature large and ' +
    'in an energetic pose with its head and body between y=60 and y=300 (text covers the bottom of the card). Bold, flat, ' +
    'cartoon shapes with clear outlines and a few highlights. Shapes only: no text, no <script>, no <image>, no external ' +
    'references, no CSS. Under 9000 characters. Leave it empty when image is set.').optional(),
  image: z.string().optional().describe('URL of a real picture from find_images or generate_image, used exactly as given. When set it fills the whole card face (like a photo of a real card) and art is not used.'),
});

const SYSTEM = `You design collectible trading cards for a portfolio's card builder. The visual style, frame and holographic foil are fixed by the page; you only write the content of one card for the subject the user asks for. Make it charming and coherent: the type, ability, attack and flavour should all suit the subject, and the numbers should feel balanced. Keep every text field short, because it has to fit on a small card.

Every creature is an original design. If the request names an existing character from a game, film, show or brand, do not draw it or use its name: invent a new creature that captures the general idea (an electric mouse, a fire lizard) with its own name and look.`;

let client;
export async function generateCard(prompt) {
  client ??= new Anthropic();
  const response = await client.beta.messages.parse({
    model: 'claude-opus-5-5',
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default', // if a request is declined, the API retries it on a fallback model
    output_config: { effort: 'low', format: betaZodOutputFormat(CardSpec) },
    system: SYSTEM,
    messages: [{ role: 'user', content: `Make a card for: ${prompt}` }],
  });
  if (response.stop_reason === 'refusal') throw Object.assign(new Error('That card could not be made. Try another subject.'), { status: 422 });
  if (!response.parsed_output) throw new Error('The card came back incomplete. Try again.');
  return response.parsed_output;
}

// A crosshair cursor's settings from a short description ("thin red dotted lines,
// very smooth"). The component itself is fixed; Claude only picks its settings.
const CrosshairSpec = z.object({
  color: z.string().describe('Line colour as a #rrggbb hex, or "auto" to follow the page text colour'),
  lineStyle: z.enum(['solid', 'dashed', 'dotted']),
  thickness: z.number().int().describe('Line thickness in px, 1 to 6'),
  opacity: z.number().describe('Line opacity, 0.1 to 1'),
  gap: z.number().int().describe('Empty space around the cursor point in px, 0 to 40'),
  fade: z.number().describe('How much the lines fade toward the edges, 0 (none) to 1 (fully)'),
  smoothing: z.number().describe('How lazily the crosshair follows the pointer, 0 (instant) to 0.9 (very floaty)'),
  blend: z.enum(['normal', 'difference', 'exclusion', 'multiply', 'screen']),
  target: z.enum(['lock', 'brackets', 'none']).describe('lock: snap to and frame links/buttons/headings; brackets: frame them only; none: ignore them'),
  coordinates: z.boolean().describe('Show live x/y coordinate tags on the axes'),
  pulse: z.boolean().describe('Ring pulse on click'),
  hideCursor: z.boolean().describe('Hide the system cursor so only the crosshair shows'),
  summary: z.string().describe('One short sentence describing the crosshair, max 90 characters'),
});
export async function generateCrosshair(prompt) {
  client ??= new Anthropic();
  const response = await client.beta.messages.parse({
    model: 'claude-opus-5-5',
    max_tokens: 4000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: betaZodOutputFormat(CrosshairSpec) },
    system: 'You configure a crosshair cursor component for a portfolio. Pick settings that match the description; when it names a feeling or a theme (sniper, blueprint, neon, calm), translate it into concrete settings. Keep anything not mentioned close to a clean default: auto colour, solid 1px lines, opacity 0.85, no gap, no fade, smoothing 0.35, normal blend, lock, coordinates and pulse on, cursor shown.',
    messages: [{ role: 'user', content: `Crosshair: ${prompt}` }],
  });
  if (response.stop_reason === 'refusal') throw Object.assign(new Error('That crosshair could not be made. Try another description.'), { status: 422 });
  if (!response.parsed_output) throw new Error('The settings came back incomplete. Try again.');
  return response.parsed_output;
}

// ---- open-ended edits: the prompt can change anything about a component ----------------
// Claude always gets the component's current code and settings, then picks the smallest
// change that does what was asked: new settings, a new card (holo card), or a rewrite.
const hex = z.string().describe('#rrggbb');
const SETTINGS = {
  'holo-card': z.object({
    look: z.enum(['Full Art', 'Classic']).optional(),
    preset: z.enum(['Bursts', 'Stars', 'Shards', 'Cosmos', 'Rainbow', 'Swirl', 'Glitter']).optional(),
    foil: hex.optional().describe('Foil metal colour'),
    intensity: z.number().optional().describe('0 to 1'), scale: z.number().optional().describe('Pattern size, 0.5 to 2'),
    edge: z.number().optional().describe('Edge sparkle, 0 to 1'), frame: z.number().optional().describe('Border width %, 0 to 10'),
    glare: z.number().optional().describe('0 to 1'), tilt: z.number().optional().describe('Max tilt degrees, 0 to 35'),
    hover: z.number().optional().describe('Hover scale, 1 to 1.2'), radius: z.number().optional().describe('Corner radius px, 0 to 28'),
    width: z.number().optional().describe('Card width px, 220 to 420'), shimmer: z.boolean().optional(), shadow: z.boolean().optional(),
  }),
  crosshair: z.object({
    color: z.string().optional().describe('#rrggbb, or "auto" to follow the page text colour'),
    scope: z.enum(['container', 'page']).optional(), target: z.enum(['lock', 'brackets', 'none']).optional(),
    lineStyle: z.enum(['solid', 'dashed', 'dotted']).optional(), blend: z.enum(['normal', 'difference', 'exclusion', 'multiply', 'screen']).optional(),
    thickness: z.number().optional().describe('1 to 6'), opacity: z.number().optional().describe('0.1 to 1'), gap: z.number().optional().describe('0 to 40'),
    fade: z.number().optional().describe('0 to 1'), smoothing: z.number().optional().describe('0 to 0.9'),
    coordinates: z.boolean().optional(), pulse: z.boolean().optional(), hideCursor: z.boolean().optional(),
  }),
  'radial-pop-out': z.object({
    trigger: z.enum(['hover', 'click']).optional(), layout: z.enum(['ring', 'arc', 'scatter']).optional(),
    count: z.number().optional().describe('Photos, 3 to 10'), spread: z.number().optional().describe('Distance as a multiple of the cover, 0.6 to 1.6'),
    tilt: z.number().optional().describe('Max photo rotation degrees, 0 to 30'), size: z.number().optional().describe('Photo width as a share of the cover, 0.4 to 1'),
    duration: z.number().optional().describe('Seconds per photo, 0.2 to 1.2'), bounce: z.number().optional().describe('Overshoot, 0 to 1'),
    stagger: z.number().optional().describe('Seconds between photos, 0 to 0.12'), parallax: z.number().optional().describe('Lean toward the pointer in px, 0 to 30'),
    lift: z.number().optional().describe('Cover scale while open, 1 to 1.2'), radius: z.number().optional().describe('Corner radius px, 0 to 28'), shadow: z.boolean().optional(),
  }),
  'flaming-dollar': z.object({
    palette: z.enum(['rainbow', 'iron', 'white']).optional().describe('Thermal colours: rainbow, ironbow, or white hot'), note: z.enum(['1', '20', '100']).optional().describe('Which bill'),
    heat: z.number().optional().describe('Idle warmth, 0 to 0.6'), flame: z.number().optional().describe('Flame height multiple, 0 to 1.5'),
    halo: z.number().optional().describe('Heat halo size, 0.3 to 2'), flutter: z.number().optional().describe('How much the bill waves, 0 to 1.5'),
    tilt: z.number().optional().describe('Resting angle degrees, -30 to 30'), size: z.number().optional().describe('Bill size, 0.6 to 1.3'),
    touch: z.number().optional().describe('Heat the pointer leaves, 0 to 1'), cool: z.number().optional().describe('Seconds to cool down, 0.3 to 5'),
    grain: z.number().optional().describe('Film grain, 0 to 1'), lean: z.number().optional().describe('Lean toward the pointer in degrees, 0 to 20'),
    painting: z.boolean().optional().describe('Landscape painting behind it'), captionOn: z.boolean().optional(), readout: z.boolean().optional().describe('Corner labels and °F readout'),
    caption: z.string().optional().describe('The line of type over the bill, up to 80 characters'),
  }),
};
// kit components describe their own settings: each control becomes an optional field
function kitSchema(def) {
  return z.object(Object.fromEntries(def.controls.map((c) => {
    const [k, label, type] = c;
    const field = type === 'range' ? z.number().describe(`${label}, ${c[3]} to ${c[4]}`) : type === 'toggle' ? z.boolean() : type === 'select' ? z.enum(c[3].map(([v]) => v)) : type === 'color' ? hex : z.string().describe(`${label}, up to ${c[3] || 80} characters`);
    return [k, field.optional()];
  })));
}
for (const def of KIT) SETTINGS[def.id] = kitSchema(def);
const ABOUT = {
  'holo-card': 'a collectible trading card with a holographic foil, glare and glitter that follow the pointer as the card tilts. It has two layouts (Full Art: the illustration fills the card behind the text; Classic: the art sits in a framed window) and card content (name, HP, type, ability, attack, weakness, resistance, retreat, flavour, SVG art).',
  crosshair: 'a crosshair cursor: full-length lines through the pointer inside its container (or the whole page), live x/y coordinate tags, and it locks onto links, buttons and headings, framing them with corner brackets and a width × height label.',
  'radial-pop-out': 'a square cover card (a Japan travel poster) with photos hidden behind it that burst out into a ring, fan or scatter on hover or click, each springing into place with a tilt while the stack leans toward the pointer.',
  'flaming-dollar': 'a dollar bill seen through a thermal camera (false-colour heat palette, heat halo, film grain) floating over a full-bleed Hudson River School painting with a caption over it. On hover it catches fire: the temperature readout climbs to 451°F, flames rise off the bill, it flutters faster, and the pointer leaves warm marks that cool down.',
  build: 'a new component starting from a blank preview',
  ...Object.fromEntries(KIT.map((d) => [d.id, d.about])),
};
const NAMES = { 'holo-card': 'Holo Card', crosshair: 'Crosshair', 'radial-pop-out': 'Radial Pop-out', 'flaming-dollar': 'Flaming Dollar', build: 'Component Builder', ...Object.fromEntries(KIT.map((d) => [d.id, d.name])) };
// a control in the Customize panel of a rewritten component; the page calls window.labSet(key, value) in the frame
const Control = z.object({
  key: z.string().describe('camelCase id, passed to labSet'),
  label: z.string().describe('Short label, 1-2 words, Title Case'),
  type: z.enum(['range', 'toggle', 'select', 'color']),
  min: z.number().optional(), max: z.number().optional(), step: z.number().optional(),
  unit: z.string().optional().describe('Shown after a range value, e.g. px, °, %'),
  options: z.array(z.string()).optional().describe('For select'),
  value: z.string().describe('Starting value as text: a number, true or false, one of the options, or #rrggbb'),
});

// ---- streamed answers: the person watches the AI think and work ------------------------------
// Claude answers in tags rather than JSON, so the code needs no escaping and every <step> it writes
// can be shown the moment it's finished; the component file comes last, between FILE tags.
const FILE_OPEN = '<new-file>', FILE_CLOSE = '</new-file>';
const schemaText = (schema) => JSON.stringify(z.toJSONSchema(schema));
const tag = (text, name) => { const m = text.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`)); return m ? m[1].trim() : null; };
const jsonTag = (text, name) => {
  const t = tag(text, name);
  if (t == null) return null;
  try { return JSON.parse(t.replace(/^```(?:json)?\s*/, '').replace(/```$/, '')); } catch { return null; }
};
const fileOf = (text) => {
  const a = text.indexOf(FILE_OPEN);
  if (a < 0) return '';
  const b = text.indexOf(FILE_CLOSE, a);
  return text.slice(a + FILE_OPEN.length, b < 0 ? undefined : b).trim().replace(/^```html?\s*/, '').replace(/```$/, '').trim();
};
const controlsOf = (list) => (Array.isArray(list) ? list : [])
  .map((c) => ({ ...c, value: String(c?.value ?? '') }))
  .filter((c) => Control.safeParse(c).success);

// ---- pictures: real ones from the web first, a generated one when nothing real fits ----------------
const UA = 'JesseBishopPortfolio/1.0 (component lab image search)';
const IMAGE_TOOLS = [
  {
    name: 'find_images',
    description: 'Search the web (Wikimedia Commons, then Openverse) for real photos and scans. Returns up to 6 candidates with their URLs, and shows you each picture so you can check it really shows what was asked for.',
    input_schema: { type: 'object', properties: { query: { type: 'string', description: 'What to search for, e.g. "Babe Ruth 1933 Goudey baseball card"' } }, required: ['query'] },
  },
  {
    name: 'generate_image',
    description: 'Generate a new picture with an image model, for when no real picture fits. Returns its URL and shows it to you.',
    input_schema: { type: 'object', properties: {
      prompt: { type: 'string', description: 'A detailed description of the picture' },
      aspect: { type: 'string', enum: ['1:1', '3:4', '4:3', '2:3', '3:2', '9:16', '16:9'], description: 'Aspect ratio; 2:3 suits a trading card face' },
    }, required: ['prompt'] },
  },
];
const IMAGES_NOTE = `Pictures: when the request needs a picture of something real (a person, a real trading card, a product, a place, an artwork, a brand), never draw or invent it. Call find_images, look at the candidates and use one that really shows it: for a card of a real trading card, a scan of that actual card; for a person, a clear photo of them. If none fit, search again with other words. Only when nothing real fits, call generate_image. Draw SVG art only for imaginary subjects. Use image URLs exactly as the tools return them; they may be used in the component.`;

async function fetchJson(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}
async function searchCommons(query) {
  const api = new URL('https://commons.wikimedia.org/w/api.php');
  for (const [k, v] of Object.entries({ action: 'query', format: 'json', generator: 'search', gsrsearch: `${query} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '10',
    prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: '900' })) api.searchParams.set(k, v);
  const pages = Object.values((await fetchJson(api)).query?.pages || {}).sort((a, b) => a.index - b.index);
  return pages.map((p) => {
    const ii = p.imageinfo?.[0];
    if (!ii || !/image\/(jpeg|png|webp)/.test(ii.mime)) return null;
    return { title: p.title.replace(/^File:/, ''), url: ii.thumburl || ii.url, preview: ii.thumburl || ii.url, width: ii.thumbwidth || ii.width, height: ii.thumbheight || ii.height,
      source: ii.descriptionurl, license: ii.extmetadata?.LicenseShortName?.value || '' };
  }).filter(Boolean);
}
async function searchOpenverse(query) {
  const data = await fetchJson(`https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page_size=10`);
  return (data.results || []).map((r) => ({ title: r.title || query, url: r.url, preview: r.thumbnail || r.url, width: r.width, height: r.height, source: r.foreign_landing_url, license: r.license }));
}
// a candidate as Claude sees it: the picture itself, fetched here so it doesn't depend on hotlinking rules
async function asImageBlock(url) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(12000) });
    const type = (r.headers.get('content-type') || '').split(';')[0];
    if (!r.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type)) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 3_500_000) return null;
    return { type: 'image', source: { type: 'base64', media_type: type, data: buf.toString('base64') } };
  } catch { return null; }
}
async function findImages({ query }, emit) {
  emit({ type: 'step', text: `Searching the web for “${String(query).slice(0, 80)}”` });
  let found = [];
  try { found = await searchCommons(query); } catch { /* try the next source */ }
  if (found.length < 3) { try { found = found.concat(await searchOpenverse(query)); } catch { /* nothing more */ } }
  const out = [];
  for (const c of found) {
    if (out.length >= 6) break;
    const block = await asImageBlock(c.preview);
    if (block) out.push({ ...c, block });
  }
  emit({ type: 'step', text: out.length ? `Found ${out.length} image${out.length === 1 ? '' : 's'} to choose from` : 'No matching images found' });
  if (!out.length) return [{ type: 'text', text: 'No images found. Try other words, or call generate_image.' }];
  return out.flatMap((c, i) => [
    { type: 'text', text: `Image ${i + 1}: ${c.title} (${c.width}×${c.height}${c.license ? `, ${c.license}` : ''})\nURL: ${c.url}\nSource: ${c.source}` },
    c.block,
  ]);
}
// Nano Banana (Gemini's image model); the picture is saved beside the site so the page can load it
async function generateImage({ prompt, aspect }, emit, origin) {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!key) return [{ type: 'text', text: 'Image generation is not set up on this server. Draw the picture as SVG art instead.' }];
  emit({ type: 'step', text: 'Generating an image with Nano Banana' });
  const model = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, signal: AbortSignal.timeout(90000),
      body: JSON.stringify({ contents: [{ parts: [{ text: String(prompt) }] }], generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: aspect || '1:1' } } }),
    });
    const part = (await r.json()).candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
    if (!part) throw new Error('no image');
    const { mimeType, data } = part.inlineData;
    const buf = Buffer.from(data, 'base64');
    const name = `${createHash('sha1').update(buf).digest('hex').slice(0, 16)}.${mimeType === 'image/jpeg' ? 'jpg' : 'png'}`;
    const dir = join(dirname(fileURLToPath(import.meta.url)), 'portfolio', 'generated');
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, name), buf);
    emit({ type: 'step', text: 'Generated a new image' });
    return [{ type: 'text', text: `URL: ${origin}/portfolio/generated/${name}` }, { type: 'image', source: { type: 'base64', media_type: mimeType, data } }];
  } catch {
    return [{ type: 'text', text: 'The image could not be generated. Draw the picture as SVG art instead.' }];
  }
}

// one streamed request: forwards the thinking as it's written, each finished <step>, and how much code is
// done. With tools it keeps going until Claude stops asking for pictures.
async function streamTagged({ system, content, effort = 'medium', signal, origin, tools = false }, emit) {
  const messages = [{ role: 'user', content }];
  let text = '', steps = 0, chars = 0;
  for (let turn = 0; turn < 8; turn++) {
    const stream = client.beta.messages.stream({
      model: 'claude-opus-5-5',
      max_tokens: 64000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      thinking: { type: 'adaptive', display: 'summarized' },
      output_config: { effort },
      system,
      ...(tools ? { tools: IMAGE_TOOLS } : {}),
      messages,
    }, { signal });
    for await (const ev of stream) {
      if (ev.type !== 'content_block_delta') continue;
      if (ev.delta.type === 'thinking_delta') { emit({ type: 'thinking', text: ev.delta.thinking }); continue; }
      if (ev.delta.type !== 'text_delta') continue;
      text += ev.delta.text;
      const at = text.indexOf(FILE_OPEN);
      const done = [...(at < 0 ? text : text.slice(0, at)).matchAll(/<step>([\s\S]*?)<\/step>/g)];
      for (; steps < done.length; steps++) emit({ type: 'step', text: done[steps][1].trim().slice(0, 160) });
      if (at >= 0 && text.length - at - chars > 600) { chars = text.length - at; emit({ type: 'code', chars }); }
    }
    const final = await stream.finalMessage();
    if (final.stop_reason === 'refusal') throw Object.assign(new Error('That change could not be made. Try describing it another way.'), { status: 422 });
    if (final.stop_reason === 'max_tokens') throw Object.assign(new Error('That change came out too long. Try asking for less at once.'), { status: 422 });
    if (final.stop_reason !== 'tool_use') return text;
    messages.push({ role: 'assistant', content: final.content });
    const results = [];
    for (const call of final.content.filter((b) => b.type === 'tool_use')) {
      const output = call.name === 'find_images' ? await findImages(call.input, emit)
        : call.name === 'generate_image' ? await generateImage(call.input, emit, origin)
          : [{ type: 'text', text: 'Unknown tool' }];
      results.push({ type: 'tool_result', tool_use_id: call.id, content: output });
    }
    messages.push({ role: 'user', content: results });
  }
  throw new Error('The AI took too many steps finding pictures. Try again.');
}

const STEPS_NOTE = 'Start with 3 to 8 <step>…</step> lines: short present-tense sentences, in the order you do the work, written for the person watching it happen (for example "Reading how the card tilts", "Laying three cards out in a row", "Adding sliders for spacing and width"). Be concrete; no filler.';

export async function editComponent({ component, prompt, context, settings, card, html, custom, controls }, emit = () => {}, signal, origin = '') {
  client ??= new Anthropic();
  const building = component === 'build';
  const modes = custom ? ['values', 'rewrite'] : building ? ['rewrite'] : component === 'holo-card' ? ['settings', 'card', 'rewrite'] : ['settings', 'rewrite'];
  const format = `How to answer: plain text in these tags, nothing outside them.
1. ${STEPS_NOTE}
2. <mode>${modes.join(' or ')}</mode>
3. <summary>One short sentence telling the person what changed, max 100 characters</summary>
4. Then, by mode:
${!building && !custom ? `- settings: <settings>a JSON object with only the settings that change, matching ${schemaText(SETTINGS[component])}</settings>\n` : ''}${component === 'holo-card' && !custom ? `- card: <card>the complete new card content as JSON, matching ${schemaText(CardSpec)}</card>\n` : ''}${custom ? '- values: <values>a JSON array of {"key": "...", "value": "..."} for the existing controls that change</values>\n' : ''}- rewrite: <controls>a JSON array with the complete list of controls, each matching ${schemaText(Control)}</controls>, then one more <step> about writing the code, then ${FILE_OPEN}the complete new HTML document${FILE_CLOSE}`;
  const system = `You edit one UI component in a portfolio's component lab: ${NAMES[component]}, ${ABOUT[component]}

The person can ask for anything, from a small tweak to a complete redesign or new behaviour; nothing is off limits. You are given the component's current code (the reference to start from) and its current settings. Choose the smallest mode that fully does what they asked:
${custom ? `- values: the request is fully covered by moving the current controls (listed below). Return only the controls that change.
- rewrite: anything else. The current code is already a custom version; edit it.` : building ? '- rewrite: Build the requested component from the blank document and include its working preview and controls.' : `- settings: the request is fully covered by the component's settings. Return only the settings that change.
${component === 'holo-card' ? '- card: they want a different card (another creature, other text or stats) in the same style. Return the complete card content; the page draws it.\n' : ''}- rewrite: anything else (a new layout, new elements, new behaviour or animation, a different look, or settings plus something they can't express).`}

Nothing about the component is fixed. They can reshape it completely: "add three cards in a row", "make it a carousel instead of a card", "turn it into a pricing table". Do the whole thing, rebuilding the layout, elements and behaviour as far as the request needs, while keeping the parts they didn't ask to change.

Every version must have sliders. For a rewrite, return the complete new HTML document, and the complete list of controls for its Customize panel (4 to 14 sliders, toggles, selects or colour pickers, mostly sliders). Never return a rewrite without controls. Replace, remove or add controls so they fit the new version: keep the ones that still make sense, drop ones that no longer apply, and add new ones for anything new worth tuning. The page drives the component by calling window.labSet(key, value) inside the frame (value is a number, a boolean, or a string for select and colour). Define labSet in your script so every control visibly changes the component live, and apply each control's starting value yourself on load so the file looks right on its own.

The rewrite's html: Start from the current code and keep everything they did not ask to change. Keep it one self-contained file with inline CSS and JavaScript, no external scripts, fonts or network requests; images only from URLs the current code already uses or that find_images or generate_image returned. Leave the page background transparent, keep it centred and fill the whole viewport: it is previewed inside a frame that already has its own border and rounded corners on the portfolio, so don't draw an outer box, border or card around the component. The portfolio has dark, light and tan modes: the frame sets data-theme on <html> to "dark", "light" or "tan" with the matching color-scheme, so let plain text inherit the page colour (or style it per data-theme) rather than hard-coding black or white.

${IMAGES_NOTE}${component === 'holo-card' ? ' For this Holo Card, a card of a real person or a real trading card is card mode with image set to the picture you chose.' : ''} Keep it the same component unless they ask to turn it into something else, and make sure it still works.

Anything you draw or generate is an original design: never draw or generate a character owned by a game, film, show or brand. For real people, real trading cards and other real things, use a real picture from find_images instead of drawing them; only if no real picture can be found, make an original that captures the idea.

${format}`;
  const ctlNote = custom && controls ? `
Current controls (with current values): ${JSON.stringify(controls)}` : '';
  const cardNote = card ? `\nCurrent card content (art left out): ${JSON.stringify(card)}` : '';
  const content = [];
  for (const image of context?.images || []) {
    content.push({ type: 'text', text: `Image reference: ${image.name}` });
    content.push({ type: 'image', source: { type: 'base64', media_type: image.type, data: image.data } });
  }
  for (const file of context?.code || []) {
    content.push({ type: 'text', text: `Code reference (${file.name}):\n${file.text}` });
  }
  for (const id of context?.components || []) {
    content.push({ type: 'text', text: `Component reference: ${NAMES[id]} — ${ABOUT[id]}` });
  }
  content.push({
    type: 'text',
    text: `${custom ? '' : `Current settings: ${JSON.stringify(settings)}`}${ctlNote}${cardNote}\n\nCurrent code:\n\`\`\`html\n${html}\n\`\`\`\n\nRequest: ${prompt}`,
  });
  const text = await streamTagged({ system, content, signal, origin, tools: true }, emit);
  const mode = tag(text, 'mode');
  if (!modes.includes(mode)) throw new Error('The edit came back incomplete. Try again.');
  const out = { mode, summary: (tag(text, 'summary') || 'Done.').slice(0, 160) };
  if (mode === 'settings') { const r = SETTINGS[component].safeParse(jsonTag(text, 'settings') ?? {}); out.settings = r.success ? r.data : {}; }
  if (mode === 'card') {
    const r = CardSpec.safeParse(jsonTag(text, 'card'));
    if (!r.success) throw new Error('The card came back incomplete. Try again.');
    out.card = r.data;
  }
  if (mode === 'values') out.values = (jsonTag(text, 'values') || []).filter((v) => v && typeof v.key === 'string').map((v) => ({ key: v.key, value: String(v.value) }));
  if (mode === 'rewrite') {
    out.html = fileOf(text);
    out.controls = controlsOf(jsonTag(text, 'controls'));
    if (!/<html|<body|<div|<svg/i.test(out.html)) throw new Error('The rewrite came back empty. Try again.');
    if (out.controls.length < 3 || !/labSet/.test(out.html)) Object.assign(out, await addControls(out.html, prompt, emit, signal));
  }
  return out;
}

// a rewrite that came back without working controls gets them added, so every version has sliders
async function addControls(html, prompt, emit, signal) {
  emit({ type: 'phase', text: 'Adding sliders' });
  const system = `You add a Customize panel to a UI component. Keep the component looking and behaving exactly as it does. Define window.labSet(key, value) in its script so that every control you list visibly changes the component live (value is a number for sliders, a boolean for toggles, a string for selects and colours), and apply each control's starting value on load. Pick the 4 to 12 things most worth tuning, mostly as sliders: sizes, spacing, counts, speeds, colours, radii, intensities.

How to answer: plain text in these tags, nothing outside them.
1. ${STEPS_NOTE}
2. <controls>a JSON array with the complete list of controls, each matching ${schemaText(Control)}</controls>
3. ${FILE_OPEN}the complete HTML document, unchanged except for labSet and anything it needs${FILE_CLOSE}`;
  const text = await streamTagged({ system, content: `It was just made from this request: ${prompt}\n\n\`\`\`html\n${html}\n\`\`\``, effort: 'low', signal }, emit);
  const out = { html: fileOf(text), controls: controlsOf(jsonTag(text, 'controls')) };
  if (!out.controls.length || !/labSet/.test(out.html)) throw new Error('The new version came back without sliders. Try again.');
  return out;
}

// SVG from the model goes straight into the page, so keep only drawing elements
export function cleanSvg(svg) {
  const s = String(svg);
  if (!/^\s*<svg[\s>]/i.test(s) || /<\s*(script|foreignObject|image|iframe|style|a)\b|\son\w+\s*=|javascript:|href\s*=/i.test(s)) return null;
  return s.slice(0, 12000);
}
