// Interactive 3D bookshelf: click a book to pull it off, open the cover, then
// hand off to the portfolio page for that volume.
import * as THREE from 'three';
import { gsap } from './vendor/gsap.js';

const DEG = Math.PI / 180;

function makeLabelTexture(book, face) {
  const canvas = document.createElement('canvas');
  const spine = face === 'spine';
  canvas.width = spine ? 128 : 512;
  canvas.height = spine ? 512 : 768;
  const ctx = canvas.getContext('2d');
  const bg = face === 'page' ? book.page : spine ? book.spine : book.cover;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (face === 'page') {
    ctx.fillStyle = 'rgba(30, 24, 18, 0.16)';
    for (let y = 48; y < canvas.height - 40; y += 28) ctx.fillRect(56, y, canvas.width - 112, 3);
  } else if (spine) {
    ctx.fillStyle = book.accent || '#ffffff';
    ctx.translate(canvas.width * 0.55, canvas.height * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 42px "Inter", system-ui, sans-serif';
    const title = book.title.length > 22 ? `${book.title.slice(0, 20)}…` : book.title;
    ctx.fillText(title, 0, 0);
  } else {
    ctx.fillStyle = book.accent || '#ffffff';
    ctx.fillRect(36, 36, canvas.width - 72, 8);
    ctx.fillStyle = '#f7f4ef';
    ctx.font = '700 54px "Inter", system-ui, sans-serif';
    wrapText(ctx, book.title, 48, 140, canvas.width - 96, 64);
    ctx.font = '500 28px "Inter", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(247, 244, 239, 0.72)';
    ctx.fillText(book.author, 48, canvas.height - 96);
    ctx.font = '500 24px "Inter", system-ui, sans-serif';
    ctx.fillText(String(book.year), 48, canvas.height - 56);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let cursor = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cursor);
      line = word;
      cursor += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cursor);
}

function woodMaterial(color = '#6b4b32') {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.04 });
}

function buildShelf(width, depth, height, shelves = 2) {
  const group = new THREE.Group();
  const wood = woodMaterial('#6a4a31');
  const dark = woodMaterial('#4e3624');
  const thickness = 0.08;
  const sideGeo = new THREE.BoxGeometry(thickness, height, depth);
  const left = new THREE.Mesh(sideGeo, wood);
  left.position.set(-width / 2 + thickness / 2, height / 2, 0);
  const right = new THREE.Mesh(sideGeo, wood);
  right.position.set(width / 2 - thickness / 2, height / 2, 0);
  const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, thickness), dark);
  back.position.set(0, height / 2, -depth / 2 + thickness / 2);
  group.add(left, right, back);
  for (let i = 0; i <= shelves; i++) {
    const y = (i / shelves) * (height - thickness) + thickness / 2;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(width - thickness * 2, thickness, depth), wood);
    plank.position.set(0, y, 0);
    group.add(plank);
  }
  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

function buildBook(book, size) {
  const { w, h, d } = size;
  const root = new THREE.Group();
  const spineMap = makeLabelTexture(book, 'spine');
  const coverMap = makeLabelTexture(book, 'cover');
  const pageMap = makeLabelTexture(book, 'page');

  // Local space: X = thickness, Y = height, Z = depth.
  // Spine on -X, front cover on +Z (reading pose). On the shelf we yaw +90° so the spine faces the camera.
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
    new THREE.MeshStandardMaterial({ color: book.page, roughness: 0.95 }), // +x page edge
    new THREE.MeshStandardMaterial({ map: spineMap, roughness: 0.7 }), // -x spine
    new THREE.MeshStandardMaterial({ color: book.cover, roughness: 0.8 }), // +y
    new THREE.MeshStandardMaterial({ color: book.cover, roughness: 0.8 }), // -y
    new THREE.MeshStandardMaterial({ map: pageMap, roughness: 0.88 }), // +z under the hinged cover
    new THREE.MeshStandardMaterial({ color: book.cover, roughness: 0.75 }), // -z back
  ]);
  body.castShadow = true;
  body.receiveShadow = true;
  body.position.set(0, h / 2, 0);
  root.add(body);

  // Hinged front cover: thin board on +Z, pivots from the spine (-X) edge.
  const coverThickness = 0.016;
  const hinge = new THREE.Group();
  hinge.position.set(-w / 2, h / 2, d / 2);
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.98, h * 0.98, coverThickness),
    [
      new THREE.MeshStandardMaterial({ color: book.cover, roughness: 0.75 }), // +x
      new THREE.MeshStandardMaterial({ color: book.cover, roughness: 0.75 }), // -x
      new THREE.MeshStandardMaterial({ color: book.cover, roughness: 0.75 }), // +y
      new THREE.MeshStandardMaterial({ color: book.cover, roughness: 0.75 }), // -y
      new THREE.MeshStandardMaterial({ map: coverMap, roughness: 0.58 }), // +z outer
      new THREE.MeshStandardMaterial({ color: book.page, roughness: 0.9 }), // -z inner
    ],
  );
  cover.castShadow = true;
  cover.position.set(w / 2, 0, coverThickness / 2);
  hinge.add(cover);
  root.add(hinge);

  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(0.02, w * 0.55), h * 0.9, d * 0.88),
    new THREE.MeshStandardMaterial({ map: pageMap, roughness: 0.92 }),
  );
  pages.position.set(w * 0.05, h / 2, 0.01);
  root.add(pages);

  cover.userData.bookRoot = root;
  body.userData.bookRoot = root;
  pages.userData.bookRoot = root;
  root.userData = { book, body, hinge, cover, pages, size, home: null };
  return root;
}

function disposeObject(object) {
  object.traverse((node) => {
    if (node.geometry) node.geometry.dispose();
    const materials = Array.isArray(node.material) ? node.material : node.material ? [node.material] : [];
    for (const material of materials) {
      Object.values(material).forEach((value) => {
        if (value && value.isTexture) value.dispose();
      });
      material.dispose();
    }
  });
}

/**
 * Mount an interactive bookshelf into `host`.
 * @param {HTMLElement} host
 * @param {{ books: object[], onOpen: (book: object) => void }} options
 */
export function initBookshelf3D(host, { books, onOpen }) {
  const stage = host.querySelector('[data-shelf-stage]') || host;
  const width = Math.max(320, stage.clientWidth || 640);
  const height = Math.max(280, Math.round(width * 0.62));

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.domElement.className = 'shelf-canvas';
  renderer.domElement.setAttribute('aria-label', 'Interactive bookshelf');
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
  camera.position.set(0, 1.15, 4.2);
  camera.lookAt(0, 0.95, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a241c, 1.05));
  const key = new THREE.DirectionalLight(0xfff2dd, 1.35);
  key.position.set(2.4, 4.2, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xb8d4ff, 0.45);
  fill.position.set(-3, 2, 1.5);
  scene.add(fill);

  const shelfWidth = 3.4;
  const shelfDepth = 0.7;
  const shelfHeight = 1.55;
  const unit = buildShelf(shelfWidth, shelfDepth, shelfHeight, 2);
  scene.add(unit);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.22 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.001;
  floor.receiveShadow = true;
  scene.add(floor);

  const bookRoots = [];
  const rows = [
    { y: 0.12, items: books.slice(0, Math.ceil(books.length / 2)) },
    { y: 0.12 + (shelfHeight - 0.08) / 2, items: books.slice(Math.ceil(books.length / 2)) },
  ];

  for (const row of rows) {
    const count = row.items.length;
    if (!count) continue;
    // Local size: w = cover thickness, d = cover depth. After yaw +90° on the shelf,
    // local Z becomes the left/right span, so spacing must use `deep`, not `thickness`.
    const sizes = row.items.map((_, index) => ({
      thickness: 0.1 + (index % 3) * 0.018,
      tall: 0.52 + (index % 4) * 0.04,
      deep: 0.32 + (index % 2) * 0.02,
    }));
    const baseGap = 0.05;
    const packed = sizes.reduce((sum, size) => sum + size.deep, 0);
    const maxSpan = shelfWidth - 0.7;
    const gap = count < 2 ? 0 : Math.min(0.18, Math.max(baseGap, (maxSpan - packed) / (count - 1)));
    const rowWidth = packed + gap * Math.max(0, count - 1);
    let cursor = -rowWidth / 2;
    row.items.forEach((book, index) => {
      const { thickness, tall, deep } = sizes[index];
      const mesh = buildBook(book, { w: thickness, h: tall, d: deep });
      const x = cursor + deep / 2;
      cursor += deep + gap;
      mesh.position.set(x, row.y, 0.04);
      // Spine faces the camera while shelved.
      mesh.rotation.y = 90 * DEG;
      mesh.rotation.z = ((index % 5) - 2) * 0.7 * DEG;
      mesh.userData.home = {
        position: mesh.position.clone(),
        rotation: { x: mesh.rotation.x, y: mesh.rotation.y, z: mesh.rotation.z },
      };
      unit.add(mesh);
      bookRoots.push(mesh);
    });
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = null;
  let busy = false;
  let alive = true;
  let frame = 0;

  const setCursor = (value) => {
    renderer.domElement.style.cursor = value;
  };

  function pick(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(bookRoots, true);
    for (const hit of hits) {
      let node = hit.object;
      while (node) {
        if (node.userData?.book) return node;
        node = node.parent;
      }
    }
    return null;
  }

  function clearHover() {
    if (!hovered || busy) return;
    gsap.to(hovered.position, { z: hovered.userData.home.position.z, duration: 0.28, ease: 'power2.out' });
    hovered = null;
    setCursor('grab');
  }

  function openBook(root) {
    if (busy || !root) return;
    busy = true;
    setCursor('default');
    const { home, hinge, book } = root.userData;
    const others = bookRoots.filter((item) => item !== root);

    const timeline = gsap.timeline({
      onComplete: () => onOpen?.(book),
    });

    if (others.length) {
      timeline.to(
        others.map((item) => item.position),
        {
          z: (i) => others[i].userData.home.position.z - 0.05,
          duration: 0.35,
          ease: 'power2.out',
        },
        0,
      );
    }

    timeline.to(
      root.position,
      {
        x: 0,
        y: Math.max(0.55, home.position.y + 0.28),
        z: 1.35,
        duration: 0.6,
        ease: 'power3.inOut',
      },
      0,
    );

    // Turn from spine-out to cover-out, facing the camera.
    timeline.to(
      root.rotation,
      {
        x: -6 * DEG,
        y: 0,
        z: 0,
        duration: 0.6,
        ease: 'power3.inOut',
      },
      0,
    );

    timeline.to(
      hinge.rotation,
      {
        y: -125 * DEG,
        duration: 0.75,
        ease: 'power2.inOut',
      },
      0.4,
    );

    timeline.to(camera.position, { z: camera.position.z - 0.08, duration: 0.28, ease: 'power1.out' }, '+=0');
  }

  function onMove(event) {
    if (busy) return;
    const next = pick(event.clientX, event.clientY);
    if (next === hovered) return;
    if (hovered) clearHover();
    hovered = next;
    if (hovered) {
      setCursor('pointer');
      gsap.to(hovered.position, { z: hovered.userData.home.position.z + 0.14, duration: 0.28, ease: 'power2.out' });
    } else setCursor('grab');
  }

  function onClick(event) {
    if (busy) return;
    const root = pick(event.clientX, event.clientY);
    if (!root) return;
    event.preventDefault();
    openBook(root);
  }

  function resize() {
    const nextW = Math.max(320, stage.clientWidth || width);
    const nextH = Math.max(280, Math.round(nextW * 0.62));
    camera.aspect = nextW / nextH;
    camera.updateProjectionMatrix();
    renderer.setSize(nextW, nextH, false);
  }

  function tick() {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    renderer.render(scene, camera);
  }

  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('click', onClick);
  renderer.domElement.addEventListener('pointerleave', clearHover);
  const ro = new ResizeObserver(resize);
  ro.observe(stage);
  setCursor('grab');
  tick();

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    ro.disconnect();
    renderer.domElement.removeEventListener('pointermove', onMove);
    renderer.domElement.removeEventListener('click', onClick);
    renderer.domElement.removeEventListener('pointerleave', clearHover);
    bookRoots.forEach((root) => {
      gsap.killTweensOf(root.position);
      gsap.killTweensOf(root.rotation);
      gsap.killTweensOf(root.userData.hinge.rotation);
    });
    disposeObject(scene);
    renderer.dispose();
    renderer.domElement.remove();
  };
}
