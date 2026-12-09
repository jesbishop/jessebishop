// Every kit component, in library order. Pure data and functions: the page, the AI server and
// the MCP server all import this.
import { CHOICE } from './choice.js';
import { SLIDERS } from './sliders.js';
import { BUTTONS } from './buttons.js';
import { AGENT } from './agent.js';
import { FEEDBACK } from './feedback.js';
import { MEDIA } from './media.js';

export const KIT = [...CHOICE, ...SLIDERS, ...BUTTONS, ...AGENT, ...FEEDBACK, ...MEDIA];
export const KIT_IDS = KIT.map((d) => d.id);
export const kitDef = (id) => KIT.find((d) => d.id === id);
