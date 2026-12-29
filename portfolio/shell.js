// Portfolio shell: icon rail, full-page portfolio, and a resizable side drawer
// for the AI chat (stub), search and project pages. Plus light/dark theme.
import { profile, projects, gallery, pages, books, moreBooks, chatSuggestions } from './content.js?v=books3d98';
import { ask } from './chat.js';
import { initGlass } from './glass.js';
import { initSidebarPane } from './glasspop.js';
import { initHoverCard } from './hovercard.js?v=4';
import { hoverSound } from './hoversound.js';
import { mountSectionPill } from './sectionpill.js';
import { playIntro } from './intro.js';
import { initCardLab } from './cardlab.js';
import { initCrosshairLab } from './crosshair.js';
import { COMPONENTS, BUILDER, initBuilderLab, broadcastTheme, labs, pending, customThumb, customStage, escapeClose, store as labStore, ROBOT } from './complab.js';
import { renderBrowse, initBrowse, mountAgentPill } from './browse.js?v=4';
import { cardPreview, cardThumb } from './cardlab.js';
import { initMenus } from './menu.js';
import { crosshairPreview, crosshairThumb } from './crosshair.js';
import { initPopoutLab, popoutPreview, popoutThumb } from './popout.js';
import { initFlamingLab, flamingPreview, flamingThumb } from './flaming.js';
import { KIT, kitDef } from './kit/index.js';
import { initKitLab, kitPreview, kitThumb } from './kit/lab.js';
import { sidebarComposer, initSidebarComposer } from './composer.js';
import { gsap } from './vendor/gsap.js';
import { initGallery } from './gallery.js?v=6';
import { initColorPicker } from './colorpick.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (name, extra = '') => `<span class="msr ${extra}" aria-hidden="true">${name}</span>`;
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } },
};

// Social logos from Bootstrap Icons 1.11.3 (MIT): twitter-x, github, linkedin.
const BRANDS = {
  x: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M12.6.75h2.454l-5.36 6.142L16 15.25h-4.937l-3.867-5.07-4.425 5.07H.316l5.733-6.57L0 .75h5.063l3.495 4.633L12.601.75Zm-.86 13.028h1.36L4.323 2.145H2.865z"/></svg>',
  github: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>',
  linkedin: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M0 1.146C0 .513.526 0 1.175 0h13.65C15.474 0 16 .513 16 1.146v13.708c0 .633-.526 1.146-1.175 1.146H1.175C.526 16 0 15.487 0 14.854zm4.943 12.248V6.169H2.542v7.225zm-1.2-8.212c.837 0 1.358-.554 1.358-1.248-.015-.709-.52-1.248-1.342-1.248S2.4 3.226 2.4 3.934c0 .694.521 1.248 1.327 1.248zm4.908 8.212V9.359c0-.216.016-.432.08-.586.173-.431.568-.878 1.232-.878.869 0 1.216.662 1.216 1.634v3.865h2.401V9.25c0-2.22-1.184-3.252-2.764-3.252-1.274 0-1.845.7-2.165 1.193v.025h-.016l.016-.025V6.169h-2.4c.03.678 0 7.225 0 7.225z"/></svg>',
};

// ---------------------------------------------------------------------------
// Content renderers
// ---------------------------------------------------------------------------
// profile photo if one is set, otherwise initials
function avatarInner() {
  return profile.photo ? `<img src="${esc(profile.photo)}" alt="${esc(profile.name)}" draggable="false" />` : esc(profile.initials);
}
// a project's favicon when it has one, otherwise its coloured icon tile
function projThumb(p) {
  // Caliper: solid C. mark with the live app's flickering rainbow sweep on hover
  if (p.place === 'caliper' || /caliper/i.test(p.logo || '')) {
    return `<span class="thumb logo caliper-mark" aria-hidden="true"><span class="caliper-glyph"></span></span>`;
  }
  return p.logo ? `<span class="thumb logo"><img src="${esc(p.logo)}" alt="" draggable="false" /></span>` : thumb(p.tint, p.icon);
}
// the preview over a project row: `video`, then `image`,
// or until there is one, a cover made from its colours and logo
function projCover(p) {
  if (p.video) {
    return `<video class="hc-video" src="${esc(p.video)}"${p.poster ? ` poster="${esc(p.poster)}"` : ''} muted loop playsinline preload="metadata" disablepictureinpicture></video>`;
  }
  if (p.image) return `<img src="${esc(p.image)}" alt="" draggable="false" />`;
  return `<span class="hc-cover" style="--t1:${p.tint[0]};--t2:${p.tint[1]}">${p.logo ? `<img src="${esc(p.logo)}" alt="" draggable="false" />` : icon(p.icon)}<b>${esc(p.title)}</b></span>`;
}
function thumb(tint, ic, cls = '') {
  return `<span class="thumb ${cls}" style="--t1:${tint[0]};--t2:${tint[1]}">${icon(ic)}</span>`;
}
// a hyphenated word in the headline ("micro-interactions") never splits across lines
const keepHyphens = (text) => esc(text).replace(/\S+-\S+/g, '<span class="nowrap">$&</span>');
function renderIntro() {
  return `
  <section class="sec intro" data-sec="about">
    <h1 class="headline big"><span>${keepHyphens(profile.lead)}</span> <span class="muted">${keepHyphens(profile.rest)}</span></h1>
    <div class="cta-row" data-sec="contact">
      <a class="pill solid go-pill" href="mailto:${esc(profile.email)}" title="${esc(profile.email)}">Contact me${icon('arrow_outward', 'gh-go')}</a>
      ${profile.links.map((l) => `<a class="circle brand gh-link" data-brand="${esc(l.brand)}" href="${esc(l.url)}" target="_blank" rel="noopener" aria-label="${esc(l.label)}" title="${esc(l.label)}">${BRANDS[l.brand] || icon('link')}${icon('arrow_outward', 'gh-go')}</a>`).join('')}
    </div>
    <p class="email-line">${icon('alternate_email')}<span>${esc(profile.email)}</span></p>
  </section>`;
}
// a project in a list, on the homepage and under "More projects": text only
const projRow = (p, i) => `
        <li><a class="row link project-row" href="#/${slug(p)}" data-project="${i}">
          <span class="row-main">
            <span class="project-title-line"><b data-preview-anchor>${esc(p.title)}</b></span>
            <small>${esc(p.blurb)}</small>
          </span>
          ${icon('chevron_right', 'row-go')}
        </a></li>`;
function renderProjects() {
  return `
  <section class="sec" data-sec="projects">
    <header class="sec-head"><h2>Projects</h2>${profile.resume ? `<a class="pill ghost" data-act="download" href="${esc(profile.resume)}" download>${icon('download')}Download</a>` : ''}</header>
    <ul class="list project-list">${projects.map((p, i) => projRow(p, i)).join('')}
    </ul>
  </section>`;
}
// a project's links, facts and write-up
function projectBody(p) {
  return `
    <div class="pp-actions">
      ${p.wordmark ? `<a class="pill solid go-pill" ${p.url ? `href="${esc(p.url)}" target="_blank" rel="noopener"` : 'tabindex="0"'} aria-label="Visit ${esc(p.title)}">Visit${icon('arrow_outward', 'gh-go')}</a>`
        : p.url ? `<a class="pill solid go-pill" href="${esc(p.url)}" target="_blank" rel="noopener" aria-label="Visit ${esc(p.title)}">Visit${icon('arrow_outward', 'gh-go')}</a>` : ''}
      ${p.github ? `<a class="circle brand gh-link" href="${esc(p.github)}" target="_blank" rel="noopener" aria-label="${esc(p.title)} on GitHub" title="${esc(p.title)} on GitHub">${BRANDS.github}${icon('arrow_outward', 'gh-go')}</a>` : ''}
      ${p.years ? `<span class="pp-date">${esc(p.years)}</span>` : ''}
    </div>
    <div class="pp-about">${(p.about || [p.blurb]).map((t) => `<p>${esc(t)}</p>`).join('')}</div>
    ${projectStory(p)}`;
}

// Placeholder write-up for a project page: headed sections, with a loose pile of short clips in
// between. Hovering a clip lifts it and shows its caption in the margin to the right.
const STORY_CLIPS = [
  { src: 'portfolio/videos/placeholder-1.mp4', caption: 'Placeholder caption for the first clip. Say what it shows and why it matters.' },
  { src: 'portfolio/videos/placeholder-2.mp4', caption: 'A second clip. Swap in your own recording and a line about it.' },
  { src: 'portfolio/videos/placeholder-3.mp4', caption: 'Placeholder: the main screen, with a short note on how it came together.' },
  { src: 'portfolio/videos/placeholder-4.mp4', caption: 'One more clip, with a link or detail people might want to see.' },
];
function projectStory(p) {
  const para = (t) => `<p>${esc(t)}</p>`;
  const pile = (list) => `<div class="pp-collage" aria-label="Clips">${list.map((c, n) => `
      <figure class="pp-clip pp-clip-${n + 1}" tabindex="0" data-caption="${esc(c.caption)}">
        <video src="${esc(c.src)}" autoplay muted loop playsinline preload="metadata" disablepictureinpicture aria-hidden="true"></video>
      </figure>`).join('')}<p class="pp-collage-caption" aria-live="polite"></p></div>`;
  // a written-up project: the clip pile right after the intro, then its headed sections
  if (p.story) {
    return `
    <div class="pp-story">
      ${p.clips ? pile(p.clips) : ''}
      ${p.story.map((s) => s.clips ? pile(s.clips) : `${s.heading ? `<h3>${esc(s.heading)}</h3>` : ''}${(s.paragraphs || []).map(para).join('')}`).join('')}
    </div>`;
  }
  const clips = STORY_CLIPS.map((c, n) => `
      <figure class="pp-clip pp-clip-${n + 1}" tabindex="0" data-caption="${esc(c.caption)}">
        <video src="${esc(c.src)}" autoplay muted loop playsinline preload="metadata" disablepictureinpicture aria-hidden="true"></video>
      </figure>`).join('');
  return `
    <div class="pp-story">
      <h3>How it started</h3>
      ${para(`Placeholder text about where ${p.title} came from. Describe the problem you noticed, who had it, and what made you want to build something rather than live with it.`)}
      ${para('Add a second paragraph about the first version: what you tried, what was rough about it, and the moment it started to feel worth taking further.')}
      <div class="pp-collage" aria-label="Clips">${clips}<p class="pp-collage-caption" aria-live="polite"></p></div>
      <h3>How it works</h3>
      ${para('Placeholder text walking through the main idea. Keep it concrete: what someone does first, what they see, and what happens next.')}
      ${para('Use this paragraph for the details that make it different, like a clever shortcut, a design decision you are proud of, or a constraint that shaped the whole thing.')}
      ${para('A third paragraph can cover the parts that are still in progress and what you plan to add next.')}
      <h3>What I learned</h3>
      ${para('Placeholder text about what building this taught you, whether that is about the people using it, the tools, or the way you work.')}
      ${para('Finish with where it stands now and how people can try it, follow along, or get in touch.')}
    </div>`;
}
// Where an enlarged video sits: centred, and never wider than its own recording, so it stays sharp.
const ENLARGED_MAX = 800;
function enlargedBox(video) {
  const vw = innerWidth, vh = innerHeight, ar = (video.videoWidth || 16) / (video.videoHeight || 9);
  let w = Math.min(vw * 0.86, video.videoWidth || 640, ENLARGED_MAX), hgt = w / ar;
  if (hgt > vh * 0.82) { hgt = vh * 0.82; w = hgt * ar; }
  return { left: (vw - w) / 2, top: (vh - hgt) / 2, width: w, height: hgt };
}
// Lift a video out of the page into a large centred view (and back), the same way the hero video does.
// A tilted home passes its angle, so the video straightens as it grows and tilts back as it lands.
// `links` is a set of buttons to copy into the top left of the large view.
function liftVideo(video, home, { angle, links, onClose } = {}) {
  if (document.querySelector('.pp-video-stage')) return;
  const spotOf = () => {
    const b = home.getBoundingClientRect();
    if (!angle) return { left: b.left, top: b.top, width: b.width, height: b.height };
    const width = home.offsetWidth, height = home.offsetHeight;
    return { left: b.left + (b.width - width) / 2, top: b.top + (b.height - height) / 2, width, height, rotation: angle() };
  };
  const r = spotOf();
  const backdrop = document.createElement('div');
  backdrop.className = 'pp-video-backdrop';
  const stage = document.createElement('div');
  stage.className = 'pp-video-stage';
  const play = document.createElement('button');
  play.type = 'button';
  play.className = 'pp-video-btn';
  const sync = () => { play.innerHTML = icon(video.paused ? 'play_arrow' : 'pause'); play.setAttribute('aria-label', video.paused ? 'Play video' : 'Pause video'); };
  sync();
  video.addEventListener('play', sync); video.addEventListener('pause', sync);
  play.addEventListener('click', (e) => { e.stopPropagation(); video.paused ? video.play() : video.pause(); });
  const shrink = document.createElement('button');
  shrink.type = 'button';
  shrink.className = 'pp-video-btn';
  shrink.setAttribute('aria-label', 'Close enlarged video');
  shrink.innerHTML = icon('close_fullscreen');
  const bar = document.createElement('span');
  bar.className = 'pp-video-controls';
  bar.append(play, shrink);
  const spot = document.createComment('video');
  video.replaceWith(spot);
  stage.append(video, ...(links ? [links.cloneNode(true)] : []), bar);
  document.body.append(backdrop, stage);
  home.classList.add('is-lifted');
  gsap.set(stage, { ...r, borderRadius: 6 });
  const target = () => enlargedBox(video);
  gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out' });
  gsap.to(stage, { ...target(), rotation: 0, borderRadius: 18, duration: reduceMotion() ? 0 : 0.6, ease: 'expo.out' });
  let closing = false;
  const onResize = () => { if (!closing) gsap.set(stage, target()); };
  const unwire = () => {
    closing = true;
    removeEventListener('keydown', onKey);
    removeEventListener('resize', onResize);
    video.removeEventListener('play', sync); video.removeEventListener('pause', sync);
  };
  const finish = () => {
    spot.replaceWith(video);
    if (!onClose && video.paused) video.play().catch(() => {});
    stage.remove(); backdrop.remove();
    home.classList.remove('is-lifted');
    if (onClose) onClose(); else home.focus?.({ preventScroll: true });
  };
  // going to another page while it's open: put it straight back
  stage._putAway = () => { unwire(); gsap.killTweensOf([stage, backdrop]); finish(); };
  const close = () => {
    if (closing) return;
    unwire();
    gsap.to(backdrop, { opacity: 0, duration: 0.35, ease: 'power2.out' });
    gsap.to(stage, {
      ...spotOf(), borderRadius: 6,
      duration: reduceMotion() ? 0 : 0.5, ease: 'expo.inOut',
      onComplete: finish,
    });
  };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  addEventListener('keydown', onKey);
  addEventListener('resize', onResize);
  backdrop.addEventListener('click', close);
  shrink.addEventListener('click', (e) => { e.stopPropagation(); close(); });
  shrink.focus({ preventScroll: true });
}
function initStoryClips(root) {
  root.querySelectorAll('.pp-collage').forEach((pile) => {
    // fit the pile's height to its clips, so the text below sits right under them
    const fit = () => {
      const top = pile.getBoundingClientRect().top;
      const clips = [...pile.querySelectorAll('.pp-clip')];
      if (!clips.length || !pile.offsetWidth) return;
      pile.style.height = 'auto';
      const bottom = Math.max(...clips.map((c) => c.offsetTop + c.offsetHeight));
      pile.style.height = `${Math.ceil(bottom + 6)}px`;
    };
    fit();
    new ResizeObserver(fit).observe(pile.parentElement);
    const cap = pile.querySelector('.pp-collage-caption');
    let hideTimer = 0;
    const show = (fig) => {
      clearTimeout(hideTimer);
      const pr = pile.getBoundingClientRect(), r = fig.getBoundingClientRect();
      cap.textContent = fig.dataset.caption;
      cap.style.top = `${Math.max(0, r.top - pr.top + r.height / 2)}px`;
      cap.classList.add('on');
      pile.querySelectorAll('.pp-clip').forEach((f) => f.classList.toggle('is-up', f === fig));
    };
    const hide = () => {
      hideTimer = setTimeout(() => {
        cap.classList.remove('on');
        pile.querySelectorAll('.pp-clip').forEach((f) => f.classList.remove('is-up'));
      }, 80);
    };
    pile.querySelectorAll('.pp-clip').forEach((fig) => {
      fig.addEventListener('pointerenter', () => show(fig));
      fig.addEventListener('focus', () => show(fig));
      fig.addEventListener('pointerleave', hide);
      fig.addEventListener('blur', hide);
      // click (or Enter) opens the clip large, like the video at the top
      const open = () => { const v = fig.querySelector('video'); if (v) { hide(); liftVideo(v, fig); } };
      fig.addEventListener('click', open);
      fig.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
  });
}
// Hero: the project's video or picture; its logo/mark only when it has neither.
function projHero(p) {
  const mark = p.video || p.image ? '' : p.logo
    ? `<img class="pp-hero-logo" src="${esc(p.logo)}" alt="" draggable="false" />`
    : `<span class="pp-hero-mark" style="--t1:${p.tint[0]};--t2:${p.tint[1]}">${icon(p.icon)}</span>`;
  // a project video, when there is one, plays in the frame in place of the still image
  const shot = p.video
    ? `<video class="pp-hero-shot" src="${esc(p.video)}"${p.poster ? ` poster="${esc(p.poster)}"` : ''} autoplay muted loop playsinline preload="auto" disablepictureinpicture controlslist="nopictureinpicture nodownload" aria-label="${esc(p.title)} demo video"></video>`
    : p.image
    ? `<img class="pp-hero-shot" src="${esc(p.image)}" alt="${esc(p.title)}" draggable="false" />`
    : '';
  const controls = p.video ? `<span class="pp-video-controls">
    <button type="button" class="pp-video-btn" data-video-play aria-label="Pause video" title="Pause">${icon('pause')}</button>
    <button type="button" class="pp-video-btn" data-video-expand aria-label="Enlarge video" title="Enlarge">${icon('open_in_full')}</button>
  </span>` : '';
  return `<figure class="pp-hero${p.image || p.video ? ' has-shot' : ''}${p.video ? ' has-video' : ''}"${p.videoRatio ? ` style="aspect-ratio:${p.videoRatio}"` : ''}><span class="pp-hero-media">${mark}${shot}${p.videoIcon ? `<img class="pp-video-icon" src="${esc(p.videoIcon)}" alt="" draggable="false" />` : ''}${controls}</span></figure>`;
}
// A project's hero video: play/pause, and an enlarged view that grows out of the frame.
function initHeroVideo(root) {
  const media = root.querySelector('.pp-hero.has-video .pp-hero-media');
  const video = media?.querySelector('video');
  if (!video) return;
  const playBtn = media.querySelector('[data-video-play]');
  const expandBtn = media.querySelector('[data-video-expand]');
  const syncPlay = () => {
    const playing = !video.paused;
    playBtn.innerHTML = icon(playing ? 'pause' : 'play_arrow');
    playBtn.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
    playBtn.title = playing ? 'Pause' : 'Play';
  };
  video.addEventListener('play', syncPlay);
  video.addEventListener('pause', syncPlay);
  playBtn.addEventListener('click', (e) => { e.stopPropagation(); video.paused ? video.play() : video.pause(); });

  let open = null;
  const target = () => enlargedBox(video);
  const close = () => {
    if (!open || open.closing) return;
    open.closing = true;
    const { stage, backdrop, onKey } = open;
    removeEventListener('keydown', onKey);
    const r = media.getBoundingClientRect();
    gsap.to(backdrop, { opacity: 0, duration: 0.35, ease: 'power2.out' });
    gsap.to(stage, {
      left: r.left, top: r.top, width: r.width, height: r.height, borderRadius: 16,
      duration: reduceMotion() ? 0 : 0.5, ease: 'expo.inOut',
      onComplete() {
        media.insertBefore(video, media.querySelector('.pp-video-controls'));
        media.append(media.querySelector('.pp-video-controls'));
        video.style.opacity = '';
        stage.remove(); backdrop.remove();
        media.classList.remove('is-lifted');
        expandBtn.focus({ preventScroll: true });
        open = null;
      },
    });
  };
  const expand = () => {
    if (open) return close();
    const r = media.getBoundingClientRect();
    const backdrop = document.createElement('div');
    backdrop.className = 'pp-video-backdrop';
    const stage = document.createElement('div');
    stage.className = 'pp-video-stage';
    const shrink = document.createElement('button');
    shrink.type = 'button';
    shrink.className = 'pp-video-btn pp-video-close';
    shrink.setAttribute('aria-label', 'Close enlarged video');
    shrink.title = 'Close';
    shrink.innerHTML = icon('close_fullscreen');
    const play2 = document.createElement('button');
    play2.type = 'button';
    play2.className = 'pp-video-btn';
    const sync2 = () => { play2.innerHTML = icon(video.paused ? 'play_arrow' : 'pause'); play2.setAttribute('aria-label', video.paused ? 'Play video' : 'Pause video'); };
    sync2();
    video.addEventListener('play', sync2); video.addEventListener('pause', sync2);
    play2.addEventListener('click', (e) => { e.stopPropagation(); video.paused ? video.play() : video.pause(); });
    shrink.addEventListener('click', (e) => { e.stopPropagation(); close(); });
    const bar = document.createElement('span');
    bar.className = 'pp-video-controls';
    bar.append(play2, shrink);
    stage.append(video, bar);
    document.body.append(backdrop, stage);
    media.classList.add('is-lifted');
    Object.assign(stage.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    const t = target();
    gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power2.out' });
    gsap.to(stage, { ...t, borderRadius: 18, duration: reduceMotion() ? 0 : 0.6, ease: 'expo.out' });
    backdrop.addEventListener('click', close);
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    addEventListener('keydown', onKey);
    open = { stage, backdrop, onKey };
    shrink.focus({ preventScroll: true });
  };
  expandBtn.addEventListener('click', (e) => { e.stopPropagation(); expand(); });
  addEventListener('resize', () => { if (open && !open.closing) gsap.set(open.stage, target()); });
  // leaving the page while enlarged: put everything away
  root._closeHeroVideo = () => { if (open) { open.stage.remove(); open.backdrop.remove(); open = null; } };
}
// Project page: current project, then the other projects listed at the bottom.
function renderProjectPage(i) {
  const p = projects[i];
  const others = projects.map((q, j) => (j === i ? '' : projRow(q, j))).join('');
  return `
  <section class="sec intro" data-sec="about">
    ${projHero(p)}
    <h1 class="headline big pp-title"><span>${esc(p.title)}.</span> <span class="muted">${esc(p.blurb)}</span></h1>
    ${p.meta ? `<p class="pp-meta">${esc(p.meta)}</p>` : ''}
    ${projectBody(p)}
  </section>
  ${others ? `<section class="sec" data-sec="projects"><header class="sec-head"><h2>More projects</h2></header><ul class="list project-list">${others}</ul></section>` : ''}
  ${renderFooter()}`;
}
// A gallery video's View Project and X buttons: links once the clip has a `project` / `x` address
// in content.js, plain buttons that do nothing until then.
function clipLink(url, className, label, inner) {
  const page = projects.findIndex((p) => url === `#/${slug(p)}`); // one of this site's project pages
  return url
    ? `<a class="pp-video-btn ${className}" href="${esc(url)}"${/^https?:/.test(url) ? ' target="_blank" rel="noopener"' : ''}${page >= 0 ? ` data-project="${page}"` : ''} aria-label="${esc(label)}">${inner}</a>`
    : `<button type="button" class="pp-video-btn ${className}" aria-label="${esc(label)}">${inner}</button>`;
}
function renderGallery() {
  if (!gallery.length) return '';
  return `
  <section class="home-gallery" aria-labelledby="gallery-heading">
    <header class="sec-head">
      <h2 id="gallery-heading">Random Gallery</h2>
      <button type="button" class="pill ghost" data-shuffle-gallery>${icon('shuffle')}Random</button>
    </header>
    <div class="masonry-grid">
      ${gallery.map((clip) => `
        <div class="masonry-photo" role="group" aria-label="${esc(clip.label)}">
          <span class="masonry-media">
            <video src="${esc(clip.src)}" poster="${esc(clip.poster)}" muted loop playsinline preload="none" disablepictureinpicture aria-label="${esc(clip.label)}"></video>
            <span class="pp-video-controls clip-links">
              ${clipLink(clip.project, 'clip-project', `View project: ${clip.label}`, 'View Project')}
              ${clipLink(clip.x, 'clip-x', `${clip.label} on X`, BRANDS.x)}
            </span>
            <span class="pp-video-controls">
              <button type="button" class="pp-video-btn" data-video-play aria-label="Play video" title="Play">${icon('play_arrow')}</button>
              <button type="button" class="pp-video-btn" data-video-expand aria-label="Enlarge video" title="Enlarge">${icon('open_in_full')}</button>
            </span>
          </span>
        </div>`).join('')}
    </div>
  </section>`;
}
// Component cards are flat grey tiles in a two-column wall: the live component fills the tile and
// two small labels sit in its top corners. Each component has its own shape, so the columns stagger.
const TILE_RATIO = { 'holo-card': '4 / 5', crosshair: '4 / 3', 'radial-pop-out': '1 / 1', 'flaming-dollar': '4 / 3', ...Object.fromEntries(KIT.map((d) => [d.id, d.ratio || '4 / 3'])) };
function componentTile(c, tag = 'a') {
  const attrs = tag === 'a' ? `href="#/components/${esc(c.id)}"` : 'tabindex="0" role="link"';
  return `<${tag} class="comp-card comp-tile" ${attrs} data-component="${esc(c.id)}" aria-label="Open ${esc(c.name)}" style="--tile-ratio:${TILE_RATIO[c.id] || '1 / 1'}">
    <div class="cc-stage" data-preview="${esc(c.id)}"></div>
    <span class="tile-label tl" aria-hidden="true">${esc(c.name)}</span>
    <span class="tile-label tr" aria-hidden="true">${esc(c.category)}</span>
  </${tag}>`;
}

function renderCardLab() {
  return `<section class="sec comps" data-sec="cards" aria-labelledby="home-components-heading">
    <header class="sec-head home-components-head" data-keep-preview="library">
      <h2 id="home-components-heading" aria-description="${COMPONENTS.length} demos">Cool React Components<span class="home-components-count" aria-hidden="true">${COMPONENTS.length}</span></h2>
      <a class="home-components-all" href="#/components" data-component="components" aria-label="View all Cool React Components"><span>View all</span>${icon('arrow_forward')}</a>
    </header>
    <div class="comp-grid">${COMPONENTS.slice().sort((a, b) => (b.added || '').localeCompare(a.added || '')).map((c) => componentTile(c)).join('')}</div>
  </section>`;
}

const compCardHTML = (c) => componentTile(c, 'article');
function renderFooter() {
  return ''; // no footer on the site
  // eslint-disable-next-line no-unreachable
  return `
  <footer class="sec foot">
    <div><h3>Pages</h3>${pages.map((p) => `<button class="foot-link" data-goto="${p.view}">${esc(p.label)}</button>`).join('')}</div>
    <div><h3>Elsewhere</h3>${profile.links.map((l) => `<a class="foot-link" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')}</div>
  </footer>`;
}
function renderHomeShelf() {
  return `<section class="sec home-shelf" aria-labelledby="home-shelf-heading">
    <header class="sec-head home-components-head">
      <h2 id="home-shelf-heading">Bookshelf<span class="home-components-count" aria-hidden="true">${books.length}</span></h2>
    </header>
    <div class="home-shelf-stage" data-shelf-stage></div>
  </section>`;
}
const allSections = () => renderIntro() + renderProjects() + renderHomeShelf() + renderCardLab() + renderGallery() + renderFooter();

// ---------------------------------------------------------------------------
// Layout skeleton
// ---------------------------------------------------------------------------
const COMPONENTS_MARK = `<svg class="rail-mark rail-comps" viewBox="0 0 24 24" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
      <rect class="rail-comps-a" x="3.5" y="3.5" width="7" height="7" rx="2" />
      <circle class="rail-comps-b" cx="17" cy="7" r="3.5" />
      <path class="rail-comps-c" d="M7 13.4 10.4 15.35v3.3L7 20.6 3.6 18.65v-3.3Z" />
      <path class="rail-comps-d" d="M17 13.5 20.5 20.5h-7Z" />
    </g>
  </svg>`;

// closed book in the rail; the front cover flips open on hover and closes on leave
const BOOK_MARK = `<svg class="rail-mark rail-book" viewBox="0 0 24 24" aria-hidden="true">
    <g stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
      <path class="rail-book-back" fill="none" d="M5.5 4.25h11.2a1.75 1.75 0 0 1 1.75 1.75v12a1.75 1.75 0 0 1-1.75 1.75H5.5A1.75 1.75 0 0 1 3.75 18V6A1.75 1.75 0 0 1 5.5 4.25z" />
      <path class="rail-book-lines" fill="none" d="M8.1 8.1h6.8M8.1 11h5.4M8.1 14h6.2" />
      <g class="rail-book-front">
        <path class="rail-book-face" d="M5.5 4.25h11.2a1.75 1.75 0 0 1 1.75 1.75v12a1.75 1.75 0 0 1-1.75 1.75H5.5A1.75 1.75 0 0 1 3.75 18V6A1.75 1.75 0 0 1 5.5 4.25z" />
        <path class="rail-book-spine" fill="none" d="M8.35 4.25v15.5" />
      </g>
    </g>
  </svg>`;

// magnifying glass that leans in and “looks” on hover
const SEARCH_MARK = `<svg class="rail-mark rail-search" viewBox="0 0 24 24" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
      <circle class="rail-search-lens" cx="10.5" cy="10.5" r="5.75" />
      <path class="rail-search-handle" d="m15.2 15.2 4.3 4.3" />
    </g>
  </svg>`;

const railTop = [
  { id: 'about', icon: null, tip: profile.name },
  { id: 'projects', icon: 'deployed_code', tip: 'Projects' },
  { id: 'components', tip: 'Cool React Components', markup: COMPONENTS_MARK },
  { id: 'chat', markup: ROBOT, tip: 'jesseGPT' },
  { id: 'search', tip: 'Search', markup: SEARCH_MARK },
];

function buildShell() {
  const rail = document.createElement('nav');
  rail.id = 'rail';
  rail.setAttribute('aria-label', 'Portfolio');
  rail.innerHTML = `
    <div class="rail-group">
      ${railTop.map((b) => `<button class="rail-btn" data-nav="${b.id}" data-tip="${esc(b.tip)}" aria-label="${esc(b.tip)}">
        ${b.markup ?? (b.icon ? icon(b.icon) : `<span class="avatar">${avatarInner()}</span>`)}</button>`).join('')}
    </div>
    <div class="rail-group">
      <button class="rail-btn" id="theme-btn" data-tip="Switch appearance" aria-label="Switch appearance"><span class="rail-theme">${icon('dark_mode')}</span></button>
    </div>`;

  const page = document.createElement('main');
  page.id = 'fullpage';
  // the home page, and a slot for whichever project is open as a page
  page.innerHTML = `<div class="page-col home">${allSections()}</div><div class="page-col project-page" hidden></div>`;

  document.body.prepend(rail, page);
  // the mouse is anywhere on the page's scrollbar: it grows and shows its arrows (see shell.css)
  page.addEventListener('pointermove', (e) => page.classList.toggle('bar-hover', e.pointerType === 'mouse' && e.clientX >= page.getBoundingClientRect().left + page.clientWidth));
  page.addEventListener('pointerleave', () => page.classList.remove('bar-hover'));
  agentPill = mountAgentPill();
  initGlass();
  const gallerySection = $('.home-gallery', page);
  if (gallerySection) initGallery(gallerySection, page, gallery, { icon, openVideo: liftVideo });
  hoverCard = initHoverCard(page, '.list [data-project], .home-components-head[data-keep-preview]', (picture, trigger) => {
    if (trigger.hasAttribute('data-project')) {
      const p = projects[trigger.dataset.project];
      if (p.video) picture.style.setProperty('--ar', p.videoRatio || '16 / 9');
      picture.innerHTML = projCover(p);
      return;
    }
    // the real component library, live, shrunk down to fit the card
    picture.classList.add('hc-live');
    picture.innerHTML = '<iframe class="hc-page" src="./?preview=1#/components" tabindex="-1" aria-hidden="true" loading="eager"></iframe>';
    const fit = () => { const f = picture.querySelector('.hc-page'); if (f && picture.offsetWidth) f.style.transform = `scale(${picture.offsetWidth / 1440})`; };
    requestAnimationFrame(fit);
    addEventListener('resize', fit);
  });
  initHomeLabs();
  mountHomeShelf();

  // Chat panes slide in beside the rail.
  const chatPane = (id, label, h, content) => {
    const el = document.createElement('section');
    el.className = 'glass-pop';
    el.dataset.pane = id;
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', label);
    el.innerHTML = `
      <div class="pop-inner ${id}">
        <header class="pop-head">${h}<b id="${id}-title">${esc(label)}</b>
          <button type="button" class="icon-only close-with-esc panel-close" data-close aria-label="Close" aria-keyshortcuts="Escape">${escapeClose}</button></header>
        ${content}
      </div>`;
    document.body.append(el);
    const pop = initSidebarPane(el, {
      onOpen() {
        document.documentElement.classList.add(`pop-open-${id}`);
        for (const [k, other] of Object.entries(pops)) if (k !== id) other.close();
        if (id === 'chat') renderChatIntro();
        if (id === 'comp') animateInlineComposer(false);
        setTimeout(() => {
          const active = document.activeElement;
          if (pops[id].isOpen() && !el.contains(active) && !active.closest?.('.composer-picker')) {
            $(`#${id}-text`)?.focus({ preventScroll: true });
          }
        }, 350);
      },
      onClose() {
        const restoreFocus = el.contains(document.activeElement);
        chatComposers[id]?.close();
        document.documentElement.classList.remove(`pop-open-${id}`);
        if ($('.rail-btn.active')?.dataset.nav === 'chat') setActive(beforePop);
        if (id === 'comp' && inlineComposer) {
          inlineComposer.controller.setDraft(chatComposers.comp.getDraft());
          animateInlineComposer(true, restoreFocus);
        } else if (restoreFocus) rail.querySelector('[data-nav="chat"]')?.focus({ preventScroll: true });
      },
    });
    el.querySelector('[data-close]').addEventListener('click', () => pop.close());
    pops[id] = pop;
  };
  chatPane('chat', 'jesseGPT', `<span class="msg-ava">${ROBOT}</span>`, `
    <div class="chat-log" id="chat-log" aria-live="polite"></div>
    <div class="chat-suggest" id="chat-suggest">
      ${chatSuggestions.map((s) => `<button type="button" class="s-chip" data-ask="${esc(s)}">${icon('subdirectory_arrow_right')}<span>${esc(s)}</span></button>`).join('')}
    </div>
    ${sidebarComposer('chat', 'Ask anything about my work…')}`);
  const preview = (stage, id) => renderComponentPreview(stage, id, 30);
  chatComposers.chat = initSidebarComposer($('#chat-form'), {
    components: COMPONENTS, recent: recentComponents, preview, onBuild: openBuilder, targetOnly: true,
    onSubmit(text, context) {
      const [id] = context.components;
      if (id) return submitComponent(id, text, { ...context, components: [] });
      if (context.images.length || context.code.length) return 'Choose a component to use these attachments.';
      sendChat(text);
    },
  });
  mountSearchDialog(rail);
  // The conversation for whichever component is open.
  chatPane('comp', 'Component', `<span class="msg-ava">${ROBOT}</span>`, `
    <div class="chat-log" id="comp-log" aria-live="polite"></div>
    ${sidebarComposer('comp', 'Ask for changes')}`);
  chatComposers.comp = initSidebarComposer($('#comp-form'), {
    components: COMPONENTS, recent: recentComponents, preview, onBuild: openBuilder,
    onSubmit: (text, context) => submitComponent(compId, text, context),
  });
  // while someone types in a chat, the bots look over at what they're writing
  let typingTimer;
  document.addEventListener('input', (e) => {
    if (!e.target.closest?.('.glass-pop textarea, .glass-pop input')) return;
    document.documentElement.classList.add('bot-watching');
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => document.documentElement.classList.remove('bot-watching'), 1400);
  });
  $('#comp-log').addEventListener('click', onCompAction);
  document.addEventListener('comp-chat', onCompChat);
}

// ---- pages: home, or a project as a page of its own (#/calliper) ----------------
const slug = (p) => p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const projectFromHash = () => {
  const i = projects.findIndex((p) => `#/${slug(p)}` === location.hash);
  if (i >= 0) return i;
  if (location.hash === '#/components') return 'components'; // the page that lists every component
  if (location.hash === '#/bookshelf') return 'bookshelf';
  const bookMatch = location.hash.match(/^#\/bookshelf\/([^/]+)$/);
  if (bookMatch) {
    const found = books.find((b) => bookSlug(b) === bookMatch[1]);
    if (found) return bookPageId(found);
  }
  // a component page (#/components/holo-card) is named by its id
  return [...COMPONENTS, BUILDER].find((c) => `#/components/${c.id}` === location.hash)?.id ?? null;
};

const bookSlug = (b) => b.slug || b.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const bookPageId = (b) => `book:${bookSlug(b)}`;
const isBookPage = (i) => typeof i === 'string' && i.startsWith('book:');
const bookFromPage = (i) => (isBookPage(i) ? books.find((b) => bookPageId(b) === i) : null);

let disposeBookshelf = null;
let bookshelfMount = 0;
// the shelf is built once, ahead of time, and kept: opening the page just shows it
let readyShelf = null; // { section, control }
let shelfBuilding = null;

function tearDownBookshelf() {
  bookshelfMount += 1;
  if (readyShelf) { readyShelf.control.pause?.(); park(readyShelf.section); }
  disposeBookshelf = null;
}
// an invisible spot the size of the page, where the shelf is built and waits
function park(section) {
  let lot = document.getElementById('shelf-park');
  if (!lot) {
    lot = document.createElement('div');
    lot.id = 'shelf-park';
    lot.setAttribute('aria-hidden', 'true');
    lot.inert = true;
    lot.style.cssText = 'position:fixed;top:0;right:0;width:calc(100vw - var(--rail-w, 0px));height:100vh;opacity:0;pointer-events:none;z-index:-1;overflow:hidden';
    document.body.append(lot);
  }
  lot.append(section);
}
function buildShelf() {
  shelfBuilding ??= (async () => {
    const { initBookshelf3D } = await import('./bookshelf3d.js?v=books3d71');
    const wrap = document.createElement('div');
    wrap.innerHTML = renderBookshelf();
    const section = wrap.firstElementChild;
    park(section);
    const control = initBookshelf3D(section, {
      books,
      slugOf: bookSlug,
      onOpen: (book, from) => {
        pendingBookMorph = from || null;
        showPage(bookPageId(book));
      },
    });
    readyShelf = { section, control };
    return readyShelf;
  })();
  return shelfBuilding;
}

// build the shelf while the browser is idle, then let it rest out of sight until it's opened
// (not inside the "View all" hover preview, which only shows the component library)
if (false) (window.requestIdleCallback || setTimeout)(() => { // the bookshelf lives only on the homepage now
  buildShelf().then((shelf) => {
    // give it a moment to draw once (shaders and textures get ready), then pause
    setTimeout(() => { if (shelf.section.parentElement?.id === 'shelf-park') shelf.control.pause?.(); }, 2500);
  }).catch(() => {});
}, { timeout: 2500 });

// the homepage's smaller shelf: built when it nears the screen, paused while out of sight
function mountHomeShelf() {
  const section = document.querySelector('.home-shelf');
  if (!section || /[?&]preview=1\b/.test(location.search)) return;
  let control = null, visible = false;
  const bookTick = hoverSound('portfolio/sounds/book-tick.wav');
  // built straight away (not when scrolled to), so the books are already standing when you reach them
  let tries = 0, building = false, retry = 0;
  const stage = section.querySelector('[data-shelf-stage]');
  // Without 3D (switched off, or the browser has blocked it after a graphics hiccup) the books are
  // shown as their covers, which open the same book pages.
  const showCovers = () => {
    if (stage.querySelector('.shelf-covers')) return;
    stage.removeAttribute('style'); // sizes left over from a 3D shelf that was lost
    stage.innerHTML = `<div class="shelf-covers">${books.map((b) => `<a class="shelf-cover" href="#/bookshelf/${esc(bookSlug(b))}" data-book="${esc(bookSlug(b))}" aria-label="${esc(b.title)} by ${esc(b.author)}" title="${esc(b.title)}"><img src="${esc(b.coverArt)}" alt="" draggable="false" /></a>`).join('')}</div>`;
  };
  // (Re)build the 3D shelf. The browser can drop a page's 3D drawing surface when too many are open
  // (other WebGL components) or after a GPU hiccup; the shelf then goes blank, so rebuild it.
  const build = () => { if (building || control) return; building = true; clearTimeout(retry); return import('./bookshelf3d.js?v=books3d71').then(({ initBookshelf3D }) => {
        control = initBookshelf3D(section, {
          books, slugOf: bookSlug, onHover: bookTick, bookPx: 1, fillWidth: true, flush: true, noEnter: true, groupLabels: false,
          // the canvas reaches past the column as far as the page allows, so a pulled-out book isn't cut off
          bleed: (stage) => {
            const fpEl = $('#fullpage'), fp = fpEl.getBoundingClientRect(), col = section.getBoundingClientRect();
            const right = fp.left + fpEl.clientWidth; // inside the scrollbar
            const b = Math.round(Math.max(0, Math.min(240, col.left - fp.left - 4, right - col.right - 4)));
            stage.style.marginInline = `${-b}px`;
            stage.style.setProperty('--bleed', `${b}px`);
            return b;
          },
          // stop drawing the 3D shelf right away so the cover's flight gets every frame
          onOpen: (book, from) => { control?.pause?.(); pendingBookMorph = from || null; showPage(bookPageId(book)); },
        });
        building = false;
        tries = 0;
        stage.querySelector('.shelf-covers')?.remove(); // 3D is back
        section.hidden = false;
        const canvas = section.querySelector('canvas.shelf-canvas');
        canvas?.addEventListener('webglcontextlost', (ev) => {
          ev.preventDefault();
          const old = control; control = null;
          setTimeout(() => { try { old?.(); } catch {} build(); }, 400);
        }, { once: true });
        // let it draw for a moment (shaders and covers get ready), then rest until it's on screen
        setTimeout(() => { if (!visible) control?.pause?.(); }, 2500);
      }).catch((err) => {
        building = false;
        console.warn('shelf', err);
        showCovers();
        // 3D may only be away briefly: try a few more times, and again when the tab is next opened
        if (++tries <= 3) retry = setTimeout(build, 1500 * tries);
      }); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !control && tries > 3) build(); });
  build();
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!control) return;
    if (visible) control.resume?.(); else control.pause?.();
  }, { rootMargin: '200px 0px' }).observe(section);
}

async function mountBookshelf(host) {
  tearDownBookshelf();
  if (!host) return;
  const token = bookshelfMount;
  const shelf = await buildShelf();
  if (token !== bookshelfMount || !host.isConnected) return;
  host.replaceWith(shelf.section);
  shelf.section.inert = false;
  shelf.control.resume?.();
  disposeBookshelf = shelf.control;
}

function bookSpine(book) {
  const ink = book.ink || book.accent || '#fff';
  const spineFace = book.spineArt
    ? `<img class="spine-art" src="${esc(book.spineArt)}" alt="" draggable="false" />`
    : `<span class="spine-title">${esc(book.title)}</span><span class="spine-author">${esc(book.author.split('&')[0].trim().split(' ').pop())}</span>`;
  return `<a class="spine-book" href="#/bookshelf/${esc(bookSlug(book))}" data-book="${esc(bookSlug(book))}" style="--spine:${esc(book.spine)};--spine-ink:${esc(ink)};--spine-accent:${esc(book.accent || ink)}" aria-label="${esc(book.title)} by ${esc(book.author)}">
    <span class="book-block" aria-hidden="true">
      <span class="book-pages"></span>
      <span class="book-top"></span>
    </span>
    <span class="spine-face">${spineFace}</span>
    <span class="spine-cover">
      <img src="${esc(book.coverArt)}" alt="" draggable="false" />
    </span>
  </a>`;
}

function renderBookshelf() {
  return `<section class="sec bookshelf books-only" aria-label="Bookshelf" data-bookshelf>
    <div class="shelf-stage" data-shelf-stage></div>
    <ul class="shelf-access">
      ${books.map((book) => `<li><a href="#/bookshelf/${esc(bookSlug(book))}" data-book="${esc(bookSlug(book))}">${esc(book.title)} by ${esc(book.author)}</a></li>`).join('')}
    </ul>
  </section>`;
}

function fitBookSquare(root) {
  const hero = root?.querySelector?.('.book-hero.has-art') || (root?.matches?.('.book-hero.has-art') ? root : null);
  if (!hero) return;
  const width = hero.clientWidth;
  if (width > 0) hero.style.height = `${Math.round(width * 0.68)}px`; // a wide rectangle, shorter than it is wide
  if (!fitBookSquare.bound) {
    fitBookSquare.bound = true;
    window.addEventListener('resize', () => fitBookSquare(document));
  }
}

// three more books from the shelf, as cards: the front cover with its title under it
function renderMoreBooks(book) {
  const picks = (moreBooks[bookSlug(book)] || []).map((slug) => books.find((b) => bookSlug(b) === slug)).filter(Boolean);
  if (!picks.length) return '';
  return `<section class="sec more-books" aria-labelledby="more-books-heading">
    <header class="sec-head"><h2 id="more-books-heading">More books</h2></header>
    <div class="book-cards">${picks.map((b) => `<a class="book-card" href="#/bookshelf/${esc(bookSlug(b))}" data-book="${esc(bookSlug(b))}" aria-label="${esc(b.title)} by ${esc(b.author)}">
      <span class="book-card-cover"><img src="${esc(b.coverArt)}" alt="" draggable="false" /></span>
      <span class="book-card-title">${esc(b.title)}</span>
    </a>`).join('')}</div>
  </section>`;
}
function renderBookPage(book) {
  const cover = book.coverArt
    ? `<img class="book-hero-art" src="${esc(book.coverArt)}" alt="Cover of ${esc(book.title)}" draggable="false" />`
    : `<span class="book-hero-title">${esc(book.title)}</span><span class="book-hero-author">${esc(book.author)}</span>`;
  return `
  <section class="sec intro book-page" data-sec="about">
    <p class="book-back"><a class="cx-back" href="#/bookshelf" data-bookshelf-back aria-label="Back to bookshelf" title="Bookshelf">${icon('arrow_back')}</a></p>
    <figure class="pp-hero ready book-hero${book.coverArt ? ' has-art' : ''}" style="--book-cover:${esc(book.spine)};--book-accent:${esc(book.accent)}">
      <span class="book-hero-square">${cover}</span>
    </figure>
    <h1 class="headline big"><span>${esc(book.title)}.</span> <span class="muted">${esc(book.blurb)}</span></h1>
    <dl class="pp-facts">
      <div><dt>Author</dt><dd>${esc(book.author)}</dd></div>
      <div><dt>Published</dt><dd>${esc(book.year)}</dd></div>
    </dl>
    <div class="pp-about">${(book.about || [book.blurb]).map((t) => `<p>${esc(t)}</p>`).join('')}</div>
  </section>
  ${renderMoreBooks(book)}
  ${renderFooter()}`;
}
// the labs on the home page and on a component page share their settings: rebuild
// the one coming into view so it shows the latest
const LABS = { 'holo-card': initCardLab, crosshair: initCrosshairLab, 'radial-pop-out': initPopoutLab, 'flaming-dollar': initFlamingLab, [BUILDER.id]: initBuilderLab,
  ...Object.fromEntries(KIT.map((d) => [d.id, (section, opts) => initKitLab(d, section, opts)])) };
const componentForPage = (id) => id === BUILDER.id ? BUILDER : COMPONENTS.find((c) => c.id === id);
const PREVIEWS = { 'holo-card': cardPreview, crosshair: crosshairPreview, 'radial-pop-out': popoutPreview, 'flaming-dollar': flamingPreview,
  ...Object.fromEntries(KIT.map((d) => [d.id, (stage, width) => kitPreview(d, stage, width)])) };
// the home cards show the real components, small, with the sliders' current values
function initHomeLabs() { fillCards(document); }
function renderComponentPreview(stage, id, width) {
  let custom = null;
  custom = labStore.get(`lab-custom-${id}`);
  if (!custom?.html || !Array.isArray(custom.controls)) return PREVIEWS[id](stage, width);
  stage._xh?.destroy();
  stage._xh = null;
  stage._rpo?.destroy();
  stage._rpo = null;
  stage._fdl?.destroy();
  stage._fdl = null;
  stage._kit?.destroy();
  stage._kit = null;
  customStage(stage, custom);
  return custom.controls.slice(0, 3).map((c) => {
    const v = custom.values?.[c.key] ?? c.value;
    return [c.label, c.type === 'range' ? (v - c.min) / (c.max - c.min) : 1, c.type === 'range' ? `${+(+v).toFixed(2)}${c.unit || ''}` : c.type === 'toggle' ? (v ? 'on' : 'off') : String(v)];
  });
}
function fillCard(card) {
  if (card.dataset.filled || !card.isConnected) return;
  card.dataset.filled = '1';
  const id = card.dataset.component, stage = $('.cc-stage', card);
  const rows = renderComponentPreview(stage, id);
  const controls = $('.cc-rows', card);
  if (controls) controls.innerHTML = rows.map(([label, f, text]) => `<div class="cc-row"><span>${esc(label)}</span><i style="--f:${Math.max(0, Math.min(1, f))}"></i><output>${esc(text)}</output></div>`).join('');
}
// cards come to life only when they're on or near the screen, a couple per frame,
// so opening a page full of live previews doesn't stall its entrance
const cardQueue = [];
let cardPump = 0;
let cardsHoldUntil = 0; // set when a page swaps, so its entrance runs before any preview is built
function pumpCards() {
  cardPump = 0;
  if (performance.now() < cardsHoldUntil) { cardPump = requestAnimationFrame(pumpCards); return; }
  const start = performance.now();
  while (cardQueue.length && performance.now() - start < 8) fillCard(cardQueue.shift());
  if (cardQueue.length) cardPump = requestAnimationFrame(pumpCards);
}
const cardWatch = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    cardWatch.unobserve(e.target);
    cardQueue.push(e.target);
  });
  if (cardQueue.length && !cardPump) cardPump = requestAnimationFrame(pumpCards);
}, { rootMargin: '300px 0px' });
function fillCards(scope) {
  scope.querySelectorAll('.comp-card').forEach((card) => { if (!card.dataset.filled) cardWatch.observe(card); });
}
let pageIndex = null, homeScroll = 0, agentPill = null, removeSectionPill = null;
let pendingMorph = null; // { rect, project, card } captured from the clicked project: its hover preview, or its icon
let hoverCard = null; // the hover previews, which hand over the one that was clicked
// each project video's first frame, loaded ahead so an opening project always has a picture
const posters = new Map(projects.filter((p) => p.poster).map((p) => { const img = new Image(); img.src = p.poster; return [p.poster, img]; }));
let compCameFrom = 'components'; // where a component page's back arrow leads
let pendingCompMorph = null; // the clicked component card's preview rect
let pendingBookMorph = null; // cover rect captured from the clicked shelf book
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Keep playing the hover preview's own video as the page's hero, so nothing has to load again.
function adoptHeroVideo(root, video) {
  const fresh = $('video.pp-hero-shot', root);
  if (!fresh || !video || video.getAttribute('src') !== fresh.getAttribute('src')) return;
  for (const { name, value } of [...fresh.attributes]) if (name !== 'src') video.setAttribute(name, value);
  fresh.replaceWith(video);
  video.play().catch(() => {});
}
// Grow the hover preview (or, without one, the project's icon spot) into the page's hero.
// The flying card shows the hero's own video or picture all the way, so there's nothing to swap when it lands.
function morphProjectHero({ rect: fromRect, card }, hero, project) {
  document.querySelectorAll('.project-morph').forEach((el) => el.remove());
  const dest = hero?.getBoundingClientRect();
  if (!dest?.width || !fromRect?.width || reduceMotion()) {
    hero?.classList.add('ready');
    return Promise.resolve();
  }
  hero.classList.add('morphing');

  const flyer = document.createElement('div');
  flyer.className = 'project-morph';
  flyer.setAttribute('aria-hidden', 'true');
  const shot = $('.pp-hero-shot', hero);
  let paint = () => {};
  if (shot) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const poster = project.poster ? posters.get(project.poster) : null;
    paint = () => {
      const live = shot.tagName === 'VIDEO' ? shot.readyState >= 2 : shot.complete;
      const src = live ? shot : poster?.complete ? poster : null;
      const w = src?.videoWidth || src?.naturalWidth, h = src?.videoHeight || src?.naturalHeight;
      if (!w || !h) return;
      const k = Math.min(1, 1280 / w), cw = Math.round(w * k), ch = Math.round(h * k);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      ctx.drawImage(src, 0, 0, cw, ch);
    };
    paint();
    flyer.append(canvas);
  } else {
    flyer.innerHTML = $('.pp-hero-media', hero).outerHTML; // no picture yet: the hero's icon tile
  }
  document.body.append(flyer);

  gsap.set(flyer, {
    x: fromRect.left, y: fromRect.top, width: fromRect.width, height: fromRect.height,
    rotation: card?.tilt || 0, borderRadius: 9, opacity: card ? 1 : 0,
    transformPerspective: 1100, boxShadow: '0 8px 30px rgba(0,0,0,.18)',
  });
  return new Promise((resolve) => {
    const tl = gsap.timeline({
      onUpdate: paint,
      onComplete() {
        hero.classList.remove('morphing');
        hero.classList.add('ready');
        flyer.remove();
        resolve();
      },
    });
    if (!card) tl.to(flyer, { opacity: 1, duration: 0.12, ease: 'none' }, 0);
    // grow with a soft perspective tilt, then settle flat
    tl.to(flyer, { x: dest.left, y: dest.top, width: dest.width, height: dest.height, rotation: 0, borderRadius: 16, duration: 0.6, ease: 'power3.out' }, 0);
    tl.to(flyer, { rotateY: -6, duration: 0.22, ease: 'sine.out' }, 0);
    tl.to(flyer, { rotateY: 0, duration: 0.5, ease: 'power2.inOut' }, 0.22);
    tl.to(flyer, { boxShadow: '0 0 0 rgba(0,0,0,0)', duration: 0.24 }, 0.5);
  });
}

// the component itself (not its box): the first visible element inside a preview stage
function compPiece(stage) {
  const box = stage?.querySelector('.kit-box') || stage;
  const kids = [...(box?.children || [])].filter((el) => el.tagName !== 'STYLE' && el.tagName !== 'IFRAME' && el.getBoundingClientRect().width > 0);
  return kids[0] || null;
}

// opening a component: just the component glides from its card to its place on the page,
// growing smoothly, while the preview box and the rest of the page fade in around it
function morphComponentStage(from, stage, page) {
  if (!stage || !from?.width || reduceMotion()) return;
  const others = [];
  for (let el = stage; el && el !== page; el = el.parentElement) {
    [...(el.parentElement?.children || [])].forEach((sib) => { if (sib !== el && !sib.hidden) others.push(sib); });
  }
  page.classList.add('comp-arriving');
  requestAnimationFrame(() => {
    const piece = compPiece(stage);
    const to = piece?.getBoundingClientRect();
    if (!to?.width) { page.classList.remove('comp-arriving'); return; }
    const scale = from.width / to.width;
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    gsap.set(others, { opacity: 0 });
    gsap.timeline()
      .fromTo(piece, { x: dx, y: dy, scale, transformOrigin: '50% 50%' },
        { x: 0, y: 0, scale: 1, duration: 0.6, ease: 'expo.inOut', clearProps: 'transform' })
      .add(() => page.classList.remove('comp-arriving'), 0.38)
      .to(others, { opacity: 1, duration: 0.35, ease: 'power1.out', clearProps: 'opacity' }, 0.38);
  });
}

function morphBookCover(from, art) {
  const hero = art?.closest('.book-hero');
  const page = art?.closest('.book-page');
  const finish = () => {
    hero?.classList.remove('morphing');
    hero?.classList.add('ready');
    const scroller = document.querySelector('#fullpage');
    if (scroller) scroller.scrollTop = 0;
  };
  if (!art || !from?.width || reduceMotion()) {
    finish();
    return Promise.resolve();
  }
  hero?.classList.add('morphing');
  page?.classList.add('book-arriving');

  // put the flying cover up right away, where the shelf book was, so there's never an empty frame
  const flyer = document.createElement('img');
  flyer.className = 'book-cover-morph';
  flyer.src = from.src || art.currentSrc || art.src;
  flyer.alt = '';
  flyer.setAttribute('aria-hidden', 'true');
  Object.assign(flyer.style, { position: 'fixed', left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px', objectFit: 'cover', borderRadius: '4px', zIndex: 90, pointerEvents: 'none', transformOrigin: '50% 50%', transform: 'rotate(-3deg)' });
  document.body.append(flyer);
  return new Promise((resolve) => {
    const start = () => {
      // the book page opens at its top: scroll there first, or the landing spot is measured off-screen
      const scroller = document.querySelector('#fullpage');
      if (scroller) scroller.scrollTop = 0;
      const dest = art.getBoundingClientRect();
      if (!dest.width || !dest.height) {
        flyer.remove();
        finish();
        resolve();
        return;
      }
      // clicked spine-on, the start rect is a thin strip: start at the cover's real shape, squeezed, and turn it open
      const aspect = dest.width / dest.height;
      const startW = Math.max(from.width, from.height * aspect);
      const squeeze = from.width / startW;
      from = { ...from, left: from.left + from.width / 2 - startW / 2, width: startW };
      // the flight aims at the cover box's live position every frame, so if the page settles
      // a few pixels while the cover is in the air it still glides straight into the box
      gsap.set(flyer, { transformOrigin: '50% 50%', boxShadow: '0 14px 28px rgba(0,0,0,.24)', willChange: 'left, top, width, height, transform' });
      const mix = (x, y, p) => x + (y - x) * p;
      const state = { p: 0 };
      const tl = gsap.timeline({
        paused: true,
        onComplete() {
          flyer.remove();
          page?.classList.remove('book-arriving');
          finish();
          resolve();
        },
      });
      tl.to(state, {
        p: 1,
        duration: 0.62,
        ease: 'power3.inOut',
        onUpdate() {
          if (!art.isConnected) { flyer.remove(); return; } // the book was closed while its cover was still in the air
          const d = art.getBoundingClientRect();
          const p = state.p;
          flyer.style.left = mix(from.left, d.left, p) + 'px';
          flyer.style.top = mix(from.top, d.top, p) + 'px';
          flyer.style.width = mix(from.width, d.width, p) + 'px';
          flyer.style.height = mix(from.height, d.height, p) + 'px';
          flyer.style.transform = `rotate(${mix(-3, 0, p)}deg) scaleX(${mix(squeeze, 1, Math.min(1, p * 2))})`;
        },
      });
      tl.play();
    };
    if (art.complete && art.naturalWidth) start();
    else {
      const timer = setTimeout(start, 1200);
      art.addEventListener('load', () => { clearTimeout(timer); start(); }, { once: true });
      art.addEventListener('error', () => { clearTimeout(timer); start(); }, { once: true });
    }
  });
}
let inlineComposer = null;
const composerMotion = matchMedia('(prefers-reduced-motion: reduce)');
function animateInlineComposer(visible, restoreFocus = false) {
  if (!inlineComposer) return;
  const { slot, controller } = inlineComposer;
  gsap.killTweensOf(slot);
  slot.inert = !visible;
  if (!visible) controller.close();
  const finish = () => {
    slot.hidden = !visible;
    gsap.set(slot, { clearProps: 'height,overflow,opacity,visibility' });
    if (visible && restoreFocus) slot.querySelector('textarea').focus({ preventScroll: true });
  };
  if (composerMotion.matches) { finish(); return; }
  if (slot.hidden && visible) {
    slot.hidden = false;
    gsap.set(slot, { height: 0, autoAlpha: 0 });
  }
  gsap.set(slot, { overflow: 'hidden' });
  gsap.to(slot, {
    height: visible ? 'auto' : 0,
    autoAlpha: visible ? 1 : 0,
    duration: visible ? .34 : .25,
    ease: visible ? 'power2.out' : 'power2.inOut',
    onComplete: finish,
  });
}
// show the home page (null) or project i, rising in like the intro does
function showPage(i, push = true) {
  if (i === 'bookshelf') { // there's no bookshelf page: go to the homepage's shelf
    if (pageIndex !== null) {
      homeScroll = 0;
      showPage(null, push);
    } else if (push) history.pushState(null, '', location.pathname + location.search);
    requestAnimationFrame(() => {
      const shelf = document.querySelector('.home-shelf');
      const fp = $('#fullpage');
      if (shelf) fp.scrollTo({ top: fp.scrollTop + shelf.getBoundingClientRect().top - fp.getBoundingClientRect().top - 24, behavior: 'instant' });
    });
    return;
  }
  const fp = $('#fullpage'), home = $('.page-col.home'), proj = $('.page-col.project-page');
  document.querySelector('.pp-video-stage')?._putAway?.();
  proj._closeHeroVideo?.(); proj._closeHeroVideo = null;
  removeSectionPill?.(); removeSectionPill = null;
  const component = componentForPage(i);
  if (inlineComposer) {
    const current = pops.comp.isOpen() ? chatComposers.comp : inlineComposer.controller;
    componentDrafts.set(pageIndex, current.getDraft());
    inlineComposer = null;
  }
  pops.comp.close();
  tearDownBookshelf();
  if (pageIndex === null && i !== null) homeScroll = fp.scrollTop;
  pageIndex = i;
  const book = bookFromPage(i);
  fp.classList.toggle('component-scroll', typeof i === 'string');
  proj.querySelectorAll('.lab-detail').forEach((s) => s._cleanup?.());
  agentPill.show(false);
  if (i === 'components') {
    proj.innerHTML = renderBrowse();
    initBrowse(proj.firstElementChild, { cardHTML: compCardHTML, fill: fillCards });
  } else if (i === 'bookshelf') {
    proj.innerHTML = renderBookshelf();
    mountBookshelf(proj.firstElementChild);
  } else if (book) {
    proj.innerHTML = renderBookPage(book);
    fitBookSquare(proj);
    const art = $('.book-hero-art', proj);
    if (art && !art.complete) art.addEventListener('load', () => fitBookSquare(proj), { once: true });
    requestAnimationFrame(() => fitBookSquare(proj));
  } else if (component) {
    proj.innerHTML = `<section class="sec cardlab comp-page" aria-label="${esc(component.name)}"></section>`;
    const lab = proj.firstElementChild;
    LABS[i](lab, { detail: true });
    const related = $('.cx-related', lab);
    if (related) fillCards(related);
    const slot = $('.cl-page-composer', lab);
    slot.innerHTML = sidebarComposer('lab', componentPrompt(component));
    const controller = initSidebarComposer(slot.firstElementChild, {
      components: COMPONENTS, recent: recentComponents, onBuild: openBuilder,
      preview: (stage, id) => renderComponentPreview(stage, id, 30),
      onSubmit: (text, context) => submitComponent(i, text, context),
    });
    inlineComposer = { slot, controller };
    controller.setDraft(componentDrafts.get(i));
    const cleanup = lab._cleanup;
    lab._cleanup = () => { gsap.killTweensOf(slot); controller.destroy(); cleanup?.(); };
    if (i !== BUILDER.id) {
      componentVisits[i] = Date.now();
      store.set('lab-component-visits', JSON.stringify(componentVisits));
    }
  } else if (typeof i === 'number') { proj.innerHTML = renderProjectPage(i); adoptHeroVideo(proj, pendingMorph?.card?.video); initHeroVideo(proj); initStoryClips(proj); }
  else initHomeLabs();
  home.hidden = i !== null;
  proj.hidden = i === null;
  const shown = i === null ? home : proj;
  const morph = pendingMorph;
  pendingMorph = null;
  const bookMorph = pendingBookMorph;
  pendingBookMorph = null;
  const compMorph = pendingCompMorph;
  pendingCompMorph = null;
  shown.classList.remove('enter', 'project-entering');
  shown.style.animation = '';
  cardsHoldUntil = performance.now() + (reduceMotion() ? 0 : 380);
  void shown.offsetWidth; // restart the entrance
  if (morph && typeof i === 'number') {
    shown.classList.add('enter', 'project-entering');
    // hold the page still, at its top, so the hero is measured exactly where it will be
    shown.style.animation = 'none';
    fp.scrollTo({ top: 0, behavior: 'instant' });
    const hero = $('.pp-hero', proj);
    morphProjectHero(morph, hero, projects[i]).then(() => { if (hero?.isConnected) shown.classList.remove('enter', 'project-entering'); });
  } else if (book && bookMorph) {
    shown.classList.add('enter', 'book-entering');
    morphBookCover(bookMorph, $('.book-hero-art', proj)).then(() => {
      shown.classList.remove('book-entering');
      fp.scrollTop = 0;
    });
  } else if (compMorph && typeof i === 'string') {
    shown.classList.add('enter');
    morphComponentStage(compMorph, $('.cl-stage', proj), shown);
  } else {
    $('.pp-hero', proj)?.classList.add('ready');
    shown.classList.add('enter');
  }
  fp.scrollTop = i === null ? homeScroll : 0;
  if (typeof i === 'number' && projects[i].sectionPill) {
    removeSectionPill = mountSectionPill(fp, { title: projects[i].title, headings: [...proj.querySelectorAll('.pp-story h3')] });
  }
  if (book) fitBookSquare(proj);
  if (push) {
    const url = i === null ? location.pathname + location.search
      : i === 'components' ? '#/components'
      : i === 'bookshelf' ? '#/bookshelf'
      : book ? `#/bookshelf/${bookSlug(book)}`
      : typeof i === 'string' ? `#/components/${i}`
      : `#/${slug(projects[i])}`;
    history.pushState(null, '', url);
  }
  setActive(
    i === null ? 'about'
      : i === 'bookshelf' || book ? 'bookshelf'
      : typeof i === 'string' ? 'components'
      : 'projects',
  );
  if (component) selectComponentChat(component);
}
// ---------------------------------------------------------------------------
// Behaviour
// ---------------------------------------------------------------------------
const body = document.body;
const root = document.documentElement;

// Dark (charcoal), navy or light. The theme button steps through them on click — no picker popup.
const THEMES = [
  { id: 'night', label: 'Dark', icon: 'dark_mode', base: 'dark', skin: 'night' },
  { id: 'navy', label: 'Navy', icon: 'bedtime', base: 'dark', skin: 'dos' },
  { id: 'light', label: 'Light', icon: 'light_mode', base: 'light', skin: null },
];
const themeOf = (id) => {
  // older builds stored dark/black; anything unknown gets the first theme, dark
  return THEMES.find((t) => t.id === id) || THEMES[0];
};
function setTheme(id) {
  const t = themeOf(id);
  const base = t.base || t.id;
  root.dataset.theme = base;
  if (t.skin) root.dataset.skin = t.skin; else delete root.dataset.skin;
  store.set('glade-theme', t.id);
  broadcastTheme(base);
  const btn = $('#theme-btn');
  if (!btn) return;
  const next = THEMES[(THEMES.findIndex((x) => x.id === t.id) + 1) % THEMES.length];
  btn.querySelector('.msr').textContent = t.icon;
  btn.dataset.tip = `Switch to ${next.label.toLowerCase()}`;
  btn.setAttribute('aria-label', btn.dataset.tip);
}
const currentTheme = () => themeOf(store.get('glade-theme') || root.dataset.theme).id;

function mountThemeToggle() {
  $('#theme-btn')?.addEventListener('click', () => {
    const i = THEMES.findIndex((t) => t.id === currentTheme());
    setTheme(THEMES[(i + 1) % THEMES.length].id);
  });
}

const pops = {};
const chatComposers = {};
let beforePop = 'about';
const closePops = () => Object.values(pops).forEach((p) => p.close());

function setActive(id) {
  document.querySelectorAll('.rail-btn[data-nav]').forEach((b) => b.classList.toggle('active', b.dataset.nav === id));
}

function navigate(id) {
  if (id === 'chat' && componentForPage(pageIndex)) {
    if (pops.comp.isOpen()) pops.comp.close();
    else {
      chatComposers.comp.setDraft(inlineComposer?.controller.getDraft());
      openComponentChat();
    }
    return;
  }
  const pop = pops[id];
  if (pop) {
    if (pop.isOpen()) { pop.close(); return; }
    const was = $('.rail-btn.active')?.dataset.nav;
    if (!pops[was]) beforePop = was || 'about';
    setActive(id);
    pop.open();
    return;
  }
  closePops();
  if (id === 'components') {
    if (pageIndex !== 'components') showPage('components');
    return;
  }
  if (id === 'bookshelf') {
    if (pageIndex !== 'bookshelf') showPage('bookshelf');
    return;
  }
  // projects opens the home page right at the very top, no scrolling
  if (id === 'projects') { homeScroll = 0; if (pageIndex !== null) showPage(null); setActive(id); $('#fullpage').scrollTo({ top: 0, behavior: 'instant' }); return; }
  if (pageIndex !== null) showPage(null); // from a project page, back to home first
  setActive(id);
  if (id === 'about') { $('#fullpage').scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const section = id === 'work' ? $('.home-gallery') : $(`#fullpage .home [data-sec="${id}"]`);
  section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// --- chat (UI only for now) -------------------------------------------------
// ---- the conversation about the open component (the "comp" popup) ----
// Answers read like ChatGPT's: plain text, a small picture of the component as it was
// after the change, then copy / rating buttons, how long ago, and Revert, which puts the
// component back exactly as it was at that answer.
let compId = null;
const compTyping = new Set();
const compLists = {};
const componentDrafts = new Map();
const componentVisits = Object.create(null);
try { Object.assign(componentVisits, JSON.parse(store.get('lab-component-visits'))); } catch { /* no visit history */ }
const readConvo = (id) => { const v = labStore.get(`comp-chat-${id}`); return Array.isArray(v) ? v : []; };
const compList = (id) => (compLists[id] ??= readConvo(id));
function recentComponents() {
  const lastUsed = (id) => Math.max(Number(componentVisits[id]) || 0, compList(id).at(-1)?.t || 0);
  return COMPONENTS.filter((c) => lastUsed(c.id)).sort((a, b) => lastUsed(b.id) - lastUsed(a.id));
}
function openBuilder(draft) {
  closePops();
  if (pageIndex !== BUILDER.id) showPage(BUILDER.id);
  if (draft) inlineComposer?.controller.setDraft(draft);
  $('#lab-text')?.focus();
}
const componentPrompt = (component) => component.id === BUILDER.id ? 'Describe the component you want to build…' : 'Ask for changes';
function openComponentChat() {
  if (!pops.comp.isOpen()) {
    beforePop = 'components';
    pops.comp.open();
  }
  setActive('chat');
}
function selectComponentChat(component) {
  const composer = chatComposers.comp;
  compId = component.id;
  const title = $('#comp-title');
  title.textContent = component.name;
  title.closest('[role="dialog"]').setAttribute('aria-label', `${component.name} chat`);
  composer.setTarget(component.name, componentPrompt(component));
  renderComp();
}
function submitComponent(id, text, context) {
  if (!id) return 'Choose a component first.';
  const lab = labs[id];
  if (lab?.isRunning()) return 'Wait for the current change to finish.';
  if (lab) lab.run(text, context);
  else {
    closePops();
    Object.assign(pending, { id, prompt: text, context });
    showPage(id);
  }
}
const saveComp = (id = compId) => labStore.set(`comp-chat-${id}`, compList(id).slice(-24));
const THUMBS = { 'holo-card': cardThumb, crosshair: crosshairThumb, 'radial-pop-out': popoutThumb, 'flaming-dollar': flamingThumb,
  ...Object.fromEntries(KIT.map((d) => [d.id, (box, snap) => kitThumb(d, box, snap)])) };
function timeAgo(t) {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}
// ---- the AI at work, like ChatGPT: a shimmering label for what it's doing now, its thinking as it
// streams, each step ticking off, then "Worked for 42s", which opens to show all of it
const compWork = {};
const freshAnswers = new Set();
const fmtSecs = (s) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`);
const workSecs = (w) => w.secs ?? Math.max(0, Math.round((Date.now() - w.started) / 1000));
const stepItem = (text, now) => `<li class="${now ? 'now' : 'done'}">${now ? '<i class="work-dot" aria-hidden="true"></i>' : icon('check')}<span>${esc(text)}</span></li>`;
const codeLine = (w, live) => `${icon('code')}<span>${live ? 'Writing the code' : 'Wrote the code'} · ${(w.chars / 1000).toFixed(1)}k characters</span>`;
function workHTML(w) {
  const steps = w.steps || [];
  return `<details class="work"><summary><span class="work-label">Worked for ${fmtSecs(workSecs(w))}</span>${icon('expand_more', 'work-chev')}</summary>
    <div class="work-body">
      ${w.thinking ? `<p class="work-thought">${esc(w.thinking)}</p>` : ''}
      ${steps.length ? `<ol class="work-steps">${steps.map((s) => stepItem(s, false)).join('')}</ol>` : ''}
      ${w.chars ? `<p class="work-code">${codeLine(w, false)}</p>` : ''}
    </div></details>`;
}
// the message that's still being worked on, updated in place so finished steps don't animate again
function liveWork(log, w) {
  let el = log.querySelector('.msg.working');
  if (!el) {
    el = document.createElement('div');
    el.className = 'msg ai answer working';
    el.innerHTML = `<div class="ans"><details class="work live" open>
      <summary><span class="work-label shimmer"></span><span class="work-time"></span>${icon('expand_more', 'work-chev')}</summary>
      <div class="work-body"><p class="work-thought" hidden></p><ol class="work-steps"></ol><p class="work-code" hidden></p></div></details></div>`;
    log.append(el);
  }
  const steps = w.steps || [];
  el.querySelector('.work-label').textContent = steps.at(-1) || w.phase || 'Thinking';
  el.querySelector('.work-time').textContent = fmtSecs(workSecs(w));
  const thought = el.querySelector('.work-thought');
  if (w.thinking) { thought.hidden = false; thought.textContent = w.thinking.slice(-2400); thought.scrollTop = thought.scrollHeight; }
  const list = el.querySelector('.work-steps');
  for (let i = list.children.length; i < steps.length; i++) {
    const prev = list.lastElementChild;
    if (prev?.classList.contains('now')) prev.outerHTML = stepItem(prev.textContent, false);
    list.insertAdjacentHTML('beforeend', stepItem(steps[i], true));
  }
  const code = el.querySelector('.work-code');
  if (w.chars) { code.hidden = false; code.innerHTML = codeLine(w, true); }
  return el;
}
let liveFrame = 0;
function drawLive() {
  if (liveFrame) return;
  liveFrame = requestAnimationFrame(() => {
    liveFrame = 0;
    const log = $('#comp-log');
    if (!log || !compTyping.has(compId)) return;
    const near = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    liveWork(log, compWork[compId] || { started: Date.now(), phase: 'Thinking', steps: [] });
    if (near) log.scrollTop = log.scrollHeight;
  });
}
// the timer keeps counting while the AI works
setInterval(() => { if (compTyping.has(compId)) drawLive(); }, 1000);
// a new answer appears word by word
function revealText(p, text) {
  let n = 0;
  p.replaceChildren(...text.split(/(\s+)/).map((part) => {
    if (!part || /^\s+$/.test(part)) return document.createTextNode(part);
    const word = document.createElement('span');
    word.className = 'word';
    word.style.setProperty('--w', Math.min(n++, 40));
    word.textContent = part;
    return word;
  }));
}

function compMsg(m, i, log) {
  if (m.who === 'user') return addMsg('user', m.text, log);
  if (m.who === 'note') { const n = addMsg('note', m.text, log); return n; }
  const el = document.createElement('div');
  el.className = `msg ai answer${m.error ? ' failed' : ''}`;
  el.dataset.i = i;
  el.innerHTML = `<div class="ans">${m.work ? workHTML(m.work) : ''}<p></p>${m.snap ? '<figure class="ans-pic"></figure>' : ''}
    <div class="ans-bar">
      <button data-act="copy" title="Copy" aria-label="Copy">${icon('content_copy')}</button>
      <button data-act="up" class="${m.vote === 'up' ? 'on' : ''}" title="Good answer" aria-label="Good answer">${icon('thumb_up')}</button>
      <button data-act="down" class="${m.vote === 'down' ? 'on' : ''}" title="Not good" aria-label="Not good">${icon('thumb_down')}</button>
      <span class="ans-time" data-t="${m.t}">${timeAgo(m.t)}</span>
      ${m.snap ? `<button class="ans-revert" data-act="revert" title="Put the component back as it was here">${icon('undo')}<span>Revert</span></button>` : ''}
    </div></div>`;
  const text = el.querySelector('.ans > p');
  if (freshAnswers.delete(m.t)) revealText(text, m.text);
  else text.textContent = m.text;
  const pic = el.querySelector('.ans-pic');
  if (pic) { if (m.snap.custom) customThumb(pic, m.snap.custom); else THUMBS[compId]?.(pic, m.snap); }
  log.appendChild(el);
  return el;
}
function renderComp() {
  const log = $('#comp-log');
  if (!log || !compId) return;
  log.replaceChildren();
  const messages = compList(compId);
  if (!messages.length) addMsg('note', compId === BUILDER.id ? 'Describe the component you want to build.' : 'Describe what you want to change.', log);
  messages.forEach((m, i) => compMsg(m, i, log));
  if (compTyping.has(compId)) liveWork(log, compWork[compId] || { started: Date.now(), phase: 'Thinking', steps: [] });
  log.scrollTop = log.scrollHeight;
}
function onCompChat(e) {
  const { component, type, text, snap, work } = e.detail;
  if (type === 'progress') {
    compWork[component] = work;
    if (pageIndex === component && compId === component) drawLive();
    return;
  }
  const list = compList(component), t = Date.now();
  const log = work && (work.steps.length || work.thinking || work.chars)
    ? { secs: work.secs, steps: work.steps.slice(0, 24), thinking: work.thinking.slice(-2400), chars: work.chars } : undefined;
  list.push(type === 'user' ? { who: 'user', text, t } : { who: 'ai', text, t, snap, error: type === 'error', work: log });
  if (type === 'user') { compTyping.add(component); compWork[component] = { started: t, phase: 'Thinking', steps: [] }; }
  else { compTyping.delete(component); delete compWork[component]; if (type === 'assistant') freshAnswers.add(t); }
  saveComp(component);
  if (pageIndex !== component || compId !== component) return;
  renderComp();
  if (type === 'user' && !pops.comp.isOpen()) {
    chatComposers.comp.setDraft();
    openComponentChat();
  }
}
async function onCompAction(e) {
  const b = e.target.closest('[data-act]');
  const row = b?.closest('.answer');
  if (!b || !row || !compId) return;
  const list = compList(compId), m = list[+row.dataset.i];
  if (!m) return;
  const act = b.dataset.act;
  if (act === 'copy') {
    try { await navigator.clipboard.writeText(m.text); b.innerHTML = icon('check'); } catch { b.innerHTML = icon('block'); }
    setTimeout(() => { b.innerHTML = icon('content_copy'); }, 1400);
  } else if (act === 'up' || act === 'down') {
    m.vote = m.vote === act ? null : act;
    row.querySelectorAll('[data-act="up"], [data-act="down"]').forEach((x) => x.classList.toggle('on', x.dataset.act === m.vote));
    saveComp();
  } else if (act === 'revert' && m.snap) {
    if (labs[compId]) labs[compId].restore(m.snap);
    else { pending.id = compId; pending.restore = m.snap; showPage(compId); }
    list.push({ who: 'note', text: `Went back to the version from ${timeAgo(m.t)}.`, t: Date.now() });
    saveComp();
    renderComp();
  }
}
// "2 min ago" keeps counting while the conversation is open
setInterval(() => document.querySelectorAll('#comp-log .ans-time').forEach((el) => { el.textContent = timeAgo(+el.dataset.t); }), 20000);

function addMsg(who, text, log = $('#chat-log')) {
  const m = document.createElement('div');
  m.className = `msg ${who}`;
  m.innerHTML = '<p></p>';
  m.querySelector('p').textContent = text;
  log.appendChild(m);
  log.scrollTop = log.scrollHeight;
  return m;
}
// the AI's reply as text, with email and web addresses turned into real links
function linkify(p, text) {
  p.replaceChildren();
  const re = /([\w.+-]+@[\w-]+(?:\.[\w-]+)+)|(https?:\/\/[^\s<>()]+[^\s<>().,!?;:'"])/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    p.append(text.slice(last, m.index));
    const a = document.createElement('a');
    a.className = 'chat-link';
    if (m[1]) { a.href = 'mailto:' + m[1]; a.textContent = m[1]; }
    else { a.href = m[2]; a.textContent = m[2].replace(/^https?:\/\//, ''); a.target = '_blank'; a.rel = 'noopener'; }
    p.append(a);
    last = re.lastIndex;
  }
  p.append(text.slice(last));
}
let chatStarted = false;
let lastGeneralChat = null;
const chatHistory = []; // the conversation so far, so follow-up questions make sense
function renderChatIntro() {
  if (chatStarted) return;
  chatStarted = true;
  addMsg('ai', `Hi! I’m jesseGPT. Ask me anything about ${profile.name.split(' ')[0]}’s work, background, or how ${profile.name.split(' ')[0]} likes to work.`);
}
async function sendChat(text) {
  text = text.trim();
  if (!text) return;
  lastGeneralChat = { text, time: Date.now() };
  $('#chat-suggest').hidden = true;
  addMsg('user', text);
  // the same shimmering "Thinking" and timer the component editor shows while the AI works
  const log = $('#chat-log');
  const work = { started: Date.now(), phase: 'Thinking', steps: [] };
  liveWork(log, work);
  log.scrollTop = log.scrollHeight;
  const tick = setInterval(() => liveWork(log, work), 1000);
  const reply = await ask(text, chatHistory);
  clearInterval(tick);
  chatHistory.push({ role: 'user', text }, { role: 'assistant', text: reply });
  const done = log.querySelector('.msg.working');
  done.className = 'msg ai answer';
  done.innerHTML = '<div class="ans"><p></p></div>';
  linkify(done.querySelector('p'), reply);
  log.scrollTop = log.scrollHeight;
}

// --- search ---------------------------------------------------------------
function mountSearchDialog(rail) {
  const dialog = document.createElement('dialog');
  const trigger = rail.querySelector('[data-nav="search"]');
  dialog.className = 'search-dialog';
  dialog.setAttribute('aria-label', 'Search');
  trigger.setAttribute('aria-haspopup', 'dialog');
  dialog.innerHTML = `
    <div class="search-panel">
      <header class="search-header">
        <label class="search-box">${icon('search')}<input id="search-text" type="search" aria-label="Search portfolio" placeholder="Search" autocomplete="off" /></label>
        <button type="button" class="icon-only close-with-esc panel-close" aria-label="Close search" aria-keyshortcuts="Escape">${escapeClose}</button></header>
      <div id="search-results"></div>
    </div>`;
  document.body.append(dialog);
  const refresh = initSearch(dialog);
  let open = false;

  function show() {
    if (open) return;
    open = true;
    for (const [key, pop] of Object.entries(pops)) if (key !== 'search') pop.close();
    refresh();
    gsap.killTweensOf(dialog);
    const calm = composerMotion.matches;
    // the rail's lens gives a quick press, then the panel grows out from its side of the screen
    if (!calm) gsap.fromTo(trigger.querySelector('.rail-search'), { scale: .82 }, { scale: 1, duration: .5, ease: 'back.out(3)', clearProps: 'transform' });
    if (!dialog.open) {
      dialog.showModal();
      if (!calm) {
        const t = trigger.getBoundingClientRect(), d = dialog.getBoundingClientRect();
        gsap.set(dialog, {
          transformOrigin: `${t.left + t.width / 2 - d.left}px ${t.top + t.height / 2 - d.top}px`,
          opacity: 0, scale: .94, y: 6, force3D: true,
        });
      }
    }
    $('#search-text', dialog).focus({ preventScroll: true });
    requestAnimationFrame(() => dialog.classList.add('dim'));
    if (calm) { gsap.set(dialog, { opacity: 1, scale: 1, y: 0 }); return; }
    // only opacity and transform move, so the browser can animate it without repainting;
    // it starts once the hidden panel has been drawn, so its first heavy frame isn't part of the motion
    const items = dialog.querySelectorAll('.search-header, #search-results > *:nth-child(-n+8)');
    gsap.set(items, { opacity: 0, y: 6 });
    requestAnimationFrame(() => requestAnimationFrame(() => { if (open) intro(); }));
    const intro = () => gsap.timeline()
      .to(dialog, { opacity: 1, duration: .22, ease: 'power1.out' }, 0)
      .to(dialog, { scale: 1, y: 0, duration: .55, ease: 'expo.out', force3D: true }, 0)
      // the field and the first results settle in just behind the panel
      .fromTo(items,
        { opacity: 0, y: 6 },
        { opacity: 1, y: 0, duration: .4, ease: 'power3.out', stagger: .03, force3D: true, clearProps: 'opacity,transform' }, .08);
  }

  function close() {
    if (!open) return;
    open = false;
    if (trigger.classList.contains('active')) setActive(beforePop);
    gsap.killTweensOf(dialog);
    gsap.killTweensOf(dialog.querySelectorAll('.search-header, #search-results > *'));
    dialog.classList.remove('dim');
    gsap.to(dialog, {
      opacity: 0, scale: .97, y: 4, force3D: true,
      duration: composerMotion.matches ? 0 : .17, ease: 'power2.in',
      onComplete() {
        dialog.close();
        gsap.set(dialog, { clearProps: 'opacity,transform,transformOrigin' });
        gsap.set(dialog.querySelectorAll('.search-header, #search-results > *'), { clearProps: 'opacity,transform' });
      },
    });
  }

  dialog.querySelector('button').addEventListener('click', close);
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
  dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
  pops.search = { open: show, close, isOpen: () => open };
}

function searchConversations() {
  const conversations = [...COMPONENTS, BUILDER].flatMap((component) => {
    const messages = compList(component.id);
    const prompt = messages.findLast((message) => message.who === 'user');
    if (!prompt) return [];
    return [{
      title: component.name, text: prompt.text, icon: 'history', time: messages.at(-1).t,
      thumbnail: { id: component.id, snapshot: messages.findLast((message) => message.snap)?.snap },
      go() {
        if (pageIndex !== component.id) showPage(component.id);
        navigate('chat');
      },
    }];
  });
  if (lastGeneralChat) conversations.push({
    title: 'jesseGPT', text: lastGeneralChat.text, mark: ROBOT, time: lastGeneralChat.time,
    go() {
      if (componentForPage(pageIndex)) showPage(null);
      navigate('chat');
    },
  });
  return conversations.sort((a, b) => b.time - a.time);
}

function renderSearchThumbnail(box, { id, snapshot }) {
  const custom = snapshot ? snapshot.custom : labStore.get(`lab-custom-${id}`);
  if (custom?.html) customThumb(box, custom);
  else if (snapshot && THUMBS[id]) THUMBS[id](box, snapshot);
  else if (id === 'holo-card') cardPreview(box, 18);
  else if (id === 'crosshair') crosshairThumb(box, { base: { settings: labStore.get('crosshair-settings') } });
  else if (id === 'radial-pop-out') popoutThumb(box, { base: { settings: labStore.get('popout-settings') } });
  else if (id === 'flaming-dollar') flamingThumb(box, { base: { settings: labStore.get('flaming-settings-2') } });
  else if (kitDef(id)) kitThumb(kitDef(id), box);
}

function initSearch(dialog) {
  const input = $('#search-text', dialog), out = $('#search-results', dialog);
  let hits = [];
  function render() {
    const q = input.value.trim().toLowerCase();
    const groups = [
      { title: 'Projects', items: projects.map((p, i) => ({ title: p.title, text: p.blurb, project: p, go: () => openProject(i) })) },
      { title: 'Chat', items: [{ title: 'jesseGPT', text: 'Open sidebar chat', mark: ROBOT, go: () => navigate('chat') }] },
      { title: 'Recent chats', items: searchConversations(), empty: 'Conversations you start appear here.' },
      { title: 'Components', items: COMPONENTS.map((c) => ({
        title: c.name, text: c.category, icon: 'widgets', thumbnail: { id: c.id }, go: () => showPage(c.id),
      })) },
      { title: 'Build your own component', items: [{ title: 'Open Component Builder', text: 'Start from a blank preview', mark: COMPONENTS_MARK, go: () => openBuilder() }] },
      { title: 'Bookshelf', items: [
        { title: 'Bookshelf', text: 'Pull a book off the shelf', icon: 'menu_book', go: () => showPage('bookshelf') },
        ...books.map((b) => ({
          title: b.title,
          text: `${b.author} · ${b.year}`,
          icon: 'menu_book',
          cover: b.coverArt,
          go: () => showPage(bookPageId(b)),
        })),
      ] },
    ];
    hits = [];
    const sections = groups.map(({ title, items, empty }) => {
      const matches = items.filter((item) => `${title} ${item.title} ${item.text || ''}`.toLowerCase().includes(q));
      if (!matches.length && (q || !empty)) return '';
      const rows = matches.map((item) => {
        const index = hits.push(item) - 1;
        const mark = item.project ? projThumb(item.project)
          : item.cover ? `<span class="logo search-cover" aria-hidden="true"><img src="${esc(item.cover)}" alt="" loading="lazy" /></span>`
          : `<span class="logo${item.thumbnail ? ' search-thumbnail' : ''}" aria-hidden="true">${item.mark ?? icon(item.icon)}</span>`;
        return `<li><button type="button" class="row link" data-hit="${index}">
          ${mark}
          <span class="row-main"><b>${esc(item.title)}</b>${item.text ? `<small>${esc(item.text)}</small>` : ''}</span>
        </button></li>`;
      }).join('');
      return `<section class="search-group"><h3>${esc(title)}</h3>${rows ? `<ul class="list">${rows}</ul>` : `<p class="search-empty">${esc(empty)}</p>`}</section>`;
    }).join('');
    out.innerHTML = sections || `<p class="search-empty" role="status">Nothing matches “${esc(input.value)}”.</p>`;
    // the first few previews draw at once; the rest follow a few per frame, so opening stays smooth
    const boxes = [...out.querySelectorAll('.search-thumbnail')];
    const draw = (box) => { if (box.isConnected) renderSearchThumbnail(box, hits[+box.closest('[data-hit]').dataset.hit].thumbnail); };
    const run = ++thumbRun;
    boxes.splice(0, 3).forEach(draw);
    const more = () => {
      if (run !== thumbRun || !boxes.length) return;
      boxes.splice(0, 2).forEach(draw);
      requestAnimationFrame(more);
    };
    setTimeout(() => requestAnimationFrame(more), 700);
    out.scrollTop = 0;
  }
  let thumbRun = 0;
  let builtFor = null;
  function activate(index) {
    const hit = hits[index];
    if (!hit || !pops.search.isOpen()) return;
    // the result's picture flies into the page, the same way a click on the shelf or grid opens it
    const row = out.querySelector(`[data-hit="${index}"]`);
    const img = row?.querySelector('.search-cover img'), thumb = row?.querySelector('.search-thumbnail');
    if (img) { const b = img.getBoundingClientRect(); pendingBookMorph = { left: b.left, top: b.top, width: b.width, height: b.height, src: img.currentSrc || img.src }; }
    else if (thumb) { pendingCompMorph = (compPiece(thumb) || thumb).getBoundingClientRect(); compCameFrom = pageIndex === null ? 'home' : 'components'; }
    else if (hit.project) { const t = row?.querySelector('.thumb'); if (t) pendingMorph = { rect: t.getBoundingClientRect(), project: hit.project }; }
    pops.search.close();
    hit.go();
  }
  input.addEventListener('input', () => { builtFor = null; render(); });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing && hits.length) {
      event.preventDefault();
      activate(0);
    }
  });
  out.addEventListener('click', (event) => {
    const hit = event.target.closest('[data-hit]');
    if (hit) activate(+hit.dataset.hit);
  });
  // reopening with nothing new to show keeps the list as it was, instead of rebuilding every preview
  return () => {
    const key = JSON.stringify(searchConversations().map((c) => c.title));
    if (input.value || builtFor !== key) { input.value = ''; render(); builtFor = key; }
    else out.scrollTop = 0;
  };
}

function openProject(i, fromEl) {
  closePops();
  const card = hoverCard?.take();
  const clip = fromEl?.closest?.('.pp-video-stage, .masonry-photo'); // a gallery video grows into the page
  const thumb = fromEl?.querySelector?.('.thumb') || fromEl?.closest?.('[data-project]')?.querySelector('.thumb');
  if ((card || thumb || clip) && typeof i === 'number') {
    pendingMorph = { rect: card?.rect || (thumb || clip).getBoundingClientRect(), project: projects[i], card };
  }
  showPage(i);
}

// the download link points at profile.resume; if that file isn't there yet,
// say so on the button instead of downloading an error page
async function checkDownload(e, a) {
  if (a.dataset.ok) return;
  e.preventDefault();
  try {
    const r = await fetch(a.href, { method: 'HEAD', cache: 'no-store' });
    if (r.ok && !(r.headers.get('content-type') || '').includes('text/html')) { a.dataset.ok = '1'; a.click(); return; }
  } catch { /* offline */ }
  const label = a.lastChild;
  label.textContent = 'Not available yet';
  setTimeout(() => { label.textContent = 'Download'; }, 2200);
}

function wire() {
  document.querySelectorAll('.rail-btn[data-nav]').forEach((b) => b.addEventListener('click', () => navigate(b.dataset.nav)));
  mountThemeToggle();
  document.addEventListener('click', (e) => {
    const comp = e.target.closest('[data-component]');
    if (comp) {
      e.preventDefault(); closePops();
      const id = comp.dataset.component;
      // the back arrow returns to wherever you opened the component from, home included (at the same scroll spot)
      if (id === 'components' && comp.matches('.cx-back') && compCameFrom === 'home') { showPage(null); return; }
      if (id !== 'components') compCameFrom = pageIndex === null ? 'home' : 'components';
      pendingCompMorph = compPiece(comp.querySelector('.cc-stage') || comp)?.getBoundingClientRect();
      showPage(id);
      return;
    }
    const shelfBack = e.target.closest('[data-bookshelf-back]');
    if (shelfBack) { e.preventDefault(); closePops(); showPage('bookshelf'); return; }
    const bookLink = e.target.closest('[data-book]');
    if (bookLink) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // open it in a new tab, as usual
      e.preventDefault();
      // a book card's cover flies up to become the next page's cover
      const img = bookLink.querySelector('.book-card-cover img') || (bookLink.matches('.shelf-cover') ? bookLink.querySelector('img') : null);
      if (img) { const b = img.getBoundingClientRect(); pendingBookMorph = { left: b.left, top: b.top, width: b.width, height: b.height, src: img.currentSrc || img.src }; }
      const found = books.find((b) => bookSlug(b) === bookLink.dataset.book);
      if (found) { closePops(); showPage(bookPageId(found)); }
      return;
    }
    const proj = e.target.closest('[data-project]');
    if (proj && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      openProject(+proj.dataset.project, proj);
      return;
    }
    const go = e.target.closest('[data-goto]');
    if (go) navigate(go.dataset.goto === 'contact' ? 'about' : go.dataset.goto);
    const dl = e.target.closest('[data-act="download"]');
    if (dl) checkDownload(e, dl);
  });
  $('#chat-suggest').addEventListener('click', (e) => { const c = e.target.closest('.s-chip'); if (c) sendChat(c.dataset.ask); });
  // the browser's back and forward buttons move between home and project pages
  document.addEventListener('keydown', (e) => {
    const card = e.target.closest?.('.comp-card, .sec-link');
    if (card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); closePops(); showPage(card.dataset.component); }
  });
  addEventListener('keydown', (e) => {
    if (typeof pageIndex !== 'string' || e.target.closest?.('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
    const link = e.key === '[' ? $('.cx-pn .prev') : e.key === ']' ? $('.cx-pn .next') : null;
    if (link) showPage(link.dataset.component);
  });
  addEventListener('popstate', () => { closePops(); showPage(projectFromHash(), false); });
  // a click inside a tile's custom version opens that component, like a click on the tile
  addEventListener('message', (e) => {
    if (e.data?.type !== 'lab-open') return;
    const frame = [...document.querySelectorAll('.comp-tile iframe')].find((f) => f.contentWindow === e.source);
    const tile = frame?.closest('.comp-tile');
    if (tile) { closePops(); showPage(tile.dataset.component); }
  });

  // Caliper mark: one rainbow flicker on enter, then solid again even if the pointer stays
  const flashCaliper = (mark) => {
    return; // the hover flicker is turned off
    if (!mark || mark.dataset.flashLock || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    mark.dataset.flashLock = '1';
    mark.classList.add('is-flashing');
    const glyph = mark.querySelector('.caliper-glyph');
    const end = () => mark.classList.remove('is-flashing');
    if (glyph) glyph.addEventListener('animationend', end, { once: true });
    else end();
  };
  document.body.addEventListener('pointerenter', (e) => {
    const mark = e.target.closest?.('.caliper-mark');
    if (!mark) return;
    if (e.relatedTarget && mark.contains(e.relatedTarget)) return;
    flashCaliper(mark);
  }, true);
  document.body.addEventListener('pointerleave', (e) => {
    const mark = e.target.closest?.('.caliper-mark');
    if (!mark) return;
    if (e.relatedTarget && mark.contains(e.relatedTarget)) return;
    delete mark.dataset.flashLock;
    mark.classList.remove('is-flashing');
  }, true);
}

buildShell();
wire();
setTheme(store.get('glade-theme') || 'night');
initColorPicker();
setActive('about');
if (projectFromHash() !== null) showPage(projectFromHash(), false); // a shared link to a project page
initMenus();
// inside the "View all" hover preview the page appears as it is: no intro, no entrance animations
const inPreview = /[?&]preview=1\b/.test(location.search);
if (inPreview) document.documentElement.classList.add('preview-frame');
else playIntro($('#rail [data-nav="chat"] .bot'));
