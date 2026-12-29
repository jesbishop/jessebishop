import { gsap } from './vendor/gsap.js';

// where each tile sits, as shares of the width; made for wide videos
const arrangements = [
  [
    { x: .01, width: .56, offset: 0 },
    { x: .605, width: .385, offset: .05 },
    { x: .26, width: .53, offset: .035, afterFirst: true },
  ],
  [
    { x: .01, width: .475, offset: 0 },
    { x: .525, width: .465, offset: .06 },
    { x: .20, width: .48, offset: .08, afterFirst: true },
  ],
];

export function initGallery(section, page, photos, { icon, openVideo }) {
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

  // videos only load and play while they're on screen, and a paused one stays paused
  const inView = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
    const video = target.querySelector('video');
    if (!video) return; // it's open in the full screen view
    if (!isIntersecting) video.pause();
    else if (!motion.matches && !target.hasAttribute('data-user-paused')) video.play().catch(() => {});
  }), { root: page, threshold: .1 });

  tiles.forEach((tile) => {
    const video = tile.querySelector('video');
    const play = tile.querySelector('[data-video-play]');
    const expand = tile.querySelector('[data-video-expand]');
    const sync = () => {
      play.innerHTML = icon(video.paused ? 'play_arrow' : 'pause');
      play.title = video.paused ? 'Play' : 'Pause';
      play.setAttribute('aria-label', `${play.title} video`);
    };
    sync();
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    play.addEventListener('click', (event) => {
      event.stopPropagation();
      tile.toggleAttribute('data-user-paused', !video.paused);
      if (video.paused) video.play().catch(() => {}); else video.pause();
    });
    // the button, or anywhere else on the video, opens it large
    tile.addEventListener('click', (event) => {
      if (swapping || event.target.closest('.clip-links')) return;
      openVideo(video, tile, {
        links: tile.querySelector('.clip-links'),
        angle: () => Number(gsap.getProperty(tile, 'rotation')),
        onClose() { tile.toggleAttribute('data-user-paused', video.paused); expand.focus({ preventScroll: true }); },
      });
      if (!tile.hasAttribute('data-user-paused')) video.play().catch(() => {}); // opened before it had started
    });
    inView.observe(tile);
  });
}
