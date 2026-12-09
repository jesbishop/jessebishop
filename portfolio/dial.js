// DialKit (Josh Puckett, MIT): a floating panel of live controls for tuning the site while designing
// it. It only shows up locally (or with ?dial in the address), so visitors never see it.
import { createDialRoot, createDialKit } from './vendor/dialkit/index.js';

export const dialOn = ['localhost', '127.0.0.1'].includes(location.hostname) || new URLSearchParams(location.search).has('dial');

let root = null;
const theme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
function ensureRoot() {
  if (root || !dialOn) return;
  if (!document.getElementById('dialkit-css')) {
    document.head.append(Object.assign(document.createElement('link'), { id: 'dialkit-css', rel: 'stylesheet', href: 'portfolio/vendor/dialkit/styles.css' }));
  }
  root = createDialRoot({ position: 'top-right', theme: theme(), defaultOpen: false, productionEnabled: true });
  // the panel follows the site's appearance switch
  new MutationObserver(() => { root?.destroy(); root = createDialRoot({ position: 'top-right', theme: theme(), defaultOpen: false, productionEnabled: true }); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}

// a panel; `onChange` gets every value on creation and after each edit. Returns the controller (or null when off)
export function dialPanel(name, config, onChange, options = {}) {
  if (!dialOn) return null;
  ensureRoot();
  const kit = createDialKit(name, config, options);
  kit.subscribe(onChange);
  return kit;
}

// ---- the site panel: page-wide sizes, applied as overrides only once they're changed ----------
const SITE = {
  headline: { size: [24, 18, 52, 1], lineHeight: [1.2, 1, 1.6, 0.01] },
  layout: { pageWidth: [640, 480, 1100, 10], tileGap: [8, 0, 28, 1], tileRadius: [8, 0, 28, 1] },
};
export function mountSiteDial() {
  const style = document.createElement('style');
  style.id = 'dial-site';
  document.head.append(style);
  return dialPanel('Site', SITE, (v) => {
    const d = { headline: SITE.headline, layout: SITE.layout }, changed = (g, k) => v[g][k] !== d[g][k][0];
    const css = [];
    if (changed('headline', 'size') || changed('headline', 'lineHeight')) css.push(`.headline.big { font-size: ${v.headline.size}px; line-height: ${v.headline.lineHeight}; }`);
    if (changed('layout', 'pageWidth')) css.push(`.page-col:not(:has(> .comp-page)) { max-width: ${v.layout.pageWidth}px; }`);
    if (changed('layout', 'tileGap')) css.push(`.comps .comp-grid, .bp-grid.comp-grid { column-gap: ${v.layout.tileGap}px; } .comp-card.comp-tile { margin-bottom: ${v.layout.tileGap}px; }`);
    if (changed('layout', 'tileRadius')) css.push(`.comp-card.comp-tile { border-radius: ${v.layout.tileRadius}px; }`);
    style.textContent = css.join('\n');
  }, { id: 'site', persist: true });
}
