// MCP server for the component library: lets a visitor's own agent (Cursor, Claude Code, Codex…)
// use the components. It lists them, hands over any one as working code with its props and a build
// prompt, and explains how to build new ones that work like the lab's (live sliders included).
// Stateless: every request gets a fresh server, so there are no sessions to keep.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import * as z from 'zod/v4';

let library;
async function load() {
  library ??= (async () => {
    const [{ COMPONENTS }, { cardSource }, { crosshairSource }, { popoutSource }, { flamingSource }, { KIT }, { sourceOf }] = await Promise.all([
      import('./portfolio/complab.js'), import('./portfolio/cardlab.js'), import('./portfolio/crosshair.js'), import('./portfolio/popout.js'), import('./portfolio/flaming.js'), import('./portfolio/kit/index.js'), import('./portfolio/kit/source.js'),
    ]);
    return { COMPONENTS, SOURCES: { 'holo-card': cardSource, crosshair: crosshairSource, 'radial-pop-out': popoutSource, 'flaming-dollar': flamingSource,
      ...Object.fromEntries(KIT.map((d) => [d.id, (settings, origin) => sourceOf(d, settings, origin)])) } };
  })();
  return library;
}

const text = (t) => ({ content: [{ type: 'text', text: t }] });
const table = (props) => ['| Prop | Type | Default | Description |', '| --- | --- | --- | --- |',
  ...props.map(([name, type, def, about]) => `| \`${name}\` | \`${type.replace(/\|/g, '\\|')}\` | \`${def}\` | ${about} |`)].join('\n');

const guide = (origin) => `# Building a component that works like the ones in Jesse Bishop's component lab

Every component in the library is one self-contained HTML file with live controls. Build new ones the same way, from scratch or by starting from one of the library's (call get_component first).

## The file
- One HTML document with inline CSS and JavaScript. No external scripts or fonts; images only by full URL.
- Transparent page background, centred, filling the viewport. No outer box, border or card around it.
- Works with the mouse, keyboard and touch, and respects prefers-reduced-motion.

## Live controls (the sliders)
- Define \`window.labSet(key, value)\` in the script. Each call must visibly change the component straight away. The value is a number for sliders, a boolean for toggles, and a string for selects and colours.
- Apply every control's starting value yourself on load, so the file looks right on its own.
- Describe the controls as JSON, 4 to 14 of them, mostly sliders:
  \`[{ "key": "spacing", "label": "Spacing", "type": "range", "min": 0, "max": 48, "step": 1, "unit": "px", "value": "16" }]\`
  Types: range (min, max, step, unit), toggle, select (options), color (#rrggbb). Values are strings.

## Turning it into a framework component
Split the file into a component for the project's framework, and turn each control into a prop with the control's starting value as its default.

See the library: ${origin}/#/components`;

function buildServer(origin, { COMPONENTS, SOURCES }) {
  const server = new McpServer({ name: 'jesse-bishop-components', version: '1.0.0' }, {
    instructions: 'A library of interactive UI components (holo cards, cursors, buttons, controls, agent UI, media effects and more). Use list_components to see them, get_component to get one as working code with its props and a ready-to-use build prompt, and get_build_guide before building a new component in the same style.',
  });
  const ids = COMPONENTS.map((c) => c.id);

  server.registerTool('list_components', {
    title: 'List components',
    description: 'Every component in the library, with its id, category, description and demo page.',
    inputSchema: {},
    annotations: { readOnlyHint: true },
  }, async () => text(JSON.stringify(COMPONENTS.map((c) => ({
    id: c.id, name: c.name, category: c.category, added: c.added, description: c.desc, demo: `${origin}/#/components/${c.id}`,
  })), null, 2)));

  server.registerTool('get_component', {
    title: 'Get a component',
    description: 'One component as working code: a self-contained HTML reference file, its JavaScript and CSS, a props table, and a prompt for rebuilding it in any framework. Pass settings to get it pre-configured (same keys as the props).',
    inputSchema: {
      id: z.enum(ids).describe('Component id from list_components'),
      settings: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional().describe('Optional settings, e.g. { "tilt": 12, "layout": "arc" }'),
    },
    annotations: { readOnlyHint: true },
  }, async ({ id, settings }) => {
    const meta = COMPONENTS.find((c) => c.id === id);
    const src = SOURCES[id](settings || {}, origin);
    return text(`# ${meta.name}

${meta.desc}

Demo: ${origin}/#/components/${id}

## Props
${table(src.props)}

## Settings in this copy
\`\`\`json
${JSON.stringify(src.settings, null, 2)}
\`\`\`

## Build it
${src.prompt}
## The script on its own
\`\`\`js
${src.files.js}\`\`\`

## The stylesheet on its own
\`\`\`css
${src.files.css}
\`\`\`
`);
  });

  server.registerTool('get_build_guide', {
    title: 'How to build a component in this style',
    description: 'The conventions every component in the library follows (one self-contained file, live controls through window.labSet), for building a new component from scratch or adjusting an existing one.',
    inputSchema: {},
    annotations: { readOnlyHint: true },
  }, async () => text(guide(origin)));

  return server;
}

// handles one JSON-RPC request (already parsed) on POST /mcp
export async function handleMcp(req, res, body, origin) {
  const server = buildServer(origin, await load());
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  res.on('close', () => { transport.close(); server.close(); });
  await server.connect(transport);
  await transport.handleRequest(req, res, body);
}
