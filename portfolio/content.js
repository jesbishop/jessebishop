// ---------------------------------------------------------------------------
// Portfolio content. Everything the sidebar and the full page show lives here,
// so you can swap the placeholders for your real work without touching layout code.
// Icons are Material Symbols names: https://fonts.google.com/icons
// ---------------------------------------------------------------------------

export const profile = {
  name: 'Jesse Bishop',
  initials: 'JB',
  photo: 'portfolio/profile.webp',      // shown in the rail and the panel; remove to fall back to initials
  role: 'Designer & builder',
  // headline shows in two tones: `lead` bright, `rest` muted
  lead: 'I’m a designer who builds playful things.',
  rest: 'I make micro-interactions, interactive experiences, and the tools behind them.',
  email: 'jessebishop04@gmail.com',     // shown as text + mailto
  resume: 'portfolio/Jesse-Bishop-Resume.pdf', // the Download button next to Projects; drop the PDF at this path
  links: [
    { label: 'X', url: 'https://x.com/jessebishop_', brand: 'x' },
    { label: 'GitHub', url: 'https://github.com/jesbishop', brand: 'github' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/jessebishop24/', brand: 'linkedin' },
  ],
};

// `blurb` is the one-line description under each title; add `url` to give the project page a link button.
// `image` is the picture that follows the cursor when you hover the project (e.g. 'portfolio/keepr.jpg');
// without one, a cover is made from `tint` and `logo`.
// `wordmark` (an image with a transparent background) turns the `url` button into the project's
// name drawn in its own lettering, in the page's text colour.
// Projects with `about` open a project page in a glass panel; the rest open their `url`.
export const projects = [
  { title: 'Calliper', blurb: 'Capture any product online as a 3d model.', icon: 'straighten', tint: ['#ffffff', '#111111'], place: 'calliper', logo: 'portfolio/caliper-favicon.png', github: 'https://github.com/jesbishop/calliper',
    role: 'Founder & designer', years: '2025 – now', location: 'Remote', url: '/calliper',
    about: ['Calliper captures any product online as a 3D model — paste a product page or upload photos, confirm measurements, and generate a GLB you can orbit in studio view.'] },
  { title: 'Scobe', blurb: 'Add a one-line description', icon: 'shield', tint: ['#7fb2d6', '#3a3a7a'], logo: 'portfolio/scobe-stroke.png', image: 'portfolio/scobe-logo.png', wordmark: 'portfolio/scobe-wordmark.webp', github: 'https://github.com/jesbishop',
    role: 'Product designer', years: '2024 – 2025', location: 'Remote', url: '',
    about: ['Add a few sentences about Scobe: what it is, who it is for, and the problem it solves.', 'Then a paragraph on your role, the biggest decisions you made, and what you learned.'] },
];

export const writing = [
  { title: 'Designing for delight', year: '2026', excerpt: 'A placeholder post about the small details that make a product feel alive.' },
  { title: 'Why small interactions matter', year: '2025', excerpt: 'A placeholder post. Swap in your own writing in portfolio/content.js.' },
  { title: 'Notes on design tools', year: '2025', excerpt: 'Another placeholder entry with a short excerpt to show how the list reads.' },
];

// Books on the 3D shelf. Click one to pull it off, open the cover, then land on its page.
// `spine` / `cover` are hex colours for the 3D model; `about` is the page body.
export const books = [
  {
    title: 'The User Illusion',
    author: 'Tor Nørretranders',
    year: '1991',
    slug: 'the-user-illusion',
    spine: '#1e3a5f',
    cover: '#14283f',
    page: '#f4efe6',
    accent: '#d4a84b',
    blurb: 'Consciousness as a narrow user interface for a much larger mind.',
    about: [
      'Tor Nørretranders’ The User Illusion argues that conscious experience is a late, compressed summary of the vast sensory and neural work happening underneath — a user interface for the mind, not the whole machine.',
      'I keep it on the shelf because it reframes how products should feel: most of the work stays invisible. What matters is the clear, sparse surface a person actually meets.',
    ],
  },
  {
    title: 'Designing for delight',
    author: 'Jesse Bishop',
    year: '2026',
    slug: 'designing-for-delight',
    spine: '#5c2a2a',
    cover: '#3d1c1c',
    page: '#f7f1ea',
    accent: '#e8b4a0',
    blurb: 'A placeholder note about the small details that make a product feel alive.',
    about: [
      'Placeholder writing — swap this for the real essay in content.js.',
      'This book is on the shelf so you can try pulling another volume besides The User Illusion.',
    ],
  },
  {
    title: 'Why small interactions matter',
    author: 'Jesse Bishop',
    year: '2025',
    slug: 'why-small-interactions-matter',
    spine: '#2f4a3c',
    cover: '#1f3228',
    page: '#eef3ee',
    accent: '#8fbf9a',
    blurb: 'A placeholder note on micro-interactions and craft.',
    about: ['Placeholder writing — swap this for the real essay in content.js.'],
  },
  {
    title: 'Notes on design tools',
    author: 'Jesse Bishop',
    year: '2025',
    slug: 'notes-on-design-tools',
    spine: '#3b2f52',
    cover: '#261e36',
    page: '#f1eef7',
    accent: '#b5a0e0',
    blurb: 'A placeholder note on the tools behind the work.',
    about: ['Placeholder writing — swap this for the real essay in content.js.'],
  },
  {
    title: 'Playful systems',
    author: 'Jesse Bishop',
    year: '2024',
    slug: 'playful-systems',
    spine: '#4a3a28',
    cover: '#322618',
    page: '#f6f0e6',
    accent: '#c4a574',
    blurb: 'A placeholder volume to fill out the shelf.',
    about: ['Placeholder writing — swap this for a real book or essay in content.js.'],
  },
];

// Sample gallery photos. Use the dimensions of the local image file.
export const gallery = [
  { src: 'portfolio/gallery/1015.jpg', width: 700, height: 920, credit: 'Alexey Topolyanskiy', url: 'https://unsplash.com/photos/-oWyJoSqBRM' },
  { src: 'portfolio/gallery/1011.jpg', width: 700, height: 820, credit: 'Roberto Nickson', url: 'https://unsplash.com/photos/7BjmDICVloE' },
  { src: 'portfolio/gallery/1016.jpg', width: 780, height: 570, credit: 'Philippe Wuyts', url: 'https://unsplash.com/photos/_h7aBovKia4' },
  { src: 'portfolio/gallery/1036.jpg', width: 760, height: 620, credit: 'Wolfgang Lutz', url: 'https://unsplash.com/photos/yOujaSETXlo' },
  { src: 'portfolio/gallery/1043.jpg', width: 660, height: 850, credit: 'Christian Joudrey', url: 'https://unsplash.com/photos/mWRR1xj95hg' },
  { src: 'portfolio/gallery/1056.jpg', width: 780, height: 530, credit: 'Susanne Feldt', url: 'https://unsplash.com/photos/SIoHky3TPeo' },
  { src: 'portfolio/gallery/1018.jpg', width: 780, height: 560, credit: 'Andrew Ridley', url: 'https://unsplash.com/photos/Kt5hRENuotI' },
  { src: 'portfolio/gallery/1039.jpg', width: 680, height: 890, credit: 'Andrew Coelho', url: 'https://unsplash.com/photos/VB-w_3dnyvI' },
  { src: 'portfolio/gallery/1069.jpg', width: 740, height: 700, credit: 'Marat Gilyadzinov', url: 'https://unsplash.com/photos/wpTWYBll4_w' },
  { src: 'portfolio/gallery/1019.jpg', width: 750, height: 555, credit: 'Patrick Fore', url: 'https://unsplash.com/photos/V6s1cmE39XM' },
  { src: 'portfolio/gallery/1029.jpg', width: 690, height: 820, credit: 'freddie marriage', url: 'https://unsplash.com/photos/utwYoEu9SU8' },
  { src: 'portfolio/gallery/1040.jpg', width: 790, height: 560, credit: 'Rachel Davis', url: 'https://unsplash.com/photos/tn2rBnvIl9I' },
];

export const pages = [
  { label: 'About', view: 'about', icon: 'person' },
  { label: 'Random Gallery', view: 'work', icon: 'grid_view' },
  { label: 'Projects', view: 'projects', icon: 'deployed_code' },
  { label: 'Bookshelf', view: 'bookshelf', icon: 'menu_book' },
  { label: 'Contact', view: 'contact', icon: 'mail' },
];
