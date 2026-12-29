// A small liquid glass pill at the bottom of a long project page: the section being read,
// with a wheel that fills as the page is scrolled. It only shows where you are; it isn't a menu.
import { glassFilter } from './glass.js';

const LENS = 'lg-section-pill';
let lens; // made once, shared by every page that shows the pill

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * @param {HTMLElement} scroller the element that scrolls
 * @param {{ title: string, headings: HTMLElement[] }} page the label before the first heading, then the headings
 * @returns {() => void} removes the pill
 */
export function mountSectionPill(scroller, { title, headings }) {
  const dock = document.createElement('div');
  dock.className = 'section-pill-dock';
  dock.setAttribute('aria-hidden', 'true'); // the headings themselves already say this
  dock.innerHTML = `<div class="section-pill">
    <svg class="section-pill-wheel" viewBox="0 0 14 14"><circle cx="7" cy="7" r="6" /><circle class="arc" cx="7" cy="7" r="6" pathLength="100" /></svg>
    <span class="section-pill-label"></span>
  </div>`;
  scroller.append(dock);
  const pill = dock.firstElementChild, arc = dock.querySelector('.arc'), label = dock.querySelector('.section-pill-label');

  lens ??= glassFilter(LENS, 0.3, 1.5, 0.15);
  if (lens) pill.style.backdropFilter = `blur(5px) url(#${LENS})`;
  const fit = () => lens?.fit(pill.offsetWidth, pill.offsetHeight, { bezel: 13, scale: 44, res: 0.5 });
  const ro = new ResizeObserver(fit);
  ro.observe(pill);

  // the old title fades out in place while the pill glides to its new size and the new title
  // fades in; the label's soft right edge (in the css) keeps both inside the pill throughout
  let current = '';
  function setLabel(text) {
    if (text === current) return;
    current = text;
    label.querySelectorAll('.out').forEach((el) => el.remove());
    const old = label.querySelector('.in');
    const next = document.createElement('span');
    next.className = 'in';
    next.textContent = text;
    label.append(next);
    const width = Math.ceil(next.getBoundingClientRect().width);
    // when shrinking, let the old title fade first so the edge never sweeps across it
    label.style.transitionDelay = old && width < label.clientWidth - 18 ? '90ms' : '0ms';
    label.style.width = `${width}px`;
    if (!old) return;
    if (calm()) { old.remove(); return; }
    const { opacity, filter } = getComputedStyle(old); // it may still be fading in on a fast scroll
    old.className = 'out';
    old.getAnimations().forEach((an) => an.cancel());
    old.animate([{ opacity, filter }, { opacity: 0, filter: 'blur(3px)' }], { duration: 120, easing: 'ease-out', fill: 'forwards' })
      .finished.then(() => old.remove(), () => {});
    next.animate([{ opacity: 0, filter: 'blur(3px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 220, delay: 90, easing: 'ease-out', fill: 'backwards' });
  }

  let frame = 0;
  function update() {
    frame = 0;
    dock.style.right = `${scroller.offsetWidth - scroller.clientWidth}px`; // centred on the page, not under its scrollbar
    const top = scroller.scrollTop, room = scroller.scrollHeight - scroller.clientHeight;
    const progress = room > 0 ? Math.min(1, Math.max(0, top / room)) : 0;
    arc.style.strokeDashoffset = 100 - progress * 100;
    // a section becomes the current one once its heading reaches the upper third of the screen
    // (near the end of the page that line slides down, so a short last section still gets its turn)
    const view = scroller.clientHeight;
    const line = scroller.getBoundingClientRect().top + view / 3 + Math.max(0, view / 2 - (room - top));
    let text = title;
    for (const h of headings) if (h.getBoundingClientRect().top <= line) text = h.textContent;
    setLabel(text);
    pill.classList.toggle('on', top > 240);
  }
  const queue = () => { frame ||= requestAnimationFrame(update); };
  scroller.addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  update();
  document.fonts?.ready.then(() => { if (dock.isConnected) label.style.width = `${Math.ceil(label.querySelector('.in').getBoundingClientRect().width)}px`; });

  return () => {
    cancelAnimationFrame(frame);
    ro.disconnect();
    scroller.removeEventListener('scroll', queue);
    removeEventListener('resize', queue);
    dock.remove();
  };
}
