// The bot draws in first, followed by a blueprint of the page.
const NS = 'http://www.w3.org/2000/svg';
const calm = matchMedia('(prefers-reduced-motion: reduce)');


// what the blueprint outlines; text gets a box per line, tight to the words
const BOXES = [
  ['#rail'], ['#rail .rail-btn'],
  ['#fullpage .headline', 'text'], ['#fullpage .cta-row > *'], ['#fullpage .email-line span', 'text'],
  ['#fullpage .sec-head h2', 'text'], ['#fullpage .sec-head > :last-child:not(h2)'],
  ['#fullpage .row.link'], ['#fullpage .row.link .thumb'], ['#fullpage .row-main b', 'text'], ['#fullpage .row-main small', 'text'],
  ['#fullpage .card'], ['#fullpage .card-top b', 'text'], ['#fullpage .card p', 'text'],
  ['#fullpage .work-tile'],
  // a project page
  ['#fullpage .pp-hero'], ['#fullpage .pp-actions > *'], ['#fullpage .pp-facts > div'], ['#fullpage .pp-about p', 'text'],
];

function lineRects(el) {
  const range = document.createRange();
  range.selectNodeContents(el);
  const lines = [];
  for (const r of range.getClientRects()) {
    if (r.width < 2) continue;
    const line = lines.find((l) => Math.abs(l.top - r.top) < 6);
    if (line) { line.left = Math.min(line.left, r.left); line.right = Math.max(line.right, r.right); line.bottom = Math.max(line.bottom, r.bottom); }
    else lines.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
  }
  return lines.map((l) => ({ x: l.left, y: l.top, w: l.right - l.left, h: l.bottom - l.top, r: 2, text: true }));
}

function measure() {
  const boxes = [];
  for (const [sel, kind] of BOXES) {
    for (const el of document.querySelectorAll(sel)) {
      if (kind === 'text') { boxes.push(...lineRects(el)); continue; }
      const r = el.getBoundingClientRect();
      const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      boxes.push({ x: r.left, y: r.top, w: r.width, h: r.height, r: Math.min(radius, r.width / 2, r.height / 2) });
    }
  }
  return boxes.filter((b) => b.w > 2 && b.h > 2 && b.y < innerHeight && b.y + b.h > 0);
}

const svgEl = (tag, attrs) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};

function blueprint() {
  const svg = svgEl('svg', { class: 'intro-bp', width: innerWidth, height: innerHeight, 'aria-hidden': 'true' });
  const rail = document.querySelector('#rail').getBoundingClientRect();
  // whichever page is showing: home, or a project page opened from a shared link
  const colEl = document.querySelector('#fullpage .page-col:not([hidden])');
  const col = colEl.getBoundingClientRect();
  const head = (colEl.querySelector('.headline') || colEl).getBoundingClientRect();
  const pad = parseFloat(getComputedStyle(colEl).paddingLeft) || 0;
  // long guides along the main edges, running the full screen
  const guides = [
    [rail.right, 0, rail.right, innerHeight], [col.left + pad, 0, col.left + pad, innerHeight], [col.right - pad, 0, col.right - pad, innerHeight],
    [0, head.top, innerWidth, head.top], [0, rail.top, innerWidth, rail.top],
  ];
  guides.forEach(([x1, y1, x2, y2], i) => svg.append(svgEl('line', { class: 'bp-guide', x1, y1, x2, y2, pathLength: 1, style: `--d:${i * 60}ms` })));

  const boxes = measure().sort((a, b) => a.y - b.y || a.x - b.x);
  const groups = boxes.map((b, i) => {
    const g = svgEl('g', { style: `--d:${180 + Math.min(i * 26, 900)}ms` });
    if (b.text) g.append(svgEl('rect', { class: 'bp-fill', x: b.x, y: b.y, width: b.w, height: b.h, rx: b.r }));
    g.append(svgEl('rect', { class: 'bp-box', x: b.x + 0.5, y: b.y + 0.5, width: b.w - 1, height: b.h - 1, rx: b.r, pathLength: 1 }));
    // handles at the corners and the middle of each edge (not on round things)
    const pts = b.r >= Math.min(b.w, b.h) / 2 - 1
      ? [[b.x + b.w / 2, b.y], [b.x + b.w, b.y + b.h / 2], [b.x + b.w / 2, b.y + b.h], [b.x, b.y + b.h / 2]]
      : [[b.x, b.y], [b.x + b.w / 2, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h / 2], [b.x + b.w, b.y + b.h], [b.x + b.w / 2, b.y + b.h], [b.x, b.y + b.h], [b.x, b.y + b.h / 2]];
    for (const [cx, cy] of pts) g.append(svgEl('circle', { class: 'bp-dot', cx, cy, r: 1.6 }));
    svg.append(g);
    return g;
  });

  // each box's width, like an inspector's measurement. Smallest boxes first; a
  // container whose centre is taken moves its label to its top edge, or skips it.
  const taken = boxes.filter((b) => b.text).map((b) => ({ ...b, owner: b }));
  const hits = (r, owner) => taken.some((t) => t.owner !== owner && r.x < t.x + t.w && t.x < r.x + r.w && r.y < t.y + t.h && t.y < r.y + r.h);
  boxes.map((b, i) => [b, groups[i]]).filter(([b]) => b.w > 56 && b.h > 14).sort(([a], [b]) => a.w * a.h - b.w * b.h).forEach(([b, g]) => {
    const label = String(Math.round(b.w)), lw = label.length * 6 + 4;
    const spot = [b.y + b.h / 2, b.y + 9].map((cy) => ({ x: b.x + b.w / 2 - lw / 2, y: cy - 6, w: lw, h: 12 })).find((r) => !hits(r, b));
    if (!spot) return;
    taken.push({ ...spot, owner: b });
    const t = svgEl('text', { class: 'bp-label', x: b.x + b.w / 2, y: spot.y + 9, 'text-anchor': 'middle' });
    t.textContent = label;
    g.append(t);
  });
  return svg;
}

export function playIntro(sidebarBot) {
  if (calm.matches) return;

  const el = document.createElement('div');
  el.id = 'intro';
  const artwork = sidebarBot.cloneNode(true);
  artwork.classList.add('intro-art', 'intro-pixel-bot');
  el.append(artwork);
  document.body.append(el);

  const reveal = () => {
    document.body.classList.add('revealing');
    document.querySelectorAll('#fullpage .sec').forEach((s, i) => s.style.setProperty('--i', i));
    el.classList.add('out');
    setTimeout(() => { el.remove(); document.body.classList.remove('revealing'); }, 900);
  };
  // Give the bot a beat before sketching in the page.
  setTimeout(() => el.append(blueprint()), 1950);
  setTimeout(reveal, 3200);
}
