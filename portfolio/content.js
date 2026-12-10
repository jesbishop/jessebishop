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
// `video` plays muted in that hover card instead of `image` when set.
// without one, a cover is made from `tint` and `logo`.
// `wordmark` (an image with a transparent background) turns the `url` button into the project's
// name drawn in its own lettering, in the page's text colour.
// Projects with `about` open a project page in a glass panel; the rest open their `url`.
export const projects = [
  { title: 'Calliper', blurb: 'Capture any product online as a 3D model and blueprint.', icon: 'straighten', tint: ['#ffffff', '#111111'], place: 'caliper', logo: 'portfolio/caliper-stroke.png', video: 'portfolio/calliper-hover.mp4', github: 'https://github.com/jesbishop/calliper',
    role: 'Founder', years: '2025 – now', location: 'Remote', url: '/calliper',
    about: ['Calliper captures any product online as a 3D model — paste a product page or upload photos, confirm measurements, and generate a GLB you can orbit in studio view.'] },
  { title: 'Scobe', blurb: 'Code, design system, and live browsers together on one canvas.', icon: 'shield', tint: ['#7fb2d6', '#3a3a7a'], logo: 'portfolio/scobe-stroke.png', image: 'portfolio/scobe-logo.png', wordmark: 'portfolio/scobe-wordmark.webp', github: 'https://github.com/jesbishop',
    role: 'Founder', years: '2026 – now', location: 'Remote', url: '',
    about: ['Add a few sentences about Scobe: what it is, who it is for, and the problem it solves.', 'Then a paragraph on your role, the biggest decisions you made, and what you learned.'] },
];

export const writing = [
  { title: 'Designing for delight', year: '2026', excerpt: 'A placeholder post about the small details that make a product feel alive.' },
  { title: 'Why small interactions matter', year: '2025', excerpt: 'A placeholder post. Swap in your own writing in portfolio/content.js.' },
  { title: 'Notes on design tools', year: '2025', excerpt: 'Another placeholder entry with a short excerpt to show how the list reads.' },
];

// Books on the shelf. Spines sit side by side; hover reveals the front cover; click opens the page.
// `coverArt` is the front cover; `spineArt` is the photographed/printed spine side.
export const books = [
  {
    title: 'The User Illusion',
    author: 'Tor Nørretranders',
    year: '1991',
    slug: 'the-user-illusion',
    spine: '#141414',
    accent: '#f06a16',
    ink: '#f06a16',
    spineArt: 'portfolio/books/user-illusion-spine.jpg',
    coverArt: 'portfolio/books/user-illusion.jpg',
    blurb: 'Consciousness as a narrow user interface for a much larger mind.',
    about: [
      'Tor Nørretranders’ The User Illusion argues that conscious experience is a late, compressed summary of the vast sensory and neural work happening underneath — a user interface for the mind, not the whole machine.',
      'I keep it on the shelf because it reframes how products should feel: most of the work stays invisible. What matters is the clear, sparse surface a person actually meets.',
    ],
    buy: 'https://www.penguinrandomhouse.com/books/330619/the-user-illusion-by-tor-norretranders/',
  },
  {
    title: 'The Design of Everyday Things',
    author: 'Don Norman',
    year: '2013',
    slug: 'the-design-of-everyday-things',
    spine: '#f0c800',
    accent: '#111111',
    ink: '#111111',
    spineArt: 'portfolio/books/design-everyday-things-spine.jpg',
    coverArt: 'portfolio/books/design-everyday-things.jpg',
    blurb: 'Why usable design is a cognitive problem, not a user failure.',
    about: [
      'Don Norman’s classic shows how bad interfaces make capable people feel clumsy — and how visibility, feedback, and natural mappings fix that.',
      'It is the book I return to when a product starts blaming the person instead of the system.',
    ],
    buy: 'https://www.amazon.com/Design-Everyday-Things-Revised-Expanded/dp/0465050654',
  },
  {
    title: 'Democracy for Realists',
    author: 'Christopher H. Achen & Larry M. Bartels',
    year: '2017',
    slug: 'democracy-for-realists',
    spine: '#e45a28',
    accent: '#111111',
    ink: '#111111',
    spineArt: 'portfolio/books/democracy-for-realists-spine.jpg',
    coverArt: 'portfolio/books/democracy-for-realists.jpg',
    blurb: 'Why elections do not produce responsive government.',
    about: [
      'Achen and Bartels argue that the folk theory of democracy — informed voters choosing policy — does not match how people actually vote.',
      'Identity, group loyalty, and retrospective judgment do more work than issue deliberation. The book is a clear-eyed reset for anyone designing civic products.',
    ],
    buy: 'https://www.amazon.com/dp/0691178240',
  },
  {
    title: 'Lincoln',
    author: 'David Herbert Donald',
    year: '1995',
    slug: 'lincoln',
    spine: '#ece7dc',
    accent: '#1a1a1a',
    ink: '#1a1a1a',
    spineArt: 'portfolio/books/lincoln-spine.jpg',
    coverArt: 'portfolio/books/lincoln.jpg',
    blurb: 'A grounded biography of Abraham Lincoln.',
    about: [
      'David Herbert Donald’s Lincoln stays close to the man as he actually moved through Illinois politics, wartime cabinet rooms, and the slow making of emancipation.',
      'It is patient history — less myth, more texture — which is why it stays on the shelf.',
    ],
    buy: 'https://www.walmart.com/ip/LINCOLN-9780684825359/376049',
  },
  {
    title: 'Astrophysics for People in a Hurry',
    author: 'Neil deGrasse Tyson',
    year: '2017',
    slug: 'astrophysics-for-people-in-a-hurry',
    spine: '#0b1c3d',
    accent: '#e8d48a',
    ink: '#e8d48a',
    spineArt: 'portfolio/books/astrophysics-hurry-spine.jpg',
    coverArt: 'portfolio/books/astrophysics-hurry.jpg',
    blurb: 'The cosmos, cut down to what you can finish on a commute.',
    about: [
      'Neil deGrasse Tyson packs the universe into short essays — matter, light, spacetime, and our place in all of it — without drowning you in equations.',
      'I keep it for the tone: dense ideas delivered with clarity and a little wit.',
    ],
    buy: 'https://www.walmart.com/ip/Astrophysics-for-People-in-a-Hurry-9780393609394/55521019',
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
