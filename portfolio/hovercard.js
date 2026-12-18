// Each preview opens beside its trigger and closes in place as the next one opens.
export function initHoverCard(area, selector, renderCover) {
  const card = document.createElement('div');
  card.id = 'hover-card';
  card.setAttribute('aria-hidden', 'true');
  document.body.append(card);

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let active = null;

  function hide() {
    if (!active) return;
    const { picture } = active;
    active = null;
    picture.querySelectorAll('video').forEach((video) => {
      video.pause();
      try { video.currentTime = 0; } catch { /* ignore seek errors */ }
    });
    picture.classList.remove('on');
    // a kept picture (a live page) stays in place, hidden, so it doesn't load again next time
    if (picture.dataset.keep) return;
    if (calm.matches) picture.remove();
    else setTimeout(() => picture.remove(), 160);
  }

  function position({ anchor, picture, above }, pointer) {
    const rect = anchor.getBoundingClientRect();
    const width = picture.offsetWidth, height = picture.offsetHeight;
    const x = pointer?.clientX ?? rect.left + rect.width / 2;
    const left = clamp(x - width / 2, 12, innerWidth - width - 12);
    const edge = above ? rect.top - height - 12 : rect.bottom + 12;
    const top = clamp(edge, 12, innerHeight - height - 12);
    const lean = (above ? 2 : -4) + clamp((x - rect.left) / rect.width - 0.5, -0.5, 0.5) * 10;
    picture.style.translate = `${left}px ${top}px`;
    picture.style.setProperty('--hc-tilt', `${calm.matches ? 0 : lean}deg`);
  }

  function show(row, pointer) {
    const title = row?.querySelector('[data-preview-anchor]');
    if (!row) {
      hide();
      return;
    }
    if (row === active?.row) return;
    hide();

    let picture = card.querySelector(`.hc-pic[data-keep="${row.dataset.keepPreview || ''}"]`);
    if (!row.dataset.keepPreview || !picture) {
      picture = document.createElement('div');
      picture.className = 'hc-pic';
      if (row.dataset.keepPreview) picture.dataset.keep = row.dataset.keepPreview;
      renderCover(picture, row);
      card.append(picture);
    }

    const anchor = title || row;
    const rect = anchor.getBoundingClientRect();
    const roomAbove = rect.top, roomBelow = innerHeight - rect.bottom;
    const required = picture.offsetHeight + 24;
    const preferAbove = Boolean(title);
    const preferredRoom = preferAbove ? roomAbove : roomBelow;
    const above = preferredRoom >= required ? preferAbove : roomAbove >= roomBelow;
    picture.classList.toggle('above', above);
    active = { row, anchor, picture, above, keyboard: !pointer };
    position(active, pointer);
    picture.classList.add('on');
    picture.querySelectorAll('video').forEach((video) => {
      video.muted = true;
      video.playsInline = true;
      video.play?.().catch(() => {});
    });
  }

  area.addEventListener('pointerover', (event) => {
    if (event.pointerType === 'touch') return;
    // logo-only hover: no overhead preview (Scobe / Caliper favicons)
    if (event.target.closest('.thumb.logo')) { hide(); return; }
    show(event.target.closest(selector), event);
  });
  area.addEventListener('pointermove', (event) => {
    if (!active || event.pointerType === 'touch') return;
    if (event.target.closest('.thumb.logo')) { hide(); return; }
    position(active, event);
  });
  area.addEventListener('pointerleave', hide);
  area.addEventListener('focusin', (event) => {
    if (event.target.matches(':focus-visible')) show(event.target.closest(selector));
  });
  area.addEventListener('focusout', hide);
  area.addEventListener('click', hide);
  area.addEventListener('scroll', () => {
    if (!active?.keyboard) { hide(); return; }
    const rect = active.anchor.getBoundingClientRect();
    active.picture.style.visibility = rect.bottom > 0 && rect.top < innerHeight ? '' : 'hidden';
    position(active);
  }, { passive: true });
  addEventListener('resize', hide);
  addEventListener('popstate', hide);
  addEventListener('keydown', (event) => { if (event.key === 'Escape') hide(); });
}
