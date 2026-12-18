// The components page (#/components): a search field, a category menu and a sort menu
// over a grid of component cards, in the middle of the page. Typing narrows the list
// and says how many were found; the menus are the same Claude-style menus the labs use.
import { COMPONENTS, esc, ic, escapeClose } from './complab.js';
import { playDitherWave } from './ditherWave.js';
import { gsap } from './vendor/gsap.js';
export { playDitherWave };

const CATEGORIES = ['All Components', 'Favorites', ...new Set(COMPONENTS.map((c) => c.category))];
// hearted components (set on a component's page, kept in localStorage)
const isFav = (id) => { try { return JSON.parse(localStorage.getItem(`lab-favorite-${id}`)) === true; } catch { return false; } };
const SORTS = ['Newest', 'Oldest', 'A to Z'];

// connecting a visitor's own agent to the library's MCP server (/mcp on this site)
const MCP_NAME = 'jesse-bishop-components';
const mcpUrl = () => new URL('/mcp', location.href).href;
const mcpSetups = () => ({
  cursor: `cursor://anysphere.cursor-deeplink/mcp/install?name=${MCP_NAME}&config=${btoa(JSON.stringify({ url: mcpUrl() }))}`,
  claude: `claude mcp add --transport http ${MCP_NAME} ${mcpUrl()}`,
  chatgpt: mcpUrl(),
  json: JSON.stringify({ mcpServers: { [MCP_NAME]: { url: mcpUrl() } } }, null, 2),
});

// the agents' marks, from Simple Icons (CC0), each in its brand colours like a favicon
const AGENT_MARKS = {
  claude: { name: 'Claude Code', bg: '#faf9f5', fg: '#d97757', path: 'm4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z' },
  chatgpt: { name: 'ChatGPT', bg: '#000', fg: '#fff', path: 'M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z' },
  cursor: { name: 'Cursor', bg: '#14120b', fg: '#fff', path: 'M11.503.131 1.891 5.678a.84.84 0 0 0-.42.726v11.188c0 .3.162.575.42.724l9.609 5.55a1 1 0 0 0 .998 0l9.61-5.55a.84.84 0 0 0 .42-.724V6.404a.84.84 0 0 0-.42-.726L12.497.131a1.01 1.01 0 0 0-.996 0M2.657 6.338h18.55c.263 0 .43.287.297.515L12.23 22.918c-.062.107-.229.064-.229-.06V12.335a.59.59 0 0 0-.295-.51l-9.11-5.257c-.109-.063-.064-.23.061-.23' },
};
const agentMark = (id) => {
  const a = AGENT_MARKS[id];
  return `<span class="agent-mark" style="--bg:${a.bg};--fg:${a.fg}" title="${a.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${a.path}"/></svg></span>`;
};

// "Connect your agent": a floating pill in the bottom-right corner of the library page that, like
// Instagram's Messages, turns into a panel in the same corner: a list of coding agents, each one
// click away from being connected
const AGENT_LIST = [
  { id: 'claude', sub: 'Copy the terminal command', done: 'Copied · run it in your terminal' },
  { id: 'cursor', sub: 'Add it to Cursor in one click', link: 'cursor' },
  { id: 'chatgpt', sub: 'Copy the connector URL', done: 'Copied · paste it in Settings › Connectors' },
  { id: 'json', name: 'Any other agent', sub: 'Copy the MCP config', done: 'Copied · paste it in its MCP settings' },
];
export function mountAgentPill() {
  const wrap = document.createElement('div');
  wrap.className = 'agent-dock';
  wrap.hidden = true;
  const s = mcpSetups();
  const item = (a) => {
    const mark = AGENT_MARKS[a.id] ? agentMark(a.id) : `<span class="agent-mark plain">${ic('data_object')}</span>`;
    const inner = `${mark}<span class="agent-item-text"><b>${esc(a.name || AGENT_MARKS[a.id].name)}</b><small>${esc(a.sub)}</small></span>`;
    return `<li>${a.link
      ? `<a class="agent-item" href="${esc(s[a.link])}">${inner}</a>`
      : `<button type="button" class="agent-item" data-agent-copy="${a.id}" data-done="${esc(a.done)}" data-sub="${esc(a.sub)}">${inner}</button>`}</li>`;
  };
  wrap.innerHTML = `
    <button type="button" class="agent-pill" aria-haspopup="dialog" aria-expanded="false" aria-controls="agent-pop">
      <b>Connect your agent</b><span class="agent-stack">${['claude', 'chatgpt', 'cursor'].map(agentMark).join('')}</span>
    </button>
    <section class="agent-pop" id="agent-pop" role="dialog" aria-labelledby="agent-pop-title" hidden>
      <header class="agent-pop-head"><b id="agent-pop-title">Connect your agent</b>
        <button type="button" class="agent-close" data-agent-close aria-label="Close" aria-keyshortcuts="Escape">${ic('close')}</button></header>
      <ul class="agent-list">${AGENT_LIST.map(item).join('')}</ul>
    </section>`;
  document.body.append(wrap);
  const pill = wrap.querySelector('.agent-pill'), pop = wrap.querySelector('.agent-pop');
  let busy = false;
  async function setOpen(open) {
    if (busy || !!open === !pop.hidden) return;
    busy = true;
    pill.setAttribute('aria-expanded', open);
    if (open) {
      await playDither(pill, 'out');
      pill.hidden = true;
      pop.hidden = false;
      playDitherWave(pop);
      await playDither(pop, 'in');
      pop.querySelector('[data-agent-close]').focus({ preventScroll: true });
    } else {
      pop.querySelectorAll('.dither-wave').forEach((n) => n._cancel?.());
      await playDither(pop, 'out');
      pop.hidden = true;
      pill.hidden = false;
      await playDither(pill, 'in');
    }
    busy = false;
  }
  pill.addEventListener('click', () => setOpen(true));
  wrap.querySelector('[data-agent-close]').addEventListener('click', () => { setOpen(false).then(() => pill.focus()); });
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !pop.hidden) { e.stopPropagation(); setOpen(false).then(() => pill.focus()); } });
  document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !wrap.contains(e.target)) setOpen(false); });
  // a copied row says so in its grey line for a moment
  pop.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-agent-copy]');
    if (!b) return;
    let ok = true;
    try { await navigator.clipboard.writeText(mcpSetups()[b.dataset.agentCopy]); } catch { ok = false; }
    clearTimeout(b._t);
    const sub = b.querySelector('small');
    sub.textContent = ok ? b.dataset.done : 'Clipboard unavailable';
    b.classList.toggle('copied', ok);
    b._t = setTimeout(() => { sub.textContent = b.dataset.sub; b.classList.remove('copied'); }, 2600);
  });
  return {
    show(on) {
      wrap.hidden = !on;
      if (!on) { setOpen(false); return; }
      if (!pill.hidden) playDither(pill, 'in');
    },
  };
}

/** Pixel dither reveal/dissolve for agent + project popups (shell.css .ui-dither-*). */
export function playDither(el, dir = 'in') {
  if (!el) return Promise.resolve();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.classList.remove('ui-dither-in', 'ui-dither-out');
    el.style.opacity = '';
    return Promise.resolve();
  }
  const cls = dir === 'out' ? 'ui-dither-out' : 'ui-dither-in';
  el.classList.remove('ui-dither-in', 'ui-dither-out');
  if (dir === 'in') el.style.opacity = '';
  void el.offsetWidth;
  el.classList.add(cls);
  return new Promise((resolve) => {
    let left = 2; // mask + fade animations
    const finish = () => {
      el.removeEventListener('animationend', onEnd);
      clearTimeout(t);
      if (dir === 'out') el.style.opacity = '0';
      el.classList.remove(cls);
      resolve();
    };
    const onEnd = (e) => {
      if (e.target !== el || !/skin-dither|ui-dither-fade/.test(e.animationName || '')) return;
      if (--left <= 0) finish();
    };
    el.addEventListener('animationend', onEnd);
    const t = setTimeout(finish, dir === 'out' ? 400 : 450);
  });
}

export function renderBrowse() {
  return `<section class="sec browse" aria-label="Components">
    <div class="bp-top"><div class="bp-top-slot"></div>
      <div class="bp-view" role="group" aria-label="Layout"><button type="button" data-view="list" aria-pressed="true" aria-label="List view" title="List view">${ic('view_agenda')}</button><button type="button" data-view="grid" aria-pressed="false" aria-label="Grid view" title="Grid view">${ic('grid_view')}</button></div></div>
    <header class="cx-head bp-head"><h1>React Components</h1>
      <p class="bp-intro">A small library of React components you can bend any way you like. Type what you want into a component's prompt box and the AI changes it, from a new look to a whole new behaviour, then fine-tune it with the sliders. Copy the result for your own project when it feels right.</p>
      <p class="bp-count">${COMPONENTS.length} components</p></header>
    <div class="bp-bar">
      <div class="bp-find"><label class="bp-search">${ic('search')}<input type="search" placeholder="Search components" autocomplete="off" aria-label="Search components" aria-keyshortcuts="Control+K" /><kbd class="bp-kbd">Ctrl K</kbd><button type="button" class="bp-clear close-with-esc" aria-label="Clear search" aria-keyshortcuts="Escape" hidden>${escapeClose}</button></label>
        </div>
      <label class="bp-field"><select data-bp="cat" aria-label="Category">${CATEGORIES.map((c) => `<option>${esc(c)}</option>`).join('')}</select>${ic('expand_more')}</label>
      <label class="bp-field"><select data-bp="sort" aria-label="Sort">${SORTS.map((c) => `<option>${esc(c)}</option>`).join('')}</select>${ic('expand_more')}</label>
    </div>
    <div class="comp-grid bp-grid"></div>
    <p class="bp-empty" hidden>Nothing matches that. Try another word or category.</p>
  </section>`;
}

// `cardHTML(c)` makes one card; `fill(root)` brings its live preview and values to life
export function initBrowse(section, { cardHTML, fill }) {
  const $ = (q) => section.querySelector(q);
  const input = $('.bp-search input'), clear = $('.bp-clear'), grid = $('.bp-grid'), count = $('.bp-count'), empty = $('.bp-empty');
  const cat = $('[data-bp="cat"]'), sort = $('[data-bp="sort"]');
  const view = $('.bp-view'), slot = $('.bp-top-slot'), catField = cat.closest('.bp-field'), catHome = catField.parentElement, searchField = input.closest('.bp-find'), sortField = sort.closest('.bp-field');

  function render() {
    const q = input.value.trim().toLowerCase();
    let list = COMPONENTS.filter((c) => (cat.value === CATEGORIES[0] || (cat.value === 'Favorites' ? isFav(c.id) : c.category === cat.value)) && (!q || `${c.name} ${c.category} ${c.desc}`.toLowerCase().includes(q)));
    list = list.slice().sort(sort.value === 'A to Z' ? (a, b) => a.name.localeCompare(b.name) : sort.value === 'Oldest' ? (a, b) => a.added.localeCompare(b.added) : (a, b) => b.added.localeCompare(a.added));
    // favourites always come first, in the chosen order
    list = [...list.filter((c) => isFav(c.id)), ...list.filter((c) => !isFav(c.id))];
    clear.hidden = !q;
    const filtered = !!q || cat.value !== CATEGORIES[0];
    empty.textContent = cat.value === 'Favorites' && !list.length ? 'No favorites yet. Tap the heart on a component to add it here.' : 'Nothing matches that. Try another word or category.';
    count.textContent = filtered ? `${list.length} component${list.length === 1 ? '' : 's'} found` : `${list.length} components`;
    grid.innerHTML = list.map(cardHTML).join('');
    cards = [...grid.children]; cols = 0;
    layout();
    empty.hidden = list.length > 0;
    fill(grid);
  }
  // cards are dealt into columns one by one, left to right, so every sort reads across the rows
  let cards = [], cols = 0;
  function layout() {
    const w = grid.clientWidth, wide = section.classList.contains('is-wide');
    const n = Math.max(1, wide ? Math.floor((w + 8) / (300 + 8)) : (innerWidth <= 500 ? 1 : 2));
    if (n === cols) return;
    cols = n;
    const lanes = Array.from({ length: n }, () => { const d = document.createElement('div'); d.className = 'bp-col'; return d; });
    cards.forEach((c, i) => lanes[i % n].append(c));
    grid.replaceChildren(...lanes);
  }
  new ResizeObserver(() => { if (section.isConnected) layout(); }).observe(grid);
  addEventListener('lab-favorite', () => render());
  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(render, 80); });
  function clearQuery() { clearTimeout(t); input.value = ''; render(); input.focus(); }
  clear.addEventListener('click', clearQuery);
  input.parentElement.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !input.value) return;
    event.preventDefault();
    event.stopPropagation();
    clearQuery();
  });
  cat.addEventListener('change', render);
  // grid view: the library fills the screen and a top bar holds the category menu and this toggle
  function setGrid(on) {
    section.classList.toggle('is-wide', on);
    view.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String((x.dataset.view === 'grid') === on)));
    // the search field and category menu move up into the bar, and back again
    if (on) slot.append(catField, sortField, searchField);
    else catHome.append(searchField, catField, sortField);
    try { localStorage.setItem('bp-wide', on ? '1' : ''); } catch {}
    layout();
  }
  // switching views: the old layout fades down, the new one settles in card by card
  let switching = null;
  function switchView(on) {
    if (on === section.classList.contains('is-wide') || switching) return;
    const parts = [section.querySelector('.bp-top-slot'), $('.bp-bar'), $('.bp-head'), grid];
    // the switch answers at once; the page catches up behind it
    view.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String((x.dataset.view === 'grid') === on)));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setGrid(on); return; }
    switching = gsap.timeline({ onComplete: () => { switching = null; gsap.set(parts, { clearProps: 'transform,opacity,visibility' }); } })
      .to(parts, { autoAlpha: 0, y: 6, duration: 0.16, ease: 'power2.in' })
      .add(() => {
        setGrid(on);
        gsap.set(parts, { y: 0 });
        gsap.set(cards, { autoAlpha: 0, y: 18, scale: 0.98 });
        gsap.set(parts, { autoAlpha: 1 });
      })
      .fromTo(parts.slice(0, 3), { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: 0.32, ease: 'power3.out', clearProps: 'transform' })
      .to(cards, { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'power3.out', stagger: { each: 0.025, from: 'start' }, clearProps: 'transform,opacity,visibility' }, '<');
  }
  view.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) switchView(b.dataset.view === 'grid'); });
  let saved = /[?&]view=grid\b/.test(location.search); try { saved = saved || localStorage.getItem('bp-wide') === '1'; } catch {}
  setGrid(saved);
  sort.addEventListener('change', render);
  initFind();
  render();
  // the grid view's top bar shrinks a little once the page is scrolled
  const onScroll = (e) => { if (!section.isConnected) return; const t = e.target.scrollingElement || e.target; if (t.contains?.(section) || t === document) section.classList.toggle('shrunk', (t.scrollTop || 0) > 8); };
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });

  // the search grows wider while it's focused or holds a query
  function initFind() {
    const sync = () => section.classList.toggle('finding', document.activeElement === input || !!input.value);
    input.addEventListener('focus', sync);
    input.addEventListener('blur', sync);
    input.addEventListener('input', sync);
    clear.addEventListener('click', () => setTimeout(sync));
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && section.offsetParent) { e.preventDefault(); input.focus(); }
    });
  }
}
