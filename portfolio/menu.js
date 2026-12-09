// The dropdowns in the component labs: the browser's own list is replaced by a menu
// in the style of Claude's model picker: a rounded surface with a soft shadow, a row
// per option, a check on the chosen one, number hints (press 1-9), a quiet hover row.
// It opens under its field (above it when there is no room) and eases in with GSAP.
// The real <select> stays underneath as the source of truth, so every lab keeps
// working unchanged: choosing an option sets it and fires `input` / `change`.
import { gsap } from './vendor/gsap.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

let menu = null, field = null, hot = -1;

function close(instant = false) {
  const m = menu;
  if (!m) return;
  menu = null; field = null; hot = -1;
  const done = () => { m.remove(); document.dispatchEvent(new CustomEvent('sel-menu-closed')); };
  if (instant || calm.matches) { done(); return; }
  gsap.killTweensOf(m);
  gsap.to(m, { opacity: 0, scale: 0.97, duration: 0.09, ease: 'power2.in', onComplete: done });
}

function setHot(i) {
  if (!menu) return;
  const items = [...menu.querySelectorAll('.sel-opt')];
  hot = (i + items.length) % items.length;
  items.forEach((b, k) => b.classList.toggle('hot', k === hot));
  items[hot]?.scrollIntoView({ block: 'nearest' });
}

function choose(i) {
  const sel = field;
  if (!sel || !sel.options[i]) return;
  sel.value = sel.options[i].value;
  sel.dispatchEvent(new Event('input', { bubbles: true }));
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  close();
}

function open(sel) {
  close(true);
  field = sel;
  const opts = [...sel.options];
  menu = document.createElement('div');
  menu.className = 'sel-menu';
  menu.setAttribute('role', 'listbox');
  menu.innerHTML = opts.map((o, i) => `<button type="button" class="sel-opt${o.selected ? ' on' : ''}" role="option" aria-selected="${o.selected}" data-i="${i}"><span>${esc(o.textContent)}</span>${o.selected ? '<span class="msr" aria-hidden="true">check</span>' : i < 9 ? `<small>${i + 1}</small>` : ''}</button>`).join('');
  document.body.append(menu);

  // under the field, or above it when there is no room below
  const r = (sel.closest('.cl-row, .bp-field') || sel).getBoundingClientRect();
  menu.style.minWidth = `${Math.max(190, Math.round(r.width))}px`;
  const w = menu.offsetWidth;
  menu.style.maxHeight = `${Math.max(160, innerHeight - 24)}px`;
  const h = menu.offsetHeight;
  const below = innerHeight - r.bottom - 12, above = r.top - 12;
  const up = below < h && above > below;
  menu.style.maxHeight = `${Math.max(140, Math.min(h, (up ? above : below) - 4))}px`;
  const hh = menu.offsetHeight;
  menu.style.left = `${clamp(sel.closest('.bp-field') ? r.left : r.right - w, 8, innerWidth - w - 8)}px`;
  menu.style.top = `${up ? r.top - hh - 6 : r.bottom + 6}px`;

  const items = [...menu.querySelectorAll('.sel-opt')];
  hot = Math.max(0, opts.findIndex((o) => o.selected));
  items[hot]?.classList.add('hot');
  items[hot]?.scrollIntoView({ block: 'nearest' });
  if (!calm.matches) {
    gsap.fromTo(menu, { opacity: 0, y: up ? 8 : -8, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.17, ease: 'power3.out', transformOrigin: up ? '100% 100%' : '100% 0%' });
    gsap.from(items, { opacity: 0, y: up ? 5 : -5, duration: 0.18, ease: 'power2.out', stagger: 0.012, delay: 0.02, clearProps: 'opacity,transform' });
  }
  menu.addEventListener('pointermove', (e) => { const b = e.target.closest('.sel-opt'); if (b && +b.dataset.i !== hot) setHot(+b.dataset.i); });
  menu.addEventListener('click', (e) => { const b = e.target.closest('.sel-opt'); if (b) choose(+b.dataset.i); });
}

export function initMenus() {
  const isField = (t) => t?.closest?.('.cl-select select, .bp-field select');
  // the browser's own list never opens
  document.addEventListener('mousedown', (e) => { if (isField(e.target)) e.preventDefault(); });
  document.addEventListener('click', (e) => {
    const s = isField(e.target);
    if (s) { e.preventDefault(); if (menu && field === s) close(); else open(s); return; }
    if (menu && !e.target.closest('.sel-menu') && !e.target.closest('.cl-select, .bp-field')) close();
  });
  document.addEventListener('keydown', (e) => {
    if (menu) {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setHot(hot + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setHot(hot - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(hot); }
      else if (/^[1-9]$/.test(e.key) && +e.key <= (field?.options.length || 0)) { e.preventDefault(); choose(+e.key - 1); }
      else if (e.key === 'Tab') close();
      return;
    }
    const s = isField(e.target);
    if (s && ['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); open(s); }
  }, true);
  addEventListener('resize', () => close(true));
  addEventListener('scroll', (e) => { if (menu && !menu.contains(e.target)) close(true); }, true);
}
