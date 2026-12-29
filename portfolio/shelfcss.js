// Draws the bookshelf's 3D scene with CSS 3D transforms, for browsers that refuse WebGL (graphics
// acceleration switched off, or blocked after a graphics hiccup). It stands in for THREE.WebGLRenderer:
// bookshelf3d.js keeps the same books, camera, hover turn and clicks, and only the drawing differs.
import * as THREE from './vendor/three/three.module.js';

const S = 150; // CSS pixels per scene unit, close to the size the books are seen at
const BOARD = 0.026;

// the scene's lights, as bookshelf3d.js sets them up
const KEY = new THREE.Vector3(-2.4, 4.6, 3.4).normalize();
const FILL = new THREE.Vector3(3.2, 1.8, 2.4).normalize();
const aces = (x) => { const v = x * 1.05; return Math.min(1, (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14)); };
const srgb = (x) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
// how bright a surface facing `n` looks next to its own colour (0 to 1); `lit` is how much key light reaches it
function brightness(n, lit) {
  const light = 0.18 + 0.72 * (0.62 + 0.38 * n.y) + 1.55 * lit * Math.max(0, n.dot(KEY)) + 0.38 * Math.max(0, n.dot(FILL));
  const albedo = 0.4;
  return Math.min(1, 0.78 * srgb(aces((albedo * light) / Math.PI * 1.25)) / srgb(albedo)); // 0.78 matches the WebGL shelf by eye
}

const urls = new WeakMap();
function canvasUrl(canvas) {
  if (!urls.has(canvas)) urls.set(canvas, canvas.toDataURL('image/jpeg', 0.9));
  return urls.get(canvas);
}
const mapUrl = (material) => (material?.map?.image?.toDataURL ? canvasUrl(material.map.image) : '');

const NORMALS = {
  px: [1, 0, 0], nx: [-1, 0, 0], py: [0, 1, 0], ny: [0, -1, 0], pz: [0, 0, 1], nz: [0, 0, -1],
};
// one side of a box centred at (x, y, z) and w × h × d in size, in the book's own space
function face(side, [x, y, z], [w, h, d], paint) {
  const el = document.createElement('div');
  const size = side[1] === 'x' ? [d, h] : side[1] === 'y' ? [w, d] : [w, h];
  const turn = { px: 'rotateY(90deg)', nx: 'rotateY(-90deg)', py: 'rotateX(90deg)', ny: 'rotateX(-90deg)', pz: '', nz: 'rotateY(180deg)' }[side];
  const out = side[1] === 'x' ? w / 2 : side[1] === 'y' ? h / 2 : d / 2;
  const [fw, fh] = size.map((v) => v * S);
  el.style.cssText = `position:absolute;left:0;top:0;width:${fw}px;height:${fh}px;margin:${-fh / 2}px 0 0 ${-fw / 2}px;`
    + `backface-visibility:hidden;transform:translate3d(${x * S}px,${-y * S}px,${z * S}px) ${turn} translateZ(${out * S}px)`;
  return { el, normal: new THREE.Vector3(...NORMALS[side]), paint, cover: false, shade: -1 };
}

function makeBook(root) {
  const { book, spec } = root.userData;
  const { h, d, t, paper } = spec;
  const cloth = book.spine || '#3a2a22';
  const pagesT = Math.max(0.08, t - BOARD * 2), pagesH = h - 0.045, pagesD = Math.max(0.08, d - 0.05);
  const [pages, front] = root.children;
  const img = (url, color) => `${url ? `url("${url}") center / 100% 100% no-repeat ` : ''}${color}`;
  const linen = img(mapUrl(front.material[0]), cloth);
  const top = img(mapUrl(pages.material[2]), paper);
  const el = document.createElement('div');
  el.style.cssText = 'position:absolute;left:50%;top:50%;width:0;height:0;transform-origin:0 0;transform-style:preserve-3d';
  const at = [0, h / 2 - 0.01, 0.01], box = [pagesT, pagesH, pagesD];
  const back = [0, h / 2, -d / 2 + 0.012], spine = [t * 0.98, h, 0.028];
  const faces = [
    face('pz', at, box, img(mapUrl(pages.material[4]), paper)),
    face('py', at, box, top), face('ny', at, box, top),
    face('nz', back, spine, img(book.spineArt, cloth)), face('py', back, spine, img(book.spineArt, cloth)),
  ];
  for (const s of [1, -1]) {
    const c = [s * (pagesT / 2 + BOARD / 2), h / 2, 0], b = [BOARD, h, d];
    const outer = face(s > 0 ? 'px' : 'nx', c, b, s > 0 ? linen : img(book.coverArt, cloth));
    outer.cover = s < 0;
    faces.push(outer, face('pz', c, b, cloth), face('py', c, b, cloth), face('ny', c, b, cloth));
  }
  faces.forEach((f) => el.append(f.el));
  return { el, faces, last: '' };
}

export function createCssRenderer() {
  const domElement = document.createElement('div');
  domElement.style.cssText = 'position:relative;overflow:hidden;user-select:none;-webkit-user-select:none';
  const world = document.createElement('div');
  world.style.cssText = 'position:absolute;inset:0;transform-style:preserve-3d;pointer-events:none';
  domElement.append(world);
  const made = new Map();
  const view = new THREE.Matrix4(), normal = new THREE.Vector3(), turn = new THREE.Matrix3();
  let height = 1;

  function render(scene, camera) {
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const lens = camera.projectionMatrix.elements[5] * height / 2;
    const perspective = `${lens.toFixed(3)}px`;
    if (domElement.style.perspective !== perspective) domElement.style.perspective = perspective;
    scene.traverse((root) => {
      if (!root.userData.book || !root.userData.spec) return;
      let item = made.get(root);
      if (!item) { item = makeBook(root); made.set(root, item); world.append(item.el); }
      const m = view.multiplyMatrices(camera.matrixWorldInverse, root.matrixWorld).elements;
      // the page's y axis points down, so flip it; distances go from scene units to pixels
      const css = [m[0], -m[1], m[2], 0, -m[4], m[5], -m[6], 0, m[8], -m[9], m[10], 0, m[12] * S, -m[13] * S, m[14] * S + lens, 1]
        .map((v) => v.toFixed(5)).join(',');
      if (css === item.last) return;
      item.last = css;
      item.el.style.transform = `matrix3d(${css})`;
      // turning toward or away from the light changes how bright each side is
      turn.getNormalMatrix(root.matrixWorld);
      const { hover, slot } = root.userData;
      item.faces.forEach((f) => {
        normal.copy(f.normal).applyMatrix3(turn).normalize();
        // at rest a cover stands in the shadow of the book beside it, unless it's the first in its row
        const lit = f.cover && slot > 0 ? Math.min(1, hover * 1.4) : 1;
        const shade = Math.round((1 - brightness(normal, lit)) * 50) / 50;
        if (shade === f.shade) return;
        f.shade = shade;
        f.el.style.background = `linear-gradient(rgba(0,0,0,${shade}),rgba(0,0,0,${shade})),${f.paint}`;
      });
    });
  }

  return {
    domElement,
    shadowMap: {},
    render,
    setSize(w, h) { height = h; },
    setPixelRatio() {},
    setClearColor() {},
    dispose() { made.clear(); world.remove(); },
  };
}
