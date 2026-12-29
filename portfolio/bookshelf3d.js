// Realistic 3D volumes floating in the middle of the bookshelf page.
// Rest pose shows page edges, like a close photograph of standing books.
// Hover turns a volume the other way so its front cover faces the camera.
import * as THREE from './vendor/three/three.module.js';
import { createCssRenderer } from './shelfcss.js?v=2';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(canvas, repeat) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  if (repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  }
  texture.needsUpdate = true;
  return texture;
}

function shade(hex, amount) {
  const color = new THREE.Color(hex);
  color.offsetHSL(0, 0, amount);
  return `#${color.getHexString()}`;
}

const painted = new Map();
const once = (key, make) => { if (!painted.has(key)) painted.set(key, make()); return painted.get(key); };

function makePageEdgeTexture(seed, paper) {
  const rand = mulberry32(seed);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const base = new THREE.Color(paper);
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const wash = ctx.createLinearGradient(0, 0, canvas.width, 0);
  wash.addColorStop(0, 'rgba(90, 62, 32, 0.22)');
  wash.addColorStop(0.08, 'rgba(255, 244, 220, 0.08)');
  wash.addColorStop(0.5, 'rgba(255, 248, 230, 0.12)');
  wash.addColorStop(0.92, 'rgba(255, 244, 220, 0.06)');
  wash.addColorStop(1, 'rgba(70, 48, 24, 0.28)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let x = 0; x < canvas.width; x += 1) {
    const wobble = Math.sin(x * 0.07 + seed) * 0.35;
    const dark = 0.08 + rand() * 0.14;
    ctx.fillStyle = `rgba(${86 + rand() * 24}, ${62 + rand() * 16}, ${34 + rand() * 10}, ${dark})`;
    ctx.fillRect(x + wobble, 0, 0.7, canvas.height);
    if (x % 2 === 0) {
      ctx.fillStyle = `rgba(255, 249, 234, ${0.12 + rand() * 0.14})`;
      ctx.fillRect(x + 0.6, 0, 0.55, canvas.height);
    }
  }
  for (let y = 80; y < canvas.height; y += 140 + Math.floor(rand() * 40)) {
    ctx.fillStyle = 'rgba(110, 78, 42, 0.08)';
    ctx.fillRect(0, y, canvas.width, 2);
  }

  for (let i = 0; i < 1400; i++) {
    const x = rand() * canvas.width;
    const y = rand() * canvas.height;
    const a = 0.03 + rand() * 0.08;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255, 244, 214, ${a})` : `rgba(92, 64, 34, ${a})`;
    ctx.fillRect(x, y, 1 + rand() * 2, 1 + rand() * 8);
  }

  const top = ctx.createLinearGradient(0, 0, 0, 90);
  top.addColorStop(0, 'rgba(255, 236, 196, 0.28)');
  top.addColorStop(1, 'rgba(255, 236, 196, 0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, canvas.width, 90);

  const bottom = ctx.createLinearGradient(0, canvas.height - 70, 0, canvas.height);
  bottom.addColorStop(0, 'rgba(80, 54, 28, 0)');
  bottom.addColorStop(1, 'rgba(80, 54, 28, 0.22)');
  ctx.fillStyle = bottom;
  ctx.fillRect(0, canvas.height - 70, canvas.width, 70);

  ctx.fillStyle = `rgba(${Math.round(base.r * 180)}, ${Math.round(base.g * 140)}, ${Math.round(base.b * 90)}, 0.08)`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvasTexture(canvas);
}

function makePageTopTexture(seed, paper) {
  const rand = mulberry32(seed + 91);
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = shade(paper, 0.12);
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 2) {
    ctx.fillStyle = `rgba(90, 64, 36, ${0.08 + rand() * 0.14})`;
    ctx.fillRect(0, y, 512, 1);
    ctx.fillStyle = `rgba(255, 248, 230, ${0.1 + rand() * 0.1})`;
    ctx.fillRect(0, y + 1, 512, 1);
  }
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = `rgba(120, 86, 48, ${0.04 + rand() * 0.08})`;
    ctx.fillRect(rand() * 512, rand() * 512, 8 + rand() * 18, 1);
  }
  const edge = ctx.createLinearGradient(0, 0, 512, 0);
  edge.addColorStop(0, 'rgba(70, 48, 26, 0.28)');
  edge.addColorStop(0.12, 'rgba(70, 48, 26, 0)');
  edge.addColorStop(0.88, 'rgba(70, 48, 26, 0)');
  edge.addColorStop(1, 'rgba(70, 48, 26, 0.24)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 512, 512);
  return canvasTexture(canvas);
}

function makeClothTexture(color, seed) {
  const rand = mulberry32(seed + 17);
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  const img = ctx.getImageData(0, 0, 256, 256);
  const px = img.data;
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      if ((x + y) % 2 === 0) continue;
      const n = rand();
      const light = n > 0.5;
      const a = light ? 0.03 + n * 0.05 : 0.04 + n * 0.06;
      const target = light ? 255 : 0;
      const i = (y * 256 + x) * 4;
      px[i] += (target - px[i]) * a;
      px[i + 1] += (target - px[i + 1]) * a;
      px[i + 2] += (target - px[i + 2]) * a;
    }
  }
  ctx.putImageData(img, 0, 0);
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = `rgba(255,255,255,${0.03 + rand() * 0.04})`;
    ctx.beginPath();
    ctx.moveTo(rand() * 256, rand() * 256);
    ctx.lineTo(rand() * 256, rand() * 256);
    ctx.stroke();
  }
  return canvasTexture(canvas);
}

function fitCover(texture) {
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.center.set(0, 0);
  texture.rotation = 0;
  texture.repeat.set(1, 1);
  texture.offset.set(0, 0);
  texture.needsUpdate = true;
}

function loadTexture(loader, url) {
  return new Promise((resolve) => {
    loader.load(
      url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        resolve(texture);
      },
      undefined,
      () => resolve(null),
    );
  });
}

// cover shapes are measured once and remembered, so the shelf can open straight away
const coverAspects = new Map();
export function warmCovers(list) { list.forEach((b) => measureCover(b.coverArt)); }
function measureCover(url) {
  if (coverAspects.has(url)) return coverAspects.get(url);
  const p = measureCoverOnce(url);
  coverAspects.set(url, p);
  return p;
}
function measureCoverOnce(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(0.66);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth / Math.max(1, img.naturalHeight));
    img.onerror = () => resolve(0.66);
    img.src = url;
  });
}

function boardMaterial(color, map) {
  return new THREE.MeshPhysicalMaterial({
    color: map ? 0xffffff : color,
    map: map || null,
    roughness: 0.72,
    metalness: 0.02,
    sheen: 0.45,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color(color),
  });
}

function buildBook(book, spec, index, loader) {
  const root = new THREE.Group();
  const { h, d, t, paper } = spec;
  const board = 0.026;
  const pagesT = Math.max(0.08, t - board * 2);
  const pagesH = h - 0.045;
  const pagesD = Math.max(0.08, d - 0.05);
  const cloth = book.spine || '#3a2a22';
  const look = index % 5;
  const clothMap = once(`cloth|${cloth}|${look}`, () => makeClothTexture(cloth, look * 19 + 3));
  const pageEdge = once(`edge|${paper}|${look}`, () => makePageEdgeTexture(look * 47 + 11, paper));
  const pageTop = once(`top|${paper}|${look}`, () => makePageTopTexture(look * 31 + 5, paper));
  const paperMat = new THREE.MeshStandardMaterial({ color: paper, roughness: 0.94, metalness: 0 });
  const edgeMat = new THREE.MeshStandardMaterial({ map: pageEdge, roughness: 0.9, metalness: 0 });
  const topMat = new THREE.MeshStandardMaterial({ map: pageTop, roughness: 0.92, metalness: 0 });

  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(pagesT, pagesH, pagesD),
    [paperMat, paperMat, topMat, topMat, edgeMat, paperMat],
  );
  pages.position.set(0, h / 2 - 0.01, 0.01);
  pages.castShadow = true;
  pages.receiveShadow = true;
  root.add(pages);

  const clothMat = () => boardMaterial(cloth, clothMap);
  const innerMat = () => new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: 0.88 });

  const front = new THREE.Mesh(new THREE.BoxGeometry(board, h, d), [
    clothMat(),
    innerMat(),
    clothMat(),
    clothMat(),
    clothMat(),
    clothMat(),
  ]);
  front.position.set(pagesT / 2 + board / 2, h / 2, 0);
  front.castShadow = true;
  front.receiveShadow = true;
  root.add(front);

  const back = new THREE.Mesh(new THREE.BoxGeometry(board, h, d), [
    innerMat(),
    clothMat(),
    clothMat(),
    clothMat(),
    clothMat(),
    clothMat(),
  ]);
  back.position.set(-(pagesT / 2 + board / 2), h / 2, 0);
  back.castShadow = true;
  back.receiveShadow = true;
  root.add(back);

  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(t * 0.98, h, 0.028),
    clothMat(),
  );
  spine.position.set(0, h / 2, -d / 2 + 0.012);
  spine.castShadow = true;
  root.add(spine);

  if (book.coverArt) {
    loadTexture(loader, book.coverArt).then((texture) => {
      if (!texture) return;
      fitCover(texture);
      const coverMat = boardMaterial('#ffffff', texture);
      coverMat.roughness = 0.58;
      back.material[1] = coverMat;
      back.material.needsUpdate = true;
    });
  }
  if (book.spineArt) {
    loadTexture(loader, book.spineArt).then((texture) => {
      if (!texture) return;
      texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
      const spineMat = boardMaterial('#ffffff', texture);
      spine.material = spineMat;
    });
  }

  root.userData = {
    book,
    index,
    spec,
    hover: 0,
    hoverTarget: 0,
    home: null,
  };
  return root;
}

function disposeObject(object) {
  object.traverse((node) => {
    if (node.geometry) node.geometry.dispose();
    const materials = Array.isArray(node.material) ? node.material : node.material ? [node.material] : [];
    for (const material of materials) {
      if (!material) continue;
      for (const value of Object.values(material)) {
        if (value && value.isTexture) value.dispose();
      }
      material.dispose();
    }
  });
}

function makeShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(128, 64, 8, 128, 64, 110);
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.38)');
  gradient.addColorStop(0.45, 'rgba(0, 0, 0, 0.14)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function rowSpan(items, gap) {
  return items.reduce((sum, item) => sum + item.spec.t, 0) + gap * Math.max(0, items.length - 1);
}

/**
 * @param {HTMLElement} host
 * @param {{ books: object[], slugOf: (book: object) => string, onOpen: (book: object) => void }} options
 */
// `onHover`: called with the book each time the mouse moves onto a different one;
// `bookPx`: a fixed height for the tallest book (a smaller, in-page shelf whose height follows its books);
// `edge`: how far in from the left the books start
export function initBookshelf3D(host, { books, slugOf, onOpen, onHover, bookPx = 0, edge = 32, flush = false, fillWidth = false, bleed = 0, noEnter = false, groupLabels = true, plain3d = false }) {
  let curBleed = 0, fillScale = 1, refits = 0;
  const stage = host.querySelector('[data-shelf-stage]') || host;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Some browsers refuse WebGL. The shelf stays 3D there too: it asks for a lighter surface, then draws
  // the same scene with CSS 3D instead (`plain3d` goes straight to that).
  let renderer;
  const tryGL = (options) => { try { return new THREE.WebGLRenderer({ alpha: true, ...options }); } catch { return null; } };
  if (!plain3d) renderer = tryGL({ antialias: true, powerPreference: 'high-performance' }) || tryGL({ antialias: false, powerPreference: 'low-power' });
  renderer ||= createCssRenderer();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'shelf-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
  camera.position.set(0, 1.72, 6.6);
  camera.lookAt(0, 1.12, 0);

  scene.add(new THREE.HemisphereLight(0xfff6ea, 0x3a3128, 0.72));
  const key = new THREE.DirectionalLight(0xfff1dc, 1.55);
  key.position.set(-2.4, 4.6, 3.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 28;
  key.shadow.camera.left = -10;
  key.shadow.camera.right = 10;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -8;
  key.shadow.bias = -0.0004;
  key.shadow.radius = 3;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xd7e4ff, 0.38);
  fill.position.set(3.2, 1.8, 2.4);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffe2c4, 0.42);
  rim.position.set(0.4, 2.2, -3.2);
  scene.add(rim);
  scene.add(new THREE.AmbientLight(0xfff8f0, 0.18));

  const loader = new THREE.TextureLoader();
  const papers = ['#ead7b2', '#e2cfa8', '#f0debb', '#dcc6a0', '#e8d4ae'];
  const specs = [
    { h: 2.46, d: 1.58, t: 0.30, lean: -0.014, yaw: 0.22 },
    { h: 2.28, d: 1.52, t: 0.26, lean: 0.01, yaw: 0.18 },
    { h: 2.54, d: 1.64, t: 0.34, lean: -0.006, yaw: 0.2 },
    { h: 2.36, d: 1.56, t: 0.40, lean: 0.012, yaw: 0.19 },
    { h: 2.22, d: 1.48, t: 0.24, lean: -0.008, yaw: 0.24 },
  ].map((spec, i) => ({ ...spec, paper: papers[i % papers.length] }));

  const group = new THREE.Group();
  scene.add(group);
  const pickGroup = new THREE.Group();
  scene.add(pickGroup);
  const roots = [];
  const pickers = [];
  const shadowMap = makeShadowTexture();
  const gap = 0.042;
  let alive = true;
  let built = false;

  function placeRow(items, centerX, baseY, groupIndex) {
    const span = rowSpan(items, gap);
    let cursor = centerX - span / 2;
    items.forEach((item, slot) => {
      const mesh = buildBook(item.book, item.spec, item.index, loader);
      const x = cursor + item.spec.t / 2;
      cursor += item.spec.t + gap;
      const z = -item.spec.d / 2;
      mesh.position.set(x, baseY, z);
      mesh.rotation.y = item.spec.yaw;
      mesh.rotation.z = item.spec.lean;
      mesh.userData.home = {
        x,
        y: baseY,
        z,
        yaw: item.spec.yaw,
        lean: item.spec.lean,
      };
      mesh.userData.group = groupIndex;
      mesh.userData.slot = slot;
      mesh.userData.age = 0;
      mesh.userData.enter = reduce || noEnter ? 1 : 0;
      mesh.userData.enterDelay = groupIndex * 0.06 + slot * 0.025;
      // every book slides in from the right, turned a little, and settles into its place
      mesh.userData.enterFrom = {
        x: x + 0.9,
        y: baseY,
        z: z - 0.6,
        yaw: item.spec.yaw - 0.25,
      };
      const shadow = new THREE.Mesh(
        new THREE.PlaneGeometry(item.spec.d * 0.95, item.spec.t * 2.4),
        new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, opacity: 0.9 }),
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(0, 0.01, 0.08);
      mesh.add(shadow);
      mesh.userData.shadow = shadow;
      group.add(mesh);
      roots.push(mesh);

      const picker = new THREE.Mesh(
        new THREE.BoxGeometry(item.spec.t + gap * 0.92, item.spec.h + 0.18, item.spec.d + 0.36),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
      );
      picker.position.set(x, baseY + item.spec.h / 2, z);
      picker.rotation.y = item.spec.yaw;
      picker.rotation.z = item.spec.lean;
      picker.userData.bookRoot = mesh;
      pickGroup.add(picker);
      pickers.push(picker);
      mesh.userData.picker = picker;
    });
  }

  function build(aspects) {
    const prepared = books.map((book, index) => {
      const base = specs[index % specs.length];
      const aspect = Math.max(0.58, aspects[index] || 0.66);
      return {
        book,
        index,
        spec: { ...base, d: base.h * aspect },
      };
    });
    const left = prepared.filter((item) => (item.book.shelf || 'left') === 'left');
    const right = prepared.filter((item) => item.book.shelf === 'right');
    const below = prepared.filter((item) => item.book.shelf === 'below');
    const leftSpan = rowSpan(left, gap);
    const rightSpan = rowSpan(right, gap);
    const between = 0.78;
    const topSpan = leftSpan + between + rightSpan;
    placeRow(left, -topSpan / 2 + leftSpan / 2, 0.15, 0);
    placeRow(right, topSpan / 2 - rightSpan / 2, 0.15, 1);
    const tallest = Math.max(...prepared.map((item) => item.spec.h), 2.4);
    placeRow(below, -topSpan / 2 + rowSpan(below, gap) / 2, 0.15 - tallest - (groupLabels ? 1.05 : 0.75), 2); // the rows sit closer with no label between them
    built = true;
    size();
  }

  // never wait long: a cover that hasn't loaded yet uses the usual book shape
  // (a book can also state its cover's shape with `coverAspect`, width / height)
  const quick = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r(0.66), 900))]);
  Promise.all(books.map((book) => book.coverAspect || quick(measureCover(book.coverArt)))).then((aspects) => {
    if (!alive) return;
    build(aspects);
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = null;
  let frame = 0;
  let last = performance.now();
  let pressed = null;
  let lastHit = null;
  let pan = null;
  const cam = { x: 0, y: 0 };
  const camTarget = { x: 0, y: 0 };

  function size() {
    // `bleed` may be a function: it sets how far the canvas reaches past the column and returns that
    if (stage.clientWidth) curBleed = typeof bleed === 'function' ? bleed(stage) : bleed;
    // hidden (its page was swapped out): keep the last layout instead of refitting to nothing
    if (!stage.clientWidth || !stage.isConnected || !stage.getClientRects().length) return;
    const width = Math.max(1, stage.clientWidth || window.innerWidth);
    // `bleed`: extra canvas on both sides, so a book pulled out on hover isn't cut off
    const fitW = width - curBleed * 2;
    const height = bookPx ? 1 : Math.max(1, stage.clientHeight || window.innerHeight);
    if (!roots.length) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      return;
    }
    const saved = roots.map((root) => ({
      position: root.position.clone(),
      rotation: root.rotation.clone(),
      scale: root.scale.clone(),
    }));
    roots.forEach((root) => {
      const home = root.userData.home;
      root.position.set(home.x, home.y, home.z);
      root.rotation.set(0, home.yaw, home.lean);
      root.scale.setScalar(1);
    });
    group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(group);
    const bounds = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    roots.forEach((root, index) => {
      root.position.copy(saved[index].position);
      root.rotation.copy(saved[index].rotation);
      root.scale.copy(saved[index].scale);
    });
    const tallest = Math.max(...roots.map((root) => root.userData.spec.h), 2.4);
    // Match the earlier single-row shelf, where a standing book filled most of the view.
    // Width is free to grow past the stage; the groups stay at that book size.
    // shrink a little (never below 78%) so both top groups fit the width without scrolling
    const tallPPU = bookPx ? bookPx / tallest : (height * 0.5) / tallest;
    const fitPPU = width / (bounds.x + 2.6);
    // a fixed book size (the in-page shelf) stays that size rather than shrinking to the width
    // `fillWidth`: the books span the stage's full width
    const pixelsPerUnit = fillWidth ? (fitW / (bounds.x + 0.35)) * fillScale
      : bookPx ? tallPPU : Math.min(tallPPU, Math.max(tallPPU * 0.4, fitPPU));
    const pad = 1.2;
    const cssW = Math.max(width, Math.ceil((bounds.x + pad * 2) * pixelsPerUnit));
    let cssH = Math.max(height, Math.ceil((bounds.y + pad * 2) * pixelsPerUnit));
    const vFov = THREE.MathUtils.degToRad(camera.fov);

    const frame = (viewH) => {
      camera.aspect = cssW / viewH;
      camera.updateProjectionMatrix();
      renderer.setSize(cssW, viewH, false);
      renderer.domElement.style.width = `${cssW}px`;
      renderer.domElement.style.height = `${viewH}px`;
      const dist = (viewH / pixelsPerUnit) / 2 / Math.tan(vFov / 2);
      camera.position.set(center.x, center.y + bounds.y * 0.04, center.z + dist);
      camera.lookAt(center.x, center.y, center.z);
      camera.updateMatrixWorld(true);
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      const projectCorners = () => {
        const corners = [];
        for (const x of [box.min.x, box.max.x]) {
          for (const y of [box.min.y, box.max.y]) {
            for (const z of [box.min.z, box.max.z]) {
              const point = new THREE.Vector3(x, y, z).project(camera);
              corners.push({
                x: (point.x * 0.5 + 0.5) * cssW,
                y: (-point.y * 0.5 + 0.5) * viewH,
              });
            }
          }
        }
        return corners;
      };
      let corners = projectCorners();
      const topPx = Math.min(...corners.map((corner) => corner.y));
      const lift = (topPx - (bookPx ? 34 : 72)) / Math.max(1, pixelsPerUnit);
      camera.position.y -= lift;
      const lookY = center.y - lift;
      camera.lookAt(center.x, lookY, center.z);
      camera.userData.base = camera.position.clone();
      camera.userData.look = new THREE.Vector3(center.x, lookY, center.z);
      camera.updateMatrixWorld(true);
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      corners = projectCorners();
      return corners;
    };

    let corners = frame(cssH);
    const contentBottom = Math.max(...corners.map((corner) => corner.y));
    const trimmedH = Math.max(height, Math.ceil(contentBottom + 36));
    if (trimmedH < cssH - 2) {
      cssH = trimmedH;
      corners = frame(cssH);
    }
    const minY = Math.min(...corners.map((corner) => corner.y));
    // left-align the books: slide the camera so the leftmost visible book edge starts near the left
    const leftmost = () => {
      let min = Infinity;
      const v = new THREE.Vector3();
      roots.forEach((root) => {
        const home = root.userData.home;
        const keep = [root.position.clone(), root.rotation.clone(), root.scale.clone()];
        root.position.set(home.x, home.y, home.z);
        root.rotation.set(0, home.yaw, home.lean);
        root.scale.setScalar(1);
        root.updateMatrixWorld(true);
        root.traverse((node) => {
          const pos = node.isMesh && node.geometry?.attributes?.position;
          if (!pos || node.material?.transparent) return;
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(node.matrixWorld).project(camera);
            min = Math.min(min, (v.x * 0.5 + 0.5) * cssW);
          }
        });
        root.position.copy(keep[0]); root.rotation.copy(keep[1]); root.scale.copy(keep[2]);
        root.updateMatrixWorld(true);
      });
      return min;
    };
    const openRoom = Math.max(...roots.map((root) => root.userData.spec.d)) * 0.55 * pixelsPerUnit;
    // with `bleed`, the books are centred in the canvas (and so in the column); otherwise left-aligned
    const slide = bleed ? ((leftmost() + visibleRight(cssW)) / 2 - width / 2) / pixelsPerUnit
      : (leftmost() - edge - (flush ? 0 : openRoom)) / pixelsPerUnit;
    if (slide > 0) {
      camera.position.x += slide;
      camera.userData.base.x += slide;
      camera.userData.look.x += slide;
      camera.lookAt(camera.userData.look);
      camera.updateMatrixWorld(true);
    }
    stage.scrollLeft = 0;
    stage.scrollTop = 0;
    stage.dataset.shelfTop = String(Math.round(minY));
    if (fillWidth && refits < 3) {
      // the books as seen from the front are narrower than their box: scale until they span the width
      const span = visibleRight(cssW) - leftmost();
      if (span > 0 && Math.abs(fitW / span - 1) > 0.015) {
        // clamp, so one bad measurement (a canvas mid-resize) can't blow the books up
        fillScale = Math.min(2, Math.max(0.5, fillScale * fitW / span));
        refits += 1;
        size();
        return;
      }
    }
    refits = 0;
    placeLabels(cssW, cssH);
  }
  function visibleRight(cssWidth) {
    let max = -Infinity;
    const v = new THREE.Vector3();
    // measure against the width just laid out, not the canvas's on-screen width (0 while hidden)
    const w = cssWidth || renderer.domElement.clientWidth || 1;
    roots.forEach((root) => {
      const home = root.userData.home;
      const keep = [root.position.clone(), root.rotation.clone(), root.scale.clone()];
      root.position.set(home.x, home.y, home.z);
      root.rotation.set(0, home.yaw, home.lean);
      root.scale.setScalar(1);
      root.updateMatrixWorld(true);
      root.traverse((node) => {
        const pos = node.isMesh && node.geometry?.attributes?.position;
        if (!pos || node.material?.transparent) return;
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(node.matrixWorld).project(camera);
          max = Math.max(max, (v.x * 0.5 + 0.5) * w);
        }
      });
      root.position.copy(keep[0]); root.rotation.copy(keep[1]); root.scale.copy(keep[2]);
      root.updateMatrixWorld(true);
    });
    return max;
  }

  // a small heading above each group of books, placed where that group lands on screen
  const groupNames = groupLabels ? ['Now Reading', 'Finished', 'On my Shelf'] : [];
  const labels = groupNames.map((name, g) => {
    const el = document.createElement('h2');
    el.className = 'shelf-label';
    el.textContent = name;
    el.style.setProperty('--d', `${g * 0.06 + 0.1}s`);
    el.hidden = true;
    stage.appendChild(el);
    return el;
  });
  function placeLabels(cssW, viewH) {
    camera.updateMatrixWorld(true);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const v = new THREE.Vector3();
    const offX = renderer.domElement.offsetLeft, offY = renderer.domElement.offsetTop;
    labels.forEach((el, g) => {
      const members = roots.filter((root) => root.userData.group === g);
      if (!members.length) { el.hidden = true; return; }
      let minX = Infinity, minY = Infinity;
      members.forEach((root) => {
        const { home } = root.userData;
        const keep = [root.position.clone(), root.rotation.clone(), root.scale.clone()];
        root.position.set(home.x, home.y, home.z);
        root.rotation.set(0, home.yaw, home.lean);
        root.scale.setScalar(1);
        root.updateMatrixWorld(true);
        root.traverse((node) => {
          const pos = node.isMesh && node.geometry?.attributes?.position;
          if (!pos || node.material?.transparent) return;
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i).applyMatrix4(node.matrixWorld).project(camera);
            minX = Math.min(minX, (v.x * 0.5 + 0.5) * cssW);
            minY = Math.min(minY, (-v.y * 0.5 + 0.5) * viewH);
          }
        });
        root.position.copy(keep[0]); root.rotation.copy(keep[1]); root.scale.copy(keep[2]);
        root.updateMatrixWorld(true);
      });
      el.hidden = false;
      // headings never sit left of the shelf's edge, so they line up with the page's other headings
      el.style.left = `${Math.max(curBleed, Math.round(offX + minX + (flush && !bleed ? 28 : 0)))}px`;
      el.style.top = `${Math.round(offY + minY - 30)}px`;
    });
  }

  function coverRect(root) {
    const spec = root.userData.spec;
    const board = 0.026;
    const pagesT = Math.max(0.08, spec.t - board * 2);
    const x = -(pagesT / 2 + board);
    root.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    const rect = renderer.domElement.getBoundingClientRect();
    const points = [
      [x, 0, -spec.d / 2],
      [x, 0, spec.d / 2],
      [x, spec.h, -spec.d / 2],
      [x, spec.h, spec.d / 2],
    ].map(([lx, ly, lz]) => {
      const point = new THREE.Vector3(lx, ly, lz).applyMatrix4(root.matrixWorld).project(camera);
      return {
        x: rect.left + (point.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-point.y * 0.5 + 0.5) * rect.height,
      };
    });
    const left = Math.min(...points.map((point) => point.x));
    const right = Math.max(...points.map((point) => point.x));
    const top = Math.min(...points.map((point) => point.y));
    const bottom = Math.max(...points.map((point) => point.y));
    return {
      left,
      top,
      width: Math.max(8, right - left),
      height: Math.max(8, bottom - top),
      src: root.userData.book.coverArt || '',
    };
  }

  function pick(clientX, clientY) {
    if (!built) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickers, false);
    if (!hits.length) return null;
    return hits[0].object.userData.bookRoot || null;
  }

  function setHover(next) {
    if (hovered === next) return;
    if (hovered) hovered.userData.hoverTarget = 0;
    hovered = next;
    if (hovered) hovered.userData.hoverTarget = 1;
    renderer.domElement.style.cursor = hovered ? 'pointer' : 'default';
    renderer.domElement.dataset.hover = hovered ? slugOf(hovered.userData.book) : '';
  }

  function settled() {
    return built && roots.every((root) => root.userData.enter > 0.96);
  }

  function onMove(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    camTarget.x = ((event.clientX - rect.left) / rect.width - 0.5) * 0.16;
    camTarget.y = ((event.clientY - rect.top) / rect.height - 0.5) * 0.08;
    if (pan && event.buttons) {
      const dx = event.clientX - pan.x;
      const dy = event.clientY - pan.y;
      if (pan.moved || Math.hypot(dx, dy) > 6) {
        pan.moved = true;
        stage.scrollLeft = pan.sl - dx;
        stage.scrollTop = pan.st - dy;
        setHover(null);
        renderer.domElement.style.cursor = 'grabbing';
        return;
      }
    }
    if (!settled()) return;
    const next = pick(event.clientX, event.clientY);
    if (next) {
      lastHit = { x: event.clientX, y: event.clientY };
      if (next !== hovered && event.pointerType !== 'touch') onHover?.(next.userData.book);
      setHover(next);
      return;
    }
    if (hovered && lastHit && Math.hypot(event.clientX - lastHit.x, event.clientY - lastHit.y) < 18) return;
    setHover(null);
  }

  function onLeave() {
    camTarget.x = 0;
    camTarget.y = 0;
    setHover(null);
  }

  function onDown(event) {
    pressed = { x: event.clientX, y: event.clientY, book: pick(event.clientX, event.clientY) };
    pan = { x: event.clientX, y: event.clientY, sl: stage.scrollLeft, st: stage.scrollTop, moved: false };
  }

  function onUp(event) {
    if (!pressed) return;
    const dx = event.clientX - pressed.x;
    const dy = event.clientY - pressed.y;
    const dragged = pan?.moved;
    pan = null;
    const bookRoot = pressed.book || (hovered && Math.hypot(dx, dy) <= 6 ? hovered : null);
    pressed = null;
    if (dragged || !bookRoot || Math.hypot(dx, dy) > 6) return;
    if (event.pointerType === 'touch' && hovered !== bookRoot) {
      setHover(bookRoot);
      return;
    }
    onOpen?.(bookRoot.userData.book, coverRect(bookRoot));
  }

  function onFocus(event) {
    const link = event.target.closest?.('[data-book]');
    if (!link) return;
    const found = roots.find((root) => slugOf(root.userData.book) === link.dataset.book);
    if (found) {
      setHover(found);
      const home = found.userData.home;
      const spec = found.userData.spec;
      const stageBox = stage.getBoundingClientRect();
      const canvasBox = renderer.domElement.getBoundingClientRect();
      camera.updateMatrixWorld(true);
      camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
      const point = new THREE.Vector3(home.x, home.y + spec.h * 0.5, home.z).project(camera);
      const x = canvasBox.left + (point.x * 0.5 + 0.5) * canvasBox.width;
      const y = canvasBox.top + (-point.y * 0.5 + 0.5) * canvasBox.height;
      if (y < stageBox.top + 24 || y > stageBox.bottom - 24) {
        stage.scrollTop += y - (stageBox.top + stageBox.height * 0.42);
      }
      if (x < stageBox.left + 24 || x > stageBox.right - 24) {
        stage.scrollLeft += x - (stageBox.left + stageBox.width * 0.5);
      }
    }
  }

  function tick(now) {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const follow = reduce ? 1 : 1 - Math.exp(-dt * 8);
    cam.x += (camTarget.x - cam.x) * follow;
    cam.y += (camTarget.y - cam.y) * follow;
    const base = camera.userData.base || camera.position;
    const look = camera.userData.look || new THREE.Vector3(0, 1.1, 0);
    camera.position.x = base.x + cam.x;
    camera.position.y = base.y - cam.y;
    camera.position.z = base.z;
    camera.lookAt(look.x + cam.x * 0.15, look.y, look.z);

    const active = hovered;
    roots.forEach((root) => {
      const data = root.userData;
      if (data.enter < 1) {
        data.age += dt;
        const raw = Math.min(1, Math.max(0, (data.age - data.enterDelay) / 0.9));
        data.enter = reduce ? 1 : 1 - Math.pow(1 - raw, 3);
      }
      const ease = reduce ? 1 : 1 - Math.exp(-dt * 10);
      data.hover += (data.hoverTarget - data.hover) * ease;
      const t = data.hover;
      const home = data.home;
      let shift = 0;
      if (active && active !== root && active.userData.group === data.group) {
        const dir = Math.sign(home.x - active.userData.home.x) || 1;
        const open = Math.max(0.62, active.userData.spec.d * 0.42);
        shift = dir * (open + Math.abs(data.slot - active.userData.slot) * 0.035) * active.userData.hover;
      }
      const hx = home.x + shift;
      const hy = home.y + t * 0.04;
      const hz = home.z + t * 0.95;
      const enter = data.enter;
      if (enter >= 1 && !stage.dataset.settled) {
        const done = roots.every((item) => item.userData.enter >= 1);
        if (done) {
          stage.dataset.settled = '1';
          stage.scrollTop = 0;
        }
      }
      const from = data.enterFrom;
      root.position.x = from.x + (hx - from.x) * enter;
      root.position.y = from.y + (hy - from.y) * enter;
      root.position.z = from.z + (hz - from.z) * enter;
      const hoverYaw = home.yaw + (Math.PI / 2 - 0.04 - home.yaw) * t;
      root.rotation.y = from.yaw + (hoverYaw - from.yaw) * enter;
      root.rotation.x = (1 - enter) * 0.1 + 0.02 * t;
      root.rotation.z = home.lean * (1 - t) * enter;
      const scale = (0.84 + 0.16 * enter) * (1 + t * 0.06);
      root.scale.setScalar(scale);
      if (data.shadow) data.shadow.material.opacity = (0.85 - t * 0.25) * enter;
    });

    renderer.render(scene, camera);
  }

  function onWheel(event) {
    if (!event.shiftKey) return;
    stage.scrollLeft += event.deltaY;
    event.preventDefault();
  }
  const onResize = () => size();
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerleave', onLeave);
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);
  host.addEventListener('focusin', onFocus);
  host.addEventListener('focusout', onLeave);
  stage.addEventListener('wheel', onWheel, { passive: false });
  const ro = new ResizeObserver(onResize);
  ro.observe(stage);
  size();
  frame = requestAnimationFrame(tick);

  const dispose = () => {
    alive = false;
    cancelAnimationFrame(frame);
    ro.disconnect();
    stage.removeEventListener('wheel', onWheel);
    renderer.domElement.removeEventListener('pointermove', onMove);
    renderer.domElement.removeEventListener('pointerleave', onLeave);
    renderer.domElement.removeEventListener('pointerdown', onDown);
    renderer.domElement.removeEventListener('pointerup', onUp);
    host.removeEventListener('focusin', onFocus);
    host.removeEventListener('focusout', onLeave);
    disposeObject(scene);
    shadowMap.dispose();
    renderer.dispose();
    renderer.domElement.remove();
    labels.forEach((el) => el.remove());
  };
  // a shelf built ahead of time stops drawing while it's out of sight, then picks up where it was,
  // with the books sliding in again
  let paused = false;
  dispose.pause = () => { if (paused || !alive) return; paused = true; cancelAnimationFrame(frame); };
  dispose.resume = () => {
    if (!paused || !alive) return;
    paused = false;
    if (!noEnter) {
      roots.forEach((root) => { root.userData.age = 0; root.userData.enter = reduce ? 1 : 0; });
      labels.forEach((el) => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
    }
    size();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  return dispose;
}
