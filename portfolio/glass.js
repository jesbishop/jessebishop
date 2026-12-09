// Liquid glass for the rail: an SVG backdrop filter that bends whatever is
// behind the glass near its rim (with a little chromatic fringe), plus a springy
// glass bubble that follows the active button and magnifies its icon.
// The refraction needs Chromium; other browsers get plain frosted glass.
const NS = 'http://www.w3.org/2000/svg';
const liquid = /Chrome\//.test(navigator.userAgent) && CSS.supports('backdrop-filter', 'url(#x)');

// Displacement map for a w×h rounded rect (a pill unless `r` is given): red/green
// say where each pixel samples the backdrop from. Within `bezel` px of the rim it
// pulls from further inside, like light bending through the thick edge of a lens.
function lensMap(w, h, bezel, r = Math.min(w, h) / 2) {
  const sdf = (x, y) => {
    const qx = Math.abs(x - w / 2) - (w / 2 - r), qy = Math.abs(y - h / 2) - (h / 2 - r);
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  };
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5, py = y + 0.5, depth = -sdf(px, py);
      let dx = 0, dy = 0;
      if (depth > 0 && depth < bezel) {
        const gx = sdf(px + 1, py) - sdf(px - 1, py), gy = sdf(px, py + 1) - sdf(px, py - 1);
        const len = Math.hypot(gx, gy) || 1;
        const s = 1 - depth / bezel;               // 1 at the rim, 0 where the glass goes flat
        const m = 1 - Math.sqrt(1 - s * s);        // circular bevel: steepest at the rim
        dx = (-gx / len) * m; dy = (-gy / len) * m; // sample inward
      }
      const i = (y * w + x) * 4;
      img.data[i] = 128 + dx * 127; img.data[i + 1] = 128 + dy * 127; img.data[i + 2] = 128; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv.toDataURL();
}

// red, green and blue are displaced by slightly different amounts, so edges split into a rainbow fringe
const channel = (n) => {
  const m = ['1 0 0 0 0  0 0 0 0 0  0 0 0 0 0', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0'][n];
  return `<feDisplacementMap in="src" in2="map" xChannelSelector="R" yChannelSelector="G" result="d${n}" />
    <feColorMatrix in="d${n}" type="matrix" values="${m}  0 0 0 1 0" result="c${n}" />`;
};
const filterMarkup = (id, blur, saturate) => `
  <filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">
    <feImage result="map" preserveAspectRatio="none" />
    <feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="src" />
    ${channel(0)}${channel(1)}${channel(2)}
    <feBlend in="c0" in2="c1" mode="screen" result="c01" />
    <feBlend in="c01" in2="c2" mode="screen" result="rgb" />
    <feColorMatrix in="rgb" type="saturate" values="${saturate}" />
  </filter>`;

let defs = null;
// Adds a glass filter usable as `backdrop-filter: url(#id)`. Returns null where
// refraction isn't supported. `fit` sizes its lens to a w×h element; `res` < 1
// draws the map at lower resolution (it is smooth, so it scales up cleanly),
// which is cheap enough to redo every frame while something animates.
// The one recipe all the liquid glass shares (rail, panels, popups, cards, composer): clear,
// barely blurred, bent only at the thick rim.
export const GLASS = { blur: 0.6, saturate: 1.8, bezel: 30, scale: 120 };

// `chroma` is how far the red, green and blue images drift apart: the rainbow fringe at the rim
export function glassFilter(id, blur, saturate, chroma = 0.2) {
  if (!liquid) return null;
  if (!defs) {
    defs = document.createElementNS(NS, 'svg');
    defs.setAttribute('aria-hidden', 'true');
    defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    document.body.append(defs);
  }
  defs.insertAdjacentHTML('beforeend', filterMarkup(id, blur, saturate));
  const filter = defs.lastElementChild, map = filter.querySelector('feImage');
  let last = '';
  return {
    id,
    fit(w, h, { bezel, radius, scale, res = 1 }) {
      w = Math.round(w); h = Math.round(h);
      const key = [w, h, bezel, radius, scale, res].join();
      if (!w || !h || key === last) return;
      last = key;
      const mw = Math.max(2, Math.round(w * res)), mh = Math.max(2, Math.round(h * res));
      map.setAttribute('href', lensMap(mw, mh, bezel * res, radius == null ? undefined : radius * res));
      map.setAttribute('width', w);
      map.setAttribute('height', h);
      filter.querySelectorAll('feDisplacementMap').forEach((d, i) => d.setAttribute('scale', scale * (1 + i * chroma)));
    },
  };
}

export function initGlass() {
  document.documentElement.classList.toggle('liquid', liquid);
}

// The chat composer: a clear glass pill like the rail, with a glass lens for the
// send button. Text sits on a milky tint, so it stays easy to read.
export function initComposer(form, key = 'composer') {
  const pill = form.querySelector('.composer-pill'), send = form.querySelector('.composer-send');
  const pillF = glassFilter(`lg-${key}`, 0, 1.6), sendF = glassFilter(`lg-${key}-send`, 0, 1.6);
  if (!pillF) return;
  pill.style.backdropFilter = `url(#lg-${key})`;
  send.style.backdropFilter = `url(#lg-${key}-send)`;
  new ResizeObserver(() => {
    pillF.fit(pill.offsetWidth, pill.offsetHeight, { bezel: pill.offsetHeight * 0.3, scale: 55 });
    sendF.fit(send.offsetWidth, send.offsetHeight, { bezel: send.offsetWidth / 2, scale: 60 });
  }).observe(form);
}
