// The site's own colour picker, in place of the browser's: a saturation/brightness square, a hue
// strip, and a value field whose format (HEX, RGB, HSL) comes from a dropdown. It opens beside any
// <input type="color"> on the page and writes back to it, firing the same input/change events, so
// every Customize panel keeps working unchanged.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hexToRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, max ? d / max : 0, max];
}
function hsvToRgb(h, s, v) {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [f(5) * 255, f(3) * 255, f(1) * 255];
}
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return [rgbToHsv(r * 255, g * 255, b * 255)[0], s, l];
}
function hslToRgb(h, s, l) {
  const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255; };
  return [f(0), f(8), f(4)];
}
const FORMATS = {
  hex: { label: 'HEX', show: (rgb) => rgbToHex(...rgb).toUpperCase(), read: (t) => (/^#?[0-9a-f]{6}$/i.test(t.trim()) ? hexToRgb('#' + t.trim().replace('#', '')) : null) },
  rgb: { label: 'RGB', show: (rgb) => rgb.map(Math.round).join(', '),
    read: (t) => { const m = t.match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? m.slice(0, 3).map((v) => clamp(+v, 0, 255)) : null; } },
  hsl: { label: 'HSL', show: (rgb) => { const [h, s, l] = rgbToHsl(...rgb); return `${Math.round(h)}°, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%`; },
    read: (t) => { const m = t.match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? hslToRgb(clamp(+m[0], 0, 360) % 360, clamp(+m[1], 0, 100) / 100, clamp(+m[2], 0, 100) / 100) : null; } },
};
let format = 'hex';
try { format = localStorage.getItem('glade-color-format') || 'hex'; } catch { /* storage off */ }
if (!FORMATS[format]) format = 'hex';

let pop = null, target = null, hsv = [210, 0.6, 0.8], openedAt = 0;
function build() {
  pop = document.createElement('div');
  pop.className = 'cpick';
  pop.hidden = true;
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', 'Colour picker');
  pop.innerHTML = `
    <div class="cpick-sv" tabindex="0" aria-label="Saturation and brightness"><i class="cpick-knob"></i></div>
    <div class="cpick-hue" tabindex="0" aria-label="Hue"><i class="cpick-knob"></i></div>
    <div class="cpick-row">
      <span class="cpick-swatch"></span>
      <label class="cpick-fmt"><select aria-label="Colour format">${Object.entries(FORMATS).map(([k, f]) => `<option value="${k}">${f.label}</option>`).join('')}</select></label>
      <input class="cpick-val" spellcheck="false" aria-label="Colour value" />
    </div>`;
  document.body.append(pop);
  const sv = pop.querySelector('.cpick-sv'), hue = pop.querySelector('.cpick-hue');
  const drag = (el, set) => el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); el.setPointerCapture(e.pointerId); el.focus({ preventScroll: true });
    const move = (ev) => { const r = el.getBoundingClientRect(); set(clamp((ev.clientX - r.left) / r.width, 0, 1), clamp((ev.clientY - r.top) / r.height, 0, 1)); commit(); };
    move(e);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', () => { el.removeEventListener('pointermove', move); fire('change'); }, { once: true });
  });
  drag(sv, (x, y) => { hsv[1] = x; hsv[2] = 1 - y; });
  drag(hue, (x) => { hsv[0] = x * 360; });
  sv.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, 0.02], ArrowDown: [0, -0.02] }[e.key];
    if (!d) return; e.preventDefault(); hsv[1] = clamp(hsv[1] + d[0], 0, 1); hsv[2] = clamp(hsv[2] + d[1], 0, 1); commit(); fire('change');
  });
  hue.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -3, ArrowRight: 3, ArrowUp: 3, ArrowDown: -3 }[e.key];
    if (!d) return; e.preventDefault(); hsv[0] = (hsv[0] + d + 360) % 360; commit(); fire('change');
  });
  const sel = pop.querySelector('select'), val = pop.querySelector('.cpick-val');
  sel.value = format;
  sel.addEventListener('change', () => { format = sel.value; try { localStorage.setItem('glade-color-format', format); } catch { /* storage off */ } paint(); });
  val.addEventListener('change', () => {
    const rgb = FORMATS[format].read(val.value);
    if (rgb) { hsv = rgbToHsv(...rgb); commit(); fire('change'); } else paint();
  });
  val.addEventListener('keydown', (e) => { if (e.key === 'Enter') val.dispatchEvent(new Event('change')); });
  pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(true); } });
}
const rgb = () => hsvToRgb(...hsv);
function paint() {
  const [h, s, v] = hsv, c = rgb();
  pop.style.setProperty('--hue', `hsl(${h} 100% 50%)`);
  pop.style.setProperty('--col', rgbToHex(...c));
  pop.querySelector('.cpick-sv .cpick-knob').style.cssText = `left:${s * 100}%;top:${(1 - v) * 100}%`;
  pop.querySelector('.cpick-hue .cpick-knob').style.cssText = `left:${(h / 360) * 100}%`;
  const val = pop.querySelector('.cpick-val');
  if (document.activeElement !== val) val.value = FORMATS[format].show(c);
}
function fire(type) { target?.dispatchEvent(new Event(type, { bubbles: true })); }
function commit() {
  paint();
  if (!target) return;
  target.value = rgbToHex(...rgb());
  fire('input');
}
function place(anchor) {
  const r = anchor.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
  let x = r.left, y = r.bottom + 6;
  if (y + h > innerHeight - 8) y = Math.max(8, r.top - h - 6);
  x = clamp(x, 8, innerWidth - w - 8);
  pop.style.left = `${x}px`; pop.style.top = `${y}px`;
}
function open(input) {
  if (!pop) build();
  target = input;
  hsv = rgbToHsv(...hexToRgb(/^#[0-9a-f]{6}$/i.test(input.value) ? input.value : '#4a8cff'));
  pop.hidden = false;
  paint();
  place(input.closest('.cl-row') || input);
  pop.querySelector('.cpick-sv').focus({ preventScroll: true });
}
function close(refocus) {
  if (!pop || pop.hidden) return;
  pop.hidden = true;
  if (refocus) target?.focus({ preventScroll: true });
  target = null;
}

export function initColorPicker() {
  // the native picker opens on click (and Enter/Space); open ours instead
  document.addEventListener('click', (e) => {
    const input = e.target.closest?.('input[type="color"]');
    if (input) {
      e.preventDefault();
      // a click on the row's label reaches the input a second time; only a later click closes it
      if (target === input && !pop.hidden) { if (performance.now() - openedAt > 250) close(); } else { open(input); openedAt = performance.now(); }
      return;
    }
    if (pop && !pop.hidden && !pop.contains(e.target)) close();
  }, true);
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('input[type="color"]')) { e.preventDefault(); open(e.target); }
  }, true);
  addEventListener('resize', () => close());
  // the page scrolling (a focus jump or the wheel) moves the picker along with its row
  document.addEventListener('scroll', () => { if (pop && !pop.hidden && target) place(target.closest('.cl-row') || target); }, true);
}
