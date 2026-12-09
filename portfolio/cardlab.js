// Holo card lab: a trading card with a holographic foil that follows the cursor.
// Ask the AI for any card ("make a sloth card") and it fills in the content; the
// style never changes. Tune the foil with the sliders, then copy it for an agent.
// The card's CSS and tilt script below are also what "Copy for AI" hands over.

import { mountLab, esc, store } from './complab.js';

// ---- the card: one stylesheet, used on the page and in the copied code -------------
const CARD_CSS = `@property --mx { syntax: '<percentage>'; inherits: true; initial-value: 50%; }
@property --my { syntax: '<percentage>'; inherits: true; initial-value: 50%; }
@property --rx { syntax: '<angle>'; inherits: true; initial-value: 0deg; }
@property --ry { syntax: '<angle>'; inherits: true; initial-value: 0deg; }
@property --o { syntax: '<number>'; inherits: true; initial-value: 0; }
.hc { --w: 320px; --r: 14px; --frame: 4; --intensity: .85; --scale: 1; --edge: 1; --glare: .5; --hover: 1.05; --foil: #e2e6ec;
  width: var(--w); aspect-ratio: 63 / 88; perspective: 900px; font-size: calc(var(--w) / 22); font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; user-select: none; }
.hc-card { position: relative; height: 100%; box-sizing: border-box; border-radius: var(--r); overflow: hidden; padding: calc(var(--w) * var(--frame) / 100);
  background: linear-gradient(135deg, #f1f3f6, #b8c0c8 30%, #f7f8fa 52%, #a9b1ba 74%, #eef0f3);
  transform: rotateX(var(--rx)) rotateY(var(--ry)) scale(var(--s, 1)); transition: transform .45s cubic-bezier(.2, .8, .2, 1), box-shadow .45s; will-change: transform; }
.hc.active .hc-card { --s: var(--hover); transition: transform .08s linear, box-shadow .3s; }
.hc.shadow .hc-card { box-shadow: 0 calc(var(--w) * .05) calc(var(--w) * .1) rgba(20, 20, 30, .28), 0 2px 6px rgba(20, 20, 30, .18); }
.hc.shimmer:not(.active) .hc-card { animation: hc-idle 7s ease-in-out infinite alternate; }
@keyframes hc-idle { 0% { --mx: 18%; --my: 25%; --ry: -6deg; --rx: 3deg; --o: .45; } 100% { --mx: 82%; --my: 72%; --ry: 6deg; --rx: -3deg; --o: .45; } }
.hc-face { position: relative; height: 100%; box-sizing: border-box; border-radius: calc(var(--r) * .55); padding: .45em .55em .4em; display: flex; flex-direction: column; gap: .22em;
  background: linear-gradient(160deg, var(--t1), var(--t2)); color: #1c1a17; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .18); }
.hc-top { display: flex; align-items: baseline; gap: .35em; }
.hc-stage { font-size: .42em; font-weight: 800; padding: .15em .45em; border-radius: .6em; background: linear-gradient(#f4f4f4, #b8b8b8); color: #333; transform: translateY(-.25em); }
.hc-name { flex: 1; font-size: 1.05em; font-weight: 800; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hc-hp { font-size: 1.15em; font-weight: 900; white-space: nowrap; } .hc-hp small { font-size: .45em; font-weight: 800; margin-right: .1em; }
.hc-ty { width: 1.1em; height: 1.1em; border-radius: 50%; display: inline-grid; place-items: center; font-size: .9em; font-style: normal; font-weight: 900; color: #fff;
  background: radial-gradient(circle at 35% 30%, var(--ic-hi), var(--ic)); box-shadow: 0 0 0 .08em rgba(0, 0, 0, .25); line-height: 1; }
.hc-ty.sm { width: .95em; height: .95em; font-size: .62em; }
.hc-art { position: relative; aspect-ratio: 240 / 150; border-radius: .25em; overflow: hidden; box-shadow: 0 0 0 .14em #d9b84a, 0 0 0 .22em #8a6d1d, inset 0 0 .4em rgba(0, 0, 0, .25); background: #cde; }
.hc-art svg { display: block; width: 100%; height: 100%; }
.hc-card.photo { padding: 0; background: transparent; }
.hc.f-full .hc-card { padding: calc(var(--w) * var(--frame) / 100 * .7); background: linear-gradient(145deg, #e9ebee 0, #8d939b 5%, #1b1b1f 12%, #0c0c0e 55%, #1b1b1f 86%, #8d939b 94%, #e9ebee 100%); }
.hc-fa { position: relative; height: 100%; border-radius: calc(var(--r) * .5); overflow: hidden; background: #1d1d21; color: #141414; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .25); }
.hc-fa-art { position: absolute; inset: 0; } .hc-fa-art svg { display: block; width: 100%; height: 100%; }
.hc-fa-top { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; gap: .3em; padding: .45em .5em .3em; }
.hc-fa-top .hc-stage { transform: none; font-style: italic; }
.hc-fa-name { font-size: 1.15em; font-weight: 900; letter-spacing: -.01em; padding: .08em 1.6em .08em .35em; margin-left: -.2em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 58%;
  background: linear-gradient(90deg, var(--t1) 70%, transparent); clip-path: polygon(0 0, 100% 0, 92% 100%, 0 100%); }
.hc-fa-hp { margin-left: auto; font-size: 1.75em; font-weight: 900; line-height: 1; color: #fff; -webkit-text-stroke: .07em #141414; paint-order: stroke fill; white-space: nowrap; }
.hc-fa-hp small { font-size: .32em; margin-right: .15em; -webkit-text-stroke: .1em #141414; }
.hc-fa-low { position: absolute; left: 0; right: 0; bottom: 0; display: flex; flex-direction: column; gap: .32em; padding: 3.2em .55em .45em;
  background: linear-gradient(to bottom, transparent, color-mix(in srgb, var(--t1) 55%, transparent) 18%, color-mix(in srgb, var(--t1) 92%, transparent) 38%, var(--t1) 60%, var(--t2)); }
.hc-fa-move { display: grid; grid-template-columns: auto 1fr auto; align-items: center; column-gap: .35em; text-shadow: 0 0 .3em rgba(255, 255, 255, .7); }
.hc-fa-move b { font-size: 1.02em; font-weight: 800; text-align: center; }
.hc-fa-move .hc-dmg { font-size: 1.15em; }
.hc-fa-move p { grid-column: 1 / -1; margin: .1em 0 0; font-size: .5em; font-weight: 600; line-height: 1.3; }
.hc-fa-stats { display: flex; gap: .3em; font-size: .4em; font-weight: 700; margin-top: .2em; }
.hc-fa-stats span { flex: 1; display: flex; align-items: center; gap: .4em; padding: .3em .8em; border-radius: 1em; color: #fff; white-space: nowrap;
  background: linear-gradient(#2b2b30, #0d0d10); box-shadow: inset 0 0 0 .14em #c4c8ce; }
.hc-fa-foot { display: flex; align-items: center; gap: .6em; font-size: .36em; font-weight: 700; line-height: 1.3; }
.hc-fa-foot > span { white-space: nowrap; opacity: .8; }
.hc-fa-note { flex: 1; margin: 0; padding: .45em 1em; border-radius: 1.3em; background: linear-gradient(#1f1f23, #0b0b0d); color: #fff; font-style: italic; box-shadow: inset 0 0 0 .14em #c4c8ce; }
.hc-img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: inherit; pointer-events: none; }
.hc-strip { font-size: .42em; text-align: center; font-style: italic; font-weight: 600; padding: .25em .4em; border-radius: .4em; background: linear-gradient(90deg, #c9ccd1, #f3f4f6, #c9ccd1); color: #444; }
.hc-attack { display: flex; align-items: center; gap: .4em; margin-top: .45em; }
.hc-cost { display: flex; gap: .15em; } .hc-attack b { flex: 1; font-size: .9em; text-align: center; }
.hc-dmg { font-size: 1.05em; font-weight: 900; }
.hc-text { margin: 0; font-size: .5em; line-height: 1.35; padding: 0 .6em; }
.hc-stats { margin-top: auto; display: flex; justify-content: space-between; font-size: .45em; font-weight: 700; border-top: .1em solid rgba(0, 0, 0, .3); padding-top: .4em; }
.hc-stats span { display: flex; align-items: center; gap: .3em; }
.hc-flavor { margin: 0; font-size: .42em; font-style: italic; line-height: 1.3; padding: .35em .5em; border: .1em solid rgba(0, 0, 0, .25); border-radius: .3em; }
.hc-foot { display: flex; justify-content: space-between; font-size: .38em; font-weight: 700; opacity: .75; }
.hc-foil, .hc-glare, .hc-edge { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; }
.hc-foil { mix-blend-mode: color-dodge; opacity: calc(var(--intensity) * (.45 + .55 * var(--o)));
  background: linear-gradient(115deg, #ff6b9d, #ffd36b, #7dffb0, #69c3ff, #b98bff, #ff6b9d) var(--mx) var(--my) / 300% 300%, var(--foil);
  background-blend-mode: overlay; filter: brightness(1) contrast(1.6) saturate(1.5);
  -webkit-mask: var(--pattern); mask: var(--pattern); -webkit-mask-size: var(--ps); mask-size: var(--ps); }
.hc-glare { mix-blend-mode: overlay; opacity: calc(var(--glare) * (.35 + .65 * var(--o))); background: radial-gradient(farthest-corner circle at var(--mx) var(--my), rgba(255, 255, 255, .9), rgba(255, 255, 255, .2) 30%, rgba(0, 0, 0, .35) 90%); }
.hc-edge { opacity: var(--edge); mix-blend-mode: screen;
  background: radial-gradient(circle, #fff 0 .6px, transparent 1.2px) 0 0 / 7px 7px, radial-gradient(circle, #fff 0 .5px, transparent 1px) 3px 4px / 5px 5px;
  -webkit-mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
  padding: calc(var(--w) * var(--frame) / 100); filter: drop-shadow(0 0 1px #fff); }
.hc-edge { -webkit-mask-composite: xor; }
.hc.p-bursts { --pattern: repeating-conic-gradient(from 0deg at 50% 50%, #000 0 1.5deg, transparent 1.5deg 7deg); --ps: calc(90px * var(--scale)) calc(90px * var(--scale)); }
.hc.p-stars { --pattern: radial-gradient(circle, #000 0 1.6px, transparent 2.6px) 0 0, radial-gradient(circle, #000 0 1px, transparent 1.8px) 11px 15px; --ps: calc(26px * var(--scale)) calc(26px * var(--scale)); }
.hc.p-shards { --pattern: repeating-linear-gradient(115deg, #000 0 2px, transparent 2px 13px), repeating-linear-gradient(35deg, #000 0 1.5px, transparent 1.5px 17px); --ps: calc(120px * var(--scale)) calc(120px * var(--scale)); }
.hc.p-cosmos { --pattern: repeating-radial-gradient(circle at 30% 40%, #000 0 2px, transparent 2px 9px), radial-gradient(circle, #000 0 1px, transparent 2px); --ps: calc(150px * var(--scale)) calc(150px * var(--scale)), calc(19px * var(--scale)) calc(19px * var(--scale)); }
.hc.p-rainbow { --pattern: linear-gradient(#000 0 0); --ps: 100% 100%; }
.hc.p-swirl { --pattern: repeating-conic-gradient(from 0deg at 50% 50%, #000 0 6deg, transparent 6deg 18deg), repeating-radial-gradient(circle, transparent 0 6px, #000 6px 8px); --ps: calc(160px * var(--scale)) calc(160px * var(--scale)); }
.hc.p-glitter { --pattern: radial-gradient(circle, #000 0 .8px, transparent 1.3px) 0 0, radial-gradient(circle, #000 0 .6px, transparent 1px) 4px 6px, radial-gradient(circle, #000 0 .7px, transparent 1.2px) 9px 2px; --ps: calc(13px * var(--scale)) calc(13px * var(--scale)); }`;

// the tilt: the foil and glare follow the pointer, the card leans toward it
function holoTilt(el, tilt) {
  const set = (k, v) => el.style.setProperty(k, v);
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.classList.add('active');
    set('--mx', `${x * 100}%`); set('--my', `${y * 100}%`); set('--o', 1);
    set('--rx', `${(0.5 - y) * 2 * tilt()}deg`); set('--ry', `${(x - 0.5) * 2 * tilt()}deg`);
  });
  el.addEventListener('pointerleave', () => {
    el.classList.remove('active');
    for (const k of ['--mx', '--my', '--rx', '--ry', '--o']) el.style.removeProperty(k);
  });
}

// ---- what a card can be --------------------------------------------------------------
const TYPES = {
  electric: ['#f9df6a', '#e9b92c', 'ϟ', '#ffe066', '#d9a400'], fire: ['#f7a77c', '#e0603a', '♨', '#ff9a6b', '#d2451f'],
  water: ['#9fd0f2', '#4a8fd0', '≈', '#7cc4ff', '#2a6fc0'], grass: ['#b5df8d', '#5fa74a', '❦', '#8fd46a', '#3f8a2e'],
  psychic: ['#dcb3ec', '#9a63c4', '◉', '#d08cf0', '#7a3fb0'], dark: ['#9b9bad', '#4b4b5c', '☾', '#8a8aa0', '#33334a'],
  fairy: ['#f8c5dc', '#e086ae', '✦', '#ffa6cc', '#cf5e92'], steel: ['#d6dce2', '#97a2ad', '⬢', '#c4ccd4', '#6f7b87'],
  normal: ['#efe6d4', '#c6b694', '★', '#e6d8b8', '#9c8a62'], earth: ['#ddbd8c', '#a77b47', '▲', '#d6a86a', '#85592a'],
};
const PRESETS = ['Bursts', 'Stars', 'Shards', 'Cosmos', 'Rainbow', 'Swirl', 'Glitter'];
const LOOKS = ['Full Art', 'Classic'];
const DEFAULTS = { look: 'Full Art', preset: 'Bursts', foil: '#e2e6ec', intensity: 0.85, scale: 1, edge: 1, frame: 4, glare: 0.5, tilt: 20, hover: 1.05, radius: 14, width: 320, shimmer: true, shadow: true };
const SLIDERS = [
  ['intensity', 'Intensity', 0, 1, 0.05, (v) => v.toFixed(2)], ['scale', 'Scale', 0.5, 2, 0.05, (v) => +v.toFixed(2)], ['edge', 'Edge Sparkle', 0, 1, 0.05, (v) => +v.toFixed(2)],
  ['frame', 'Frame', 0, 10, 0.5, (v) => `${v}%`], ['glare', 'Glare', 0, 1, 0.05, (v) => +v.toFixed(2)], ['tilt', 'Tilt', 0, 35, 1, (v) => `${v}°`],
  ['hover', 'Hover Scale', 1, 1.2, 0.01, (v) => v.toFixed(2)], ['radius', 'Radius', 0, 28, 1, (v) => `${v}px`], ['width', 'Width', 220, 420, 2, (v) => `${v}px`],
];

// a simple, bold critter for the built-in cards and for cards made without the AI
function critter({ body, belly, ear = 'point', sky = ['#bfe3ff', '#eaf6ff'], ground = '#7cc36a', extra = '' }) {
  const ears = ear === 'point' ? `<path d="M96 52 84 18 112 42Z M144 52 156 18 128 42Z" fill="${body}" stroke="#2b2118" stroke-width="3" stroke-linejoin="round"/>`
    : ear === 'round' ? `<circle cx="98" cy="46" r="12" fill="${body}" stroke="#2b2118" stroke-width="3"/><circle cx="142" cy="46" r="12" fill="${body}" stroke="#2b2118" stroke-width="3"/>` : '';
  return `<svg viewBox="0 0 240 150" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
<rect width="240" height="150" fill="url(#sky)"/><circle cx="200" cy="30" r="16" fill="#fff3b0" opacity=".9"/><path d="M0 118 Q60 96 120 112 T240 104 V150 H0Z" fill="${ground}"/>${extra}
<ellipse cx="120" cy="112" rx="40" ry="28" fill="${body}" stroke="#2b2118" stroke-width="3"/><ellipse cx="120" cy="118" rx="22" ry="15" fill="${belly}"/>${ears}
<circle cx="120" cy="70" r="30" fill="${body}" stroke="#2b2118" stroke-width="3"/><circle cx="109" cy="66" r="4.5" fill="#2b2118"/><circle cx="131" cy="66" r="4.5" fill="#2b2118"/>
<circle cx="110.5" cy="64.5" r="1.4" fill="#fff"/><circle cx="132.5" cy="64.5" r="1.4" fill="#fff"/><circle cx="100" cy="78" r="5" fill="#ff8a8a" opacity=".75"/><circle cx="140" cy="78" r="5" fill="#ff8a8a" opacity=".75"/>
<path d="M113 80 Q120 86 127 80" fill="none" stroke="#2b2118" stroke-width="2.5" stroke-linecap="round"/></svg>`;
}
const BRANCH = '<path d="M0 34 Q120 22 240 40" stroke="#6b4a2b" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M60 30 q8 -14 20 -10 M170 32 q6 -12 18 -6" stroke="#4f8a3a" stroke-width="5" fill="none" stroke-linecap="round"/>';
const BUILT_IN = [
  // the image you supplied, used as is: the foil, glare and tilt run over it
  { name: 'Pikachu V', image: 'portfolio/cards/pikachu-v.webp', type: 'electric', attack: { name: '', cost: 1, damage: 0, text: '' } },
  { name: 'Voltpup', hp: 70, type: 'electric', stage: 'BASIC', species: 'Spark Pup Card', ability: { name: 'Charge Up', text: 'Attach up to 2 energy from your hand to this card.' }, attack: { name: 'Static Nuzzle', cost: 2, damage: 40, text: 'Flip a coin. If heads, the target is paralysed.' }, weakness: 'earth', resistance: 'steel', retreat: 1, flavor: 'It stores lightning in its cheeks and shares it with friends by nuzzling.',
    art: critter({ body: '#ffd84a', belly: '#fff2b8', ear: 'point', sky: ['#9fd5ff', '#e6f5ff'] }) },
  { name: 'Mossloth', hp: 90, type: 'grass', stage: 'BASIC', species: 'Sleepy Card', ability: { name: 'Deep Nap', text: 'This card takes 20 less damage while it is asleep.' }, attack: { name: 'Slow Doze', cost: 1, damage: 20, text: 'Heal 30 damage from this card.' }, weakness: 'fire', resistance: 'water', retreat: 3, flavor: 'Moss grows on its fur because it barely moves. Birds sometimes nest in it.',
    art: critter({ body: '#a88a6a', belly: '#e9d8c0', ear: 'none', sky: ['#cfe9c0', '#f1f8e8'], ground: '#5f9a48', extra: BRANCH }) },
  { name: 'Embercat', hp: 60, type: 'fire', stage: 'BASIC', species: 'Kindle Card', ability: { name: 'Warm Up', text: 'The next attack this turn does 20 more damage.' }, attack: { name: 'Ember Pounce', cost: 2, damage: 50, text: 'Discard 1 energy attached to this card.' }, weakness: 'water', resistance: 'grass', retreat: 1, flavor: 'Its tail flickers brighter when it is happy, and it is almost always happy.',
    art: critter({ body: '#ff9a5a', belly: '#ffe0c2', ear: 'point', sky: ['#ffc9a0', '#fff0e2'], ground: '#c97b4a' }) },
];

// without the AI, the page still makes a card: the subject comes from the prompt
const KEYWORDS = { electric: /bolt|spark|thunder|electr|light(n)?ing|zap|bee/, fire: /fire|flame|dragon|lava|ember|sun|phoenix|chili/, water: /fish|whale|shark|octo|frog|water|sea|ocean|turtle|duck|penguin|otter|crab/,
  grass: /sloth|leaf|tree|plant|moss|flower|cactus|frog|caterpillar|snail|bunny|rabbit/, psychic: /ghost|wizard|owl|moon|dream|cat|witch|alien/, dark: /bat|crow|raven|wolf|shadow|night|ninja/,
  fairy: /unicorn|fairy|pink|heart|cupcake|axolotl|pig/, steel: /robot|metal|knight|steel|iron|car|mech/, earth: /mole|dog|bear|rock|stone|desert|camel|armadillo|hedgehog|badger/ };
const hashOf = (s) => [...s].reduce((h, c) => (Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0), 2166136261);
function localCard(prompt) {
  const subject = prompt.toLowerCase().replace(/\b(make|create|build|me|a|an|the|card|cards|of|please|for|with|cute|holo|pokemon|style)\b/g, ' ').replace(/[^a-z\s-]/g, '').trim().split(/\s+/).slice(0, 2).join(' ') || 'mystery';
  const h = hashOf(subject), pick = (a, k) => a[(h >>> k) % a.length];
  const type = Object.keys(KEYWORDS).find((t) => KEYWORDS[t].test(subject)) || pick(Object.keys(TYPES), 3);
  const [c1, c2] = TYPES[type];
  const name = subject.replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 14);
  return {
    name, hp: 40 + ((h >>> 5) % 8) * 10, type, stage: 'BASIC', species: `${pick(['Curious', 'Sleepy', 'Brave', 'Tiny', 'Wild', 'Gentle'], 7)} Card`,
    attack: { name: pick(['Quick Tackle', 'Big Hug', 'Wild Swipe', 'Happy Dance', 'Tail Whip', 'Surprise Hop'], 9), cost: 1 + ((h >>> 11) % 3), damage: 20 + ((h >>> 13) % 5) * 10, text: 'Flip a coin. If heads, this attack does 20 more damage.' },
    weakness: pick(Object.keys(TYPES), 15), resistance: pick(Object.keys(TYPES), 17), retreat: (h >>> 19) % 3,
    ability: { name: pick(['Gather', 'Focus', 'Rally', 'Recharge'], 23), text: 'Search your deck for an energy card and attach it to this card.' },
    flavor: `A ${subject} that wandered into the card lab and decided to stay.`,
    art: critter({ body: c2, belly: c1, ear: pick(['point', 'round', 'none'], 21), sky: [c1, '#ffffff'] }),
    offline: true,
  };
}

// ---- rendering ------------------------------------------------------------------------
// the art fills its window whatever its own shape (the classic window is wide, full art is tall)
const fillArt = (svg = '') => svg.replace(/\spreserveAspectRatio="[^"]*"/, '').replace(/<svg\b/, '<svg preserveAspectRatio="xMidYMid slice"');
const costIcons = (c) => Array.from({ length: Math.max(1, Math.min(3, c.attack.cost)) }, () => typeIcon(c.type, 'sm')).join('');
const LAYERS = '<div class="hc-foil"></div><div class="hc-glare"></div><div class="hc-edge"></div>';
function fullArtHTML(c, idx) {
  const T = TYPES[c.type] || TYPES.normal;
  return `<div class="hc-card" style="--t1:${T[0]};--t2:${T[1]}"><div class="hc-fa">
  <div class="hc-fa-art">${fillArt(c.art)}</div>
  <div class="hc-fa-top"><span class="hc-stage">${esc(c.stage)}</span><b class="hc-fa-name">${esc(c.name)}</b><span class="hc-fa-hp"><small>HP</small>${+c.hp || 0}</span>${typeIcon(c.type)}</div>
  <div class="hc-fa-low">
    ${c.ability?.name ? `<div class="hc-fa-move"><span class="hc-cost">${typeIcon(c.type, 'sm')}</span><b>${esc(c.ability.name)}</b><span></span><p>${esc(c.ability.text)}</p></div>` : ''}
    <div class="hc-fa-move"><span class="hc-cost">${costIcons(c)}</span><b>${esc(c.attack.name)}</b><span class="hc-dmg">${+c.attack.damage || 0}</span><p>${esc(c.attack.text)}</p></div>
    <div class="hc-fa-stats"><span>weakness ${typeIcon(c.weakness, 'sm')} ×2</span><span>resistance ${typeIcon(c.resistance, 'sm')} −30</span><span>retreat ${'★'.repeat(Math.max(0, Math.min(3, c.retreat))) || '—'}</span></div>
    <div class="hc-fa-foot"><span>Illus. Card Lab<br>${String(idx).padStart(3, '0')}/128 ★</span><p class="hc-fa-note">${esc(c.flavor)}</p></div>
  </div>
</div>${LAYERS}</div>`;
}
const typeIcon = (t, sm = '') => { const T = TYPES[t] || TYPES.normal; return `<i class="hc-ty ${sm}" style="--ic:${T[4]};--ic-hi:${T[3]}">${T[2]}</i>`; };
function faceHTML(c, idx = 1, look = 'Full Art') {
  // your own card (a photo or scan): the picture is the face, with the live foil and glare over it
  if (c.image) return `<div class="hc-card photo"><img class="hc-img" src="${esc(c.image)}" alt="${esc(c.name)}" draggable="false" /><div class="hc-foil"></div><div class="hc-glare"></div><div class="hc-edge"></div></div>`;
  if (look === 'Full Art') return fullArtHTML(c, idx);
  const T = TYPES[c.type] || TYPES.normal;
  const no = String((hashOf(c.name) % 900) + 10).padStart(3, '0');
  return `<div class="hc-card" style="--t1:${T[0]};--t2:${T[1]}"><div class="hc-face">
  <div class="hc-top"><span class="hc-stage">${esc(c.stage)}</span><b class="hc-name">${esc(c.name)}</b><span class="hc-hp"><small>HP</small>${+c.hp || 0}</span>${typeIcon(c.type)}</div>
  <div class="hc-art">${fillArt(c.art)}</div>
  <div class="hc-strip">NO. ${no} · ${esc(c.species)} · HT: ${1 + (hashOf(c.name) % 4)}'0${hashOf(c.name) % 10}"</div>
  <div class="hc-attack"><span class="hc-cost">${Array.from({ length: Math.max(1, Math.min(3, c.attack.cost)) }, () => typeIcon(c.type, 'sm')).join('')}</span><b>${esc(c.attack.name)}</b><span class="hc-dmg">${+c.attack.damage || 0}</span></div>
  <p class="hc-text">${esc(c.attack.text)}</p>
  <div class="hc-stats"><span>weakness ${typeIcon(c.weakness, 'sm')} ×2</span><span>resistance ${typeIcon(c.resistance, 'sm')} −30</span><span>retreat ${'★'.repeat(Math.max(0, Math.min(3, c.retreat))) || '—'}</span></div>
  <p class="hc-flavor">${esc(c.flavor)}</p>
  <div class="hc-foot"><span>${String(idx).padStart(3, '0')}/128 ★</span><span>Illus. Card Lab</span></div>
</div><div class="hc-foil"></div><div class="hc-glare"></div><div class="hc-edge"></div></div>`;
}
const cardVars = (s) => `--w:${s.width}px;--r:${s.radius}px;--frame:${s.frame};--intensity:${s.intensity};--scale:${s.scale};--edge:${s.edge};--glare:${s.glare};--hover:${s.hover};--foil:${s.foil}`;
const cardClasses = (s) => `hc${s.look === 'Full Art' ? ' f-full' : ''} p-${s.preset.toLowerCase()}${s.shimmer ? ' shimmer' : ''}${s.shadow ? ' shadow' : ''}`;

// the whole card as one standalone file: what an agent gets. A photo gets a full url, since
// the file also runs in a sandboxed frame (and on other sites) where a relative path breaks.
function standalone(c, s) {
  if (c.image && !c.image.startsWith('data:')) c = { ...c, image: new URL(c.image, typeof location === 'undefined' ? undefined : location.href).href };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(c.name)} · Holo Card</title>
<style>
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f4f4f6; }
${CARD_CSS}
</style>
</head>
<body>
<div class="${cardClasses(s)}" style="${cardVars(s)}">
${faceHTML(c, 1, s.look)}
</div>
<script>
${holoTilt.toString()}
holoTilt(document.querySelector('.hc'), () => ${s.tilt});
</script>
</body>
</html>
`;
}
function agentPrompt(c, s) {
  return `Build a holographic trading card component in exactly this style. Keep the layout, frame and foil behaviour identical; only the card content should change if I ask for a different card.

How it behaves:
- A ${s.width}px card (63:88) with a silver frame (${s.frame}% of the width), ${s.radius}px corners and a "${s.preset}" holographic foil (foil colour ${s.foil}, intensity ${s.intensity}, pattern scale ${s.scale}).
- The foil and a glare (strength ${s.glare}) follow the pointer; the card tilts up to ${s.tilt}° toward it and grows to ${s.hover}× while hovered.
- Edge sparkle on the frame: ${s.edge}. Idle shimmer when not hovered: ${s.shimmer ? 'on' : 'off'}. Drop shadow: ${s.shadow ? 'on' : 'off'}.
- Card content: ${c.image ? `a photo of a real card ("${c.name}") as the whole face, with the foil and glare layered over it` : `"${c.name}", ${c.type} type, ${c.hp} HP, attack "${c.attack.name}" (${c.attack.damage})`}.

Reference implementation (one self-contained file; split it into a component for my framework):

\`\`\`html
${standalone(c, s)}\`\`\`
`;
}


// ---- the lab ----------------------------------------------------------------------------
const PROPS = [
  ['card', 'object', '—', 'What is printed on the card: name, hp, type, stage, species, attack, weakness, resistance, retreat, flavor and an SVG for the art window. The AI fills this in from a prompt.'],
  ['look', "'full art' | 'classic'", "'full art'", 'Card layout. Full art lets the illustration fill the whole card behind the text; classic puts it in a framed window.'],
  ['ability', 'object', '—', 'Optional second move with no damage (name and text), shown above the attack.'],
  ['preset', PRESETS.map((p) => `'${p.toLowerCase()}'`).join(' | '), "'bursts'", 'The holo pattern in the foil. Bursts are rings of foil dashes, shards are cracked ice, rainbow is one smooth sheet, glitter is fine sparkle.'],
  ['foilColor', 'string', "'#e2e6ec'", 'Colour of the metal under the print, silver by default.'],
  ['intensity', 'number', '0.85', 'How strongly the foil shows through the print, from 0 for a plain card to 1.'],
  ['scale', 'number', '1', 'Size of the holo pattern. Higher values make bigger, fewer elements.'],
  ['edgeSparkle', 'number', '1', 'Brightness of the glitter on the silver border as it catches the light.'],
  ['frame', 'number', '4', 'Width of the silver border as a percentage of the card width.'],
  ['glare', 'number', '0.5', 'Strength of the glossy highlight under the light.'],
  ['tilt', 'number', '20', 'Largest tilt in degrees as the pointer moves.'],
  ['hoverScale', 'number', '1.05', 'How much the card lifts while hovered.'],
  ['radius', 'number', '14', 'Corner radius in px.'],
  ['width', 'number', '320', 'Card width in px; the height follows the 63 : 88 card ratio.'],
  ['shimmer', 'boolean', 'true', 'Drifts the light and tilt slowly when nobody is hovering, so the foil keeps shimmering.'],
  ['shadow', 'boolean', 'true', 'Soft shadow under the card.'],
];

// the component as an agent gets it, the same as "Copy for AI" (the MCP server serves this);
// origin turns the built-in card's photo into a full url
export function cardSource(settings = {}, origin) {
  const s = { ...DEFAULTS };
  for (const [k, v] of Object.entries(settings)) if (k in DEFAULTS && v != null && typeof v === typeof DEFAULTS[k]) s[k] = v;
  const c = BUILT_IN[0].image ? { ...BUILT_IN[0], image: new URL(BUILT_IN[0].image, origin).href } : BUILT_IN[0];
  return { settings: s, html: standalone(c, s), prompt: agentPrompt(c, s), props: PROPS, files: { js: `export ${holoTilt.toString()}\n`, css: CARD_CSS } };
}

// a small live card for the home page; returns the first few slider values for the hover peek
export function cardPreview(stage, width = 148) {
  if (!document.getElementById('hc-style')) {
    const st = document.createElement('style');
    st.id = 'hc-style'; st.textContent = CARD_CSS;
    document.head.append(st);
  }
  const saved = { ...DEFAULTS, ...(store.get('cardlab-settings') || {}) };
  const list = [...BUILT_IN, ...(store.get('cardlab-cards') || [])];
  const c = list[Math.min(store.get('cardlab-current') ?? 0, list.length - 1)];
  const s = { ...saved, width, shadow: true };
  stage.innerHTML = `<div class="${cardClasses(s)}" style="${cardVars(s)}">${faceHTML(c, 1, s.look)}</div>`;
  holoTilt(stage.firstElementChild, () => s.tilt);
  return SLIDERS.slice(0, 3).map(([k, label, min, max, , fmt]) => [label, (saved[k] - min) / (max - min), fmt(+saved[k])]);
}

// a small still picture of the card as it was, for the conversation
export function cardThumb(box, snap) {
  if (!document.getElementById('hc-style')) {
    const st = document.createElement('style');
    st.id = 'hc-style'; st.textContent = CARD_CSS;
    document.head.append(st);
  }
  const b = snap.base || {};
  const s = { ...DEFAULTS, ...(b.settings || {}), width: 62, shimmer: false, shadow: true };
  let c = b.card;
  if (c?.keep) c = [...BUILT_IN, ...(store.get('cardlab-cards') || [])].find((x) => x.name === c.name) || BUILT_IN[0];
  c ||= BUILT_IN[0];
  box.innerHTML = `<div class="${cardClasses(s)}" style="${cardVars(s)}">${faceHTML(c, 1, s.look)}</div>`;
}

export function initCardLab(section, { detail = false, compact = null } = {}) {
  if (!document.getElementById('hc-style')) {
    const st = document.createElement('style');
    st.id = 'hc-style'; st.textContent = CARD_CSS;
    document.head.append(st);
  }
  const cards = [...BUILT_IN, ...(store.get('cardlab-cards') || [])];
  let s = { ...DEFAULTS, ...(store.get('cardlab-settings') || {}) }, current = Math.min(store.get('cardlab-current') ?? 0, cards.length - 1);
  const slug = () => cards[current].name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  let sizeObserver;

  const lab = mountLab(section, {
    id: 'holo-card', detail, compact: !!compact, ask: compact?.ask,
    restart: () => renderCard(),
    thumb: cardThumb,
    cleanup: () => sizeObserver?.disconnect(),
    placeholder: 'Describe a card… try “make a sloth card”',
    working: 'Drawing your card…',
    stageHTML: '<div class="cl-card"></div>',
    panelHTML: `
      <label class="cl-row cl-select"><span>Card</span><select data-k="card"></select></label>
      <label class="cl-row cl-select"><span>Style</span><select data-k="look">${LOOKS.map((l) => `<option>${l}</option>`).join('')}</select></label>
      <label class="cl-row cl-file"><span>Card Image</span><input type="file" accept="image/*" data-file /><code>Upload</code></label>
      <label class="cl-row cl-select"><span>Preset</span><select data-k="preset">${PRESETS.map((p) => `<option>${p}</option>`).join('')}</select></label>
      <label class="cl-row cl-color"><span>Foil Color</span><input type="color" data-k="foil" /><code></code></label>
      ${SLIDERS.map(([k, label, min, max, step]) => `<label class="cl-row cl-slider"><span>${label}</span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" /><i class="cl-fill"></i><output></output></label>`).join('')}
      <label class="cl-row cl-toggle"><span>Idle Shimmer</span><input type="checkbox" data-k="shimmer" /><i></i></label>
      <label class="cl-row cl-toggle"><span>Shadow</span><input type="checkbox" data-k="shadow" /><i></i></label>`,
    props: PROPS,
    filename: () => `${slug()}-holo-card.html`,
    standalone: () => standalone(cards[current], s),
    agentPrompt: () => agentPrompt(cards[current], s),
    files: () => ({
      usage: `<link rel="stylesheet" href="holo-card.css" />

<div class="${cardClasses(s)}" style="${cardVars(s)}">
${faceHTML(cards[current], current + 1, s.look).replace(/<svg[\s\S]*?<\/svg>/, '<!-- your art: an <svg> or <img> -->')}
</div>

<script type="module">
  import { holoTilt } from './holo-card.js';
  holoTilt(document.querySelector('.hc'), () => ${s.tilt}); // max tilt in degrees
</script>
`,
      js: `// holo-card.js: the foil and glare follow the pointer, the card leans toward it\nexport ${holoTilt.toString()}\n`,
      css: CARD_CSS + '\n',
    }),
    // what Claude is told and what it can change
    settings: () => ({ ...s }),
    snapshot: () => { const c = cards[current]; return { settings: { ...s }, card: c.image?.startsWith('data:') ? { name: c.name, keep: true } : c }; },
    restore(b) {
      s = { ...DEFAULTS, ...b.settings };
      const c = b.card;
      let i = cards.findIndex((x) => x.name === c.name && (c.keep || JSON.stringify(x) === JSON.stringify(c)));
      if (i < 0) { cards.push(c); i = cards.length - 1; store.set('cardlab-cards', cards.slice(BUILT_IN.length).slice(-12)); }
      current = i; store.set('cardlab-current', current);
      syncControls(); renderCard(); applySettings();
    },
    cardInfo: () => { const { art, image, ...rest } = cards[current]; return image ? { name: rest.name, photo: true } : rest; },
    applySettings(p) {
      for (const [k, v] of Object.entries(p)) if (k in DEFAULTS && v != null && typeof v === typeof DEFAULTS[k]) s[k] = v;
      for (const [k, , min, max] of SLIDERS) s[k] = Math.min(max, Math.max(min, +s[k]));
      if (!PRESETS.includes(s.preset)) s.preset = DEFAULTS.preset;
      if (!LOOKS.includes(s.look)) s.look = DEFAULTS.look;
      syncControls(); applySettings(); renderCard();
    },
    applyCard(data) { addCard({ ...data, art: data.art || localCard(data.name || 'mystery').art }); },
    offline(prompt) {
      const card = localCard(prompt);
      addCard(card);
      return `Made “${card.name}” here in the page. Connect the AI (ANTHROPIC_API_KEY on the server) to change anything about the card.`;
    },
  });
  const { $ } = lab;
  const holder = $('.cl-card');
  function addCard(card) {
    cards.push(card); current = cards.length - 1;
    store.set('cardlab-cards', cards.slice(BUILT_IN.length).slice(-12)); store.set('cardlab-current', current);
    syncControls(); renderCard();
  }

  const stage = holder.closest('.cl-stage');
  function fit() {
    if (!stage.clientWidth || !stage.clientHeight) return;
    holder.style.zoom = Math.min(1, Math.max(1, stage.clientWidth - 32) / s.width,
      Math.max(1, stage.clientHeight - 36) / (s.width * 88 / 63));
  }
  sizeObserver = new ResizeObserver(fit);
  sizeObserver.observe(stage);
  function renderCard() {
    fit();
    holder.innerHTML = `<div class="${cardClasses(s)}" style="${cardVars(s)}">${faceHTML(cards[current], current + 1, s.look)}</div>`;
    holoTilt(holder.firstElementChild, () => s.tilt);
    lab.renderCode();
  }
  // only the settings change: restyle the card in place, so the tilt keeps going
  function applySettings() {
    const el = holder.firstElementChild;
    if (el) { el.className = cardClasses(s) + (el.classList.contains('active') ? ' active' : ''); el.setAttribute('style', cardVars(s) + ';' + [...el.style].filter((k) => /^--(mx|my|rx|ry|o)$/.test(k)).map((k) => `${k}:${el.style.getPropertyValue(k)}`).join(';')); }
    fit(); lab.renderCode();
    store.set('cardlab-settings', s);
  }
  function syncControls() {
    $('[data-k="card"]').innerHTML = cards.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join('');
    $('[data-k="card"]').value = current;
    $('[data-k="preset"]').value = s.preset;
    $('[data-k="look"]').value = s.look;
    $('[data-k="foil"]').value = s.foil; $('.cl-color code').textContent = s.foil; $('.cl-color code').style.setProperty('--sw', s.foil);
    for (const [k, , min, max, , fmt] of SLIDERS) {
      const inp = $(`[data-k="${k}"]`), row = inp.parentElement;
      inp.value = s[k]; row.querySelector('output').textContent = fmt(+s[k]);
      row.querySelector('.cl-fill').style.width = `${((s[k] - min) / (max - min)) * 100}%`;
    }
    $('[data-k="shimmer"]').checked = s.shimmer; $('[data-k="shadow"]').checked = s.shadow;
  }

  $('.cl-grid').addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    if (k === 'card') { current = +e.target.value; store.set('cardlab-current', current); renderCard(); return; }
    s[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value;
    syncControls(); applySettings();
  });
  // upload a real card: shrunk to card size so it fits in the browser's storage
  $('[data-file]').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const img = new Image();
    img.src = URL.createObjectURL(file);
    try { await img.decode(); } catch { lab.status('That file could not be read as an image.'); return; }
    const w = 630, h = Math.round(w * 88 / 63), cv = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const k = Math.max(w / img.naturalWidth, h / img.naturalHeight); // cover the card, centred
    cv.getContext('2d').drawImage(img, (w - img.naturalWidth * k) / 2, (h - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
    URL.revokeObjectURL(img.src);
    const name = file.name.replace(/.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 24) || 'My card';
    cards.push({ name, image: cv.toDataURL('image/jpeg', 0.85), type: 'normal', attack: { name: '', cost: 1, damage: 0, text: '' } });
    current = cards.length - 1;
    store.set('cardlab-cards', cards.slice(BUILT_IN.length).slice(-6)); store.set('cardlab-current', current);
    syncControls(); renderCard();
    lab.status(`Added “${name}”. Tune the foil with the sliders.`);
  });

  syncControls(); renderCard();
}
