import { gsap } from './vendor/gsap.js';
import { escapeClose } from './complab.js';

const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const arrangements = [
  [
    { x: .39, width: .25, offset: 0 },
    { x: .035, width: .56, offset: .055, afterFirst: true },
    { x: .64, width: .32, offset: -.08, afterFirst: true },
  ],
  [
    { x: .045, width: .33, offset: 0 },
    { x: .43, width: .53, offset: .07 },
    { x: .10, width: .25, offset: .085, afterFirst: true },
  ],
];

function tileGeometry(tile) {
  const bounds = tile.getBoundingClientRect();
  const scale = Number(gsap.getProperty(tile, 'scaleX'));
  return {
    bounds, scale,
    centerX: bounds.left + bounds.width / 2,
    centerY: bounds.top + bounds.height / 2,
    width: parseFloat(tile.style.width) * scale,
    height: parseFloat(tile.style.height) * scale,
    angle: Number(gsap.getProperty(tile, 'rotation')),
  };
}

export function initGallery(section, page, photos) {
  const grid = section.querySelector('.masonry-grid');
  const tiles = [...grid.children];
  const pool = tiles.map((tile, index) => ({ tile, photo: photos[index] }));
  const visibleCount = Math.min(5, Math.floor(pool.length / 2) || pool.length);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let order = [], previousWidth, swapping = false, mirror;

  function layout(width) {
    if (!width) return;
    previousWidth = width;
    let top = width * .04;
    for (let start = 0; start < order.length; start += 3) {
      const group = start / 3;
      const slots = arrangements[group % arrangements.length];
      const flip = Boolean(group % 2) === mirror;
      let firstHeight = 0, bottom = top;
      order.slice(start, start + slots.length).forEach(({ tile, photo, angle, drift }, index) => {
        const slot = slots[index];
        const tileWidth = width * slot.width;
        const height = tileWidth * photo.height / photo.width;
        if (index === 0) firstHeight = height;
        const x = (flip ? 1 - slot.x - slot.width : slot.x) + drift;
        const tilt = Math.abs(angle) * Math.PI / 180;
        const spill = height * Math.sin(tilt) / 2;
        const left = Math.max(spill, Math.min(x * width, width - tileWidth - spill));
        const y = top + width * slot.offset + (slot.afterFirst ? firstHeight : 0);
        Object.assign(tile.style, {
          width: `${tileWidth}px`, height: `${height}px`, left: `${left}px`, top: `${y}px`,
        });
        gsap.set(tile, { x: 0, y: 0, scale: 1, rotation: angle });
        bottom = Math.max(bottom, y + height + tileWidth * Math.sin(tilt) / 2);
      });
      top = bottom + width * .07;
    }
    grid.style.height = `${top}px`;
  }

  function shuffle(animate) {
    if (swapping) return;
    const available = pool.filter((entry) => !order.includes(entry));
    for (let i = available.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [available[i], available[j]] = [available[j], available[i]];
    }
    const next = (available.length ? available : pool).slice(0, visibleCount);
    const animated = animate && !motion.matches;
    const outgoing = order.map(({ tile }) => tile);

    function replace() {
      order = next;
      mirror = Math.random() < .5;
      pool.forEach((entry) => { entry.tile.hidden = !order.includes(entry); });
      order.forEach((entry, index) => {
        entry.angle = (2 + Math.random() * 3) * (index % 2 ? 1 : -1);
        entry.drift = (Math.random() - .5) * .025;
      });
      const incoming = order.map(({ tile }) => tile);
      grid.append(...incoming);
      layout(grid.clientWidth);
      gsap.set(outgoing, { clearProps: 'opacity' });
      if (!animated) return;
      gsap.fromTo(incoming, {
        x: (index) => index % 2 ? 24 : -24,
        y: 15, scale: .95, opacity: 0,
      }, {
        x: 0, y: 0, scale: 1, opacity: 1, duration: .4, stagger: .035,
        ease: 'power3.out',
        onComplete() { swapping = false; },
      });
    }

    if (!animated) { replace(); return; }
    swapping = true;
    gsap.to(outgoing, {
      x: (index) => index % 2 ? -16 : 16, opacity: 0, duration: .17,
      ease: 'power2.in', onComplete: replace,
    });
  }

  shuffle(false);
  section.querySelector('[data-shuffle-gallery]').addEventListener('click', () => shuffle(true));
  new ResizeObserver(() => {
    const width = grid.clientWidth;
    if (!width || width === previousWidth) return;
    layout(width);
  }).observe(grid);

  if (!motion.matches) {
    const revealThreshold = .15;
    tiles.forEach((tile) => tile.setAttribute('data-reveal-pending', ''));
    const reveal = new IntersectionObserver((entries) => {
      const entering = entries.filter((entry) => entry.intersectionRatio >= revealThreshold)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top
          || a.boundingClientRect.left - b.boundingClientRect.left);
      entering.forEach(({ target }, index) => {
        reveal.unobserve(target);
        target.removeAttribute('data-reveal-pending');
        if (!motion.matches) {
          gsap.from(target.firstElementChild, {
            opacity: 0, y: 30, scale: .96, filter: 'blur(9px)',
            duration: .65, delay: index * .065, ease: 'power3.out',
            clearProps: 'opacity,transform,filter',
          });
        }
      });
    }, { root: page, rootMargin: '0px 0px -28px 0px', threshold: revealThreshold });
    tiles.forEach((tile) => reveal.observe(tile));
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'gallery-lightbox';
  dialog.setAttribute('aria-label', 'Gallery photo');
  dialog.innerHTML = `
    <figure>
      <div class="gallery-photo-frame">
        <button type="button" class="icon-only gallery-close close-with-esc" aria-label="Close photo" aria-keyshortcuts="Escape" autofocus>${escapeClose}</button>
        <button type="button" class="gallery-prev" aria-label="Previous photo"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 4 6 8l4 4" /></svg></button>
        <img alt="">
        <button type="button" class="gallery-next" aria-label="Next photo"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4" /></svg></button>
      </div>
      <figcaption><a target="_blank" rel="noopener"></a></figcaption>
    </figure>`;
  document.body.append(dialog);
  const image = dialog.querySelector('img');
  const credit = dialog.querySelector('a');
  const caption = credit.parentElement;
  let index = 0;

  function show(next, { tile, direction = 0 } = {}) {
    if (dialog.hasAttribute('data-closing')) return;
    const origin = tile && !motion.matches ? tileGeometry(tile) : null;
    gsap.killTweensOf([image, caption]);
    gsap.set([image, caption], { clearProps: 'transform,opacity' });
    index = (next + order.length) % order.length;
    const { photo } = order[index];
    dialog.style.setProperty('--photo-width', `${photo.width}px`);
    dialog.style.setProperty('--photo-ratio', photo.width / photo.height);
    image.src = photo.src;
    image.alt = photo.alt || `Photo by ${photo.credit}`;
    credit.textContent = photo.credit;
    credit.href = photo.url;
    if (!dialog.open) {
      if (!motion.matches) gsap.set(dialog, { '--gallery-scrim': 0 });
      dialog.showModal();
      if (!motion.matches) {
        const dim = Number(getComputedStyle(dialog).getPropertyValue('--gallery-dim'));
        gsap.to(dialog, { '--gallery-scrim': dim, duration: .32, ease: 'power2.out' });
      }
    }
    if (motion.matches) return;

    const target = image.getBoundingClientRect();
    const from = origin && target.width && target.height ? {
      x: origin.centerX - target.left - target.width / 2,
      y: origin.centerY - target.top - target.height / 2,
      scale: origin.width / target.width,
      rotation: origin.angle,
      opacity: .85,
    } : { x: direction * 22, y: direction ? 0 : 18, scale: .96, opacity: 0 };
    gsap.fromTo(image, from, {
      x: 0, y: 0, scale: 1, rotation: 0, opacity: 1,
      duration: origin ? .48 : .28, ease: 'power3.out', clearProps: 'transform,opacity',
    });
    gsap.fromTo(caption, { opacity: 0, y: 5 }, {
      opacity: 1, y: 0, delay: origin ? .18 : .08, duration: .22,
      clearProps: 'transform,opacity',
    });
  }

  function close() {
    if (!dialog.open || dialog.hasAttribute('data-closing')) return;
    if (motion.matches) { dialog.close(); return; }

    dialog.setAttribute('data-closing', '');
    gsap.killTweensOf([dialog, image, caption]);
    const thumbnail = tileGeometry(order[index].tile);
    const current = image.getBoundingClientRect();
    const hasVisibleThumbnail = image.offsetWidth && overlaps(thumbnail.bounds, page.getBoundingClientRect());
    const target = hasVisibleThumbnail ? {
      x: thumbnail.centerX - current.left - current.width / 2 + Number(gsap.getProperty(image, 'x')),
      y: thumbnail.centerY - current.top - current.height / 2 + Number(gsap.getProperty(image, 'y')),
      scale: thumbnail.width / image.offsetWidth,
      rotation: thumbnail.angle,
      opacity: .65,
    } : { scale: .94, opacity: 0 };

    gsap.to(image, { ...target, duration: .36, ease: 'power2.inOut' });
    gsap.to(caption, { opacity: 0, duration: .16 });
    gsap.to(dialog, {
      '--gallery-scrim': 0, duration: .36, ease: 'power2.inOut',
      onComplete() {
        dialog.close();
        dialog.removeAttribute('data-closing');
        dialog.style.removeProperty('--gallery-scrim');
      },
    });
  }

  tiles.forEach((tile) => tile.addEventListener('click', () => {
    show(order.findIndex((entry) => entry.tile === tile), { tile });
  }));
  dialog.querySelector('.gallery-close').addEventListener('click', close);
  const step = (direction) => show(index + direction, { direction });
  dialog.querySelector('.gallery-prev').addEventListener('click', () => step(-1));
  dialog.querySelector('.gallery-next').addEventListener('click', () => step(1));
  dialog.addEventListener('click', (event) => {
    if (!event.target.closest('img, figcaption, button')) close();
  });
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
}
