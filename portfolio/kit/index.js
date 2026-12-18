// Every kit component, in library order. Pure data and functions: the page, the AI server and
// the MCP server all import this.
import { CHOICE } from './choice.js';
import { SLIDERS } from './sliders.js';
import { BUTTONS } from './buttons.js';
import { AGENT } from './agent.js';
import { FEEDBACK } from './feedback.js';
import { MEDIA } from './media.js';

// Taken out of the library (their code stays in the kit files in case one comes back).
const REMOVED = new Set([
  'warm-tooltip', 'swipe-toast', 'code-slots', 'swipe-row', 'voice-pill', 'jelly-radio', 'rubber-segment',
  'wake-slider', 'glide-select', 'square-switch', 'bell-toggle', 'slosh-gauge', 'scrub-field', 'water-slider',
  'comet-dial', 'sling-button', 'hold-button', 'pulse-heart', 'slide-commit', 'prompt-bar', 'call-chip', 'folder-float', 'shredder', 'branched-menu',
]);
export const KIT = [...CHOICE, ...SLIDERS, ...BUTTONS, ...AGENT, ...FEEDBACK, ...MEDIA].filter((d) => !REMOVED.has(d.id));
export const KIT_IDS = KIT.map((d) => d.id);
export const kitDef = (id) => KIT.find((d) => d.id === id);
