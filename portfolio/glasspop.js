import { gsap } from './vendor/gsap.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export function initSidebarPane(panel, { onOpen, onClose }) {
  let open = false;

  function show() {
    if (open) return;
    open = true;
    if (panel.hidden) gsap.set(panel, { xPercent: -100 });
    panel.hidden = false;
    panel.inert = false;
    gsap.to(panel, { xPercent: 0, duration: reducedMotion.matches ? 0 : .3, ease: 'power3.out', overwrite: true });
    onOpen();
  }

  function hide() {
    if (!open) return;
    open = false;
    onClose();
    panel.inert = true;
    gsap.to(panel, {
      xPercent: -100, duration: reducedMotion.matches ? 0 : .25,
      ease: 'power2.inOut', overwrite: true,
      onComplete() { panel.hidden = true; },
    });
  }

  addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]')) hide();
  });

  return { open: show, close: hide, isOpen: () => open };
}
