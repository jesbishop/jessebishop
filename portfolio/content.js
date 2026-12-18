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
  { title: 'Scobe', blurb: 'Live browsers, your design system and prototypes that move.', icon: 'shield', tint: ['#7fb2d6', '#3a3a7a'], logo: 'portfolio/scobe-stroke.png', image: 'portfolio/scobe-logo.png', video: 'portfolio/videos/scobe-hero.mp4', wordmark: 'portfolio/scobe-wordmark.webp', github: 'https://github.com/jesbishop',
    role: 'Founder', status: 'Coming soon', years: '2026 – now', location: 'Remote', url: '',
    // Case study v2: broken up, with clip piles between sections. v1 is in versions/content.scobe-v1.js
    about: [
      "I was experimenting with Paper's snapshot feature one day and thought it would be useful to have several live browsers right on the canvas. I could snapshot a product at different screen sizes and look at it in inspect mode: grab a menu or a card from the mobile view, and check its spacing. The trouble was that Paper's snapshot only worked on the desktop view, so I couldn't use it to optimise for mobile. And whenever I wanted to draw or use the pen tool, I had to switch over to Figma. That's where I started brainstorming a canvas of my own."
    ],
    story: [
      {
        "clips": [
          {
            "src": "portfolio/videos/scobe-canvas.mp4",
            "caption": "Live browsers at different screen sizes, side by side on the canvas."
          },
          {
            "src": "portfolio/videos/scobe-snapshot.mp4",
            "caption": "Snapshot turns a live page (or a mobile menu) into layers I can edit."
          },
          {
            "src": "portfolio/videos/placeholder-2.mp4",
            "caption": "Placeholder clip. Swap in a recording and a one-line caption."
          }
        ]
      },
      {
        "heading": "Bring your codebase onto the canvas",
        "paragraphs": [
          "Scobe is a mix of Figma, Paper and Dessn in one canvas. You can open it and start designing like you would in Figma. Or you can bring in your codebase from GitHub, GitLab or a local folder, and Scobe brings in live pages of your product for you to edit. It also pulls in your product's elements (buttons, navigation bars) and its tokens for colour, spacing and effects like drop shadows, laid out on the canvas as if you'd built them in Figma, so you can edit them and keep everything in sync.",
          "Dev mode is built in too: copy prompts for your agent, grab or inspect code layers, and check spacing. Live browsers are different from your repository pages. A live browser lets you go anywhere on the internet: scroll any site, snapshot its elements, or inspect another product and pull its style guide for inspiration. Your repository pages are where you design, as interactive prototypes built from your own product.",
          ""
        ]
      },
      {
        "clips": [
          {
            "src": "portfolio/videos/scobe-lumen.mp4",
            "caption": "My codebase's tokens and elements, brought onto the canvas."
          },
          {
            "src": "portfolio/videos/scobe-atelier.mp4",
            "caption": "An agent building a clickable prototype, not a static mockup."
          },
          {
            "src": "portfolio/videos/placeholder-1.mp4",
            "caption": "Placeholder clip. Swap in a recording and a one-line caption."
          }
        ]
      },
      {
        "heading": "Prototypes that actually move",
        "paragraphs": [
          "The design system side is especially useful for small teams who want their codebase and design system to stay in sync.",
          "When you build pages with an agent in Scobe, you get clickable prototypes, not static mockups. That means you can build real animations and micro-interactions on your live product, and explore several design directions side by side. Imagine seeing working animations and comparing them next to each other. You can do that in Scobe."
        ]
      },
      {
        "heading": "Browser first, the second time",
        "paragraphs": [
          "The hardest part was the live browsers. After one day I threw away the first build: it wouldn't let me add the browser features I wanted, like snapshot, and the browsers lagged badly. So I started over with a browser-first approach before building any canvas, and it worked perfectly."
        ]
      },
      {
        "clips": [
          {
            "src": "portfolio/videos/placeholder-1.mp4",
            "caption": "Placeholder clip. Swap in a recording and a one-line caption."
          },
          {
            "src": "portfolio/videos/placeholder-2.mp4",
            "caption": "Placeholder clip. Swap in a recording and a one-line caption."
          },
          {
            "src": "portfolio/videos/placeholder-3.mp4",
            "caption": "Placeholder clip. Swap in a recording and a one-line caption."
          }
        ]
      },
      {
        "paragraphs": [
          "I built it mainly with Claude Code, switching between models along the way. The second build started as a small app that could hold several browsers and show them in inspect mode, and I made sure I could view them at different screen sizes. Then I had Claude build an HTML/CSS canvas the browsers could sit on, and I filled out the canvas from there: text, shapes, flexbox (auto) layout and colour. Once the canvas was in a good place I built snapshot and inspect, and kept working on the canvas alongside them so snapshots stayed in sync with it. It wasn't as hard as you might think, but it took a lot of time to get right. At one point I was using Scobe to build Scobe, mostly through the snapshot feature."
        ]
      },
      {
        "heading": "From canvas to codebase",
        "paragraphs": [
          "Next came the pen tool, drawing, shaders and more, then tokens for colour, spacing and typography, set up the way they work in Figma. After that I built the feature for bringing a repository onto the canvas. I wanted it to feel like Dessn, but to bring in all the spacing and colour tokens along with the elements.",
          "I chose not to make those elements real components. I wanted you to be able to bring the repo in again at any time and pull the latest code onto the canvas. Scobe is built for starting fresh with an up-to-date design system from your codebase, not for keeping a design system documented. That's what makes it different from Figma."
        ]
      },
      {
        "clips": [
          {
            "src": "portfolio/videos/placeholder-1.mp4",
            "caption": "Placeholder clip. Swap in a recording and a one-line caption."
          },
          {
            "src": "portfolio/videos/placeholder-2.mp4",
            "caption": "Placeholder clip. Swap in a recording and a one-line caption."
          },
          {
            "src": "portfolio/videos/placeholder-3.mp4",
            "caption": "Placeholder clip. Swap in a recording and a one-line caption."
          },
          {
            "src": "portfolio/videos/placeholder-4.mp4",
            "caption": "Placeholder clip. Swap in a recording and a one-line caption."
          }
        ]
      },
      {
        "paragraphs": [
          "Once live repository pages had a proper flow, I connected agents so they could build prototypes on the canvas. I wanted it to feel like building on the live repository, so you're making animations on the canvas and not just static mockups."
        ]
      },
      {
        "heading": "Keeping it simple",
        "paragraphs": [
          "I'll keep improving the repository feature so it picks things up faster and more accurately. After that, I plan to stop adding to Scobe. I want to keep it simple and show the features that really matter. I'm not trying to be the next Paper or Dessn. Scobe was a great way to explore different directions for how a canvas could work. Scobe is completely open source, so anyone can explore it and build on it. I'd love to see what people make with it, and maybe even help clean it up."
        ]
      }
    ] },
  { title: 'Calliper', blurb: 'See any product online as a 3D model.', icon: 'straighten', tint: ['#ffffff', '#111111'], place: 'caliper', logo: 'portfolio/caliper-stroke.png', video: 'portfolio/calliper-hover.mp4', github: 'https://github.com/jesbishop/calliper',
    role: 'Founder', status: 'Coming soon', years: '2025 – now', location: 'Remote', url: '/calliper',
    about: [
      "Christmas is coming up fast, and a lot of people are doing their shopping online. Pictures don't always do a product justice. It's hard to tell what a desk, a TV stand or even a camera really looks like, or how it compares to the one next to it. Seeing products in their real form, side by side, makes that so much easier. That's why I built Calliper.",
      "Paste a product page or upload a few photos, confirm the measurements, and Calliper builds a 3D model of the product that you can spin around in a studio view. It's for anyone who wants to see a product as it really is before they buy it.",
      "It was a quick build for my own use, but it's free for anyone to use however they like."
    ],
    story: [] },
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
    shelf: 'left',
    spine: '#141414',
    accent: '#f06a16',
    ink: '#f06a16',
    spineArt: 'portfolio/books/user-illusion-spine.jpg',
    coverArt: 'portfolio/books/user-illusion.jpg',
    blurb: 'Consciousness as a narrow user interface for a much larger mind.',
    about: [
      "Tor Nørretranders’ The User Illusion starts from a striking number: our senses take in millions of bits of information every second, yet conscious awareness handles only a few dozen. Drawing on information theory, thermodynamics and neuroscience, he argues that consciousness is not where the work happens but a heavily edited summary of it, a simplified desktop laid over machinery we never see.",
      "The book follows that idea into free will, language and how people relate to one another. Much of what we call deciding has already happened by the time we notice it, and conversation works because both speakers share huge amounts of unspoken context. It is a dense, wide-ranging read that changes how you think about interfaces of every kind, including the one between you and your own mind.",
    ],
    buy: 'https://www.penguinrandomhouse.com/books/330619/the-user-illusion-by-tor-norretranders/',
  },
  {
    title: 'The Design of Everyday Things',
    author: 'Don Norman',
    year: '2013',
    slug: 'the-design-of-everyday-things',
    shelf: 'right',
    spine: '#f0c800',
    accent: '#111111',
    ink: '#111111',
    spineArt: 'portfolio/books/design-everyday-things-spine.jpg',
    coverArt: 'portfolio/books/design-everyday-things.jpg',
    blurb: 'Why usable design is a cognitive problem, not a user failure.',
    about: [
      "Don Norman’s The Design of Everyday Things begins with doors you push when you should pull, stoves whose knobs don’t match their burners, and phones nobody can set up. His point is that when people struggle with objects, the fault usually lies with the design, not the person. Good design makes the right action visible and the result of every action clear.",
      "Norman gives the vocabulary that much of interaction design now runs on: affordances, signifiers, mapping, feedback, constraints and conceptual models. The revised edition adds thinking on human error and design process, arguing that mistakes should be expected and designed for rather than blamed on users. It remains one of the clearest introductions to looking at the made world critically.",
    ],
    buy: 'https://www.amazon.com/Design-Everyday-Things-Revised-Expanded/dp/0465050654',
  },
  {
    title: 'Democracy for Realists',
    author: 'Christopher H. Achen & Larry M. Bartels',
    year: '2017',
    slug: 'democracy-for-realists',
    shelf: 'left',
    spine: '#e45a28',
    accent: '#111111',
    ink: '#111111',
    spineArt: 'portfolio/books/democracy-for-realists-spine.jpg',
    coverArt: 'portfolio/books/democracy-for-realists.jpg',
    blurb: 'Why elections do not produce responsive government.',
    about: [
      "Christopher Achen and Larry Bartels take on what they call the folk theory of democracy: the idea that voters hold policy views, compare candidates against them, and so steer government. Using decades of election data, they show that most voters know little about policy, that their judgments of incumbents swing on things leaders can’t control, and that many “informed” choices follow from party loyalty rather than the other way round.",
      "In place of that picture they offer a group theory of politics, in which people vote as members of social groups whose identities shape how they see issues. The book is sobering but not cynical. It argues that a more honest account of how democracy actually works is the starting point for making institutions that serve people better.",
    ],
    buy: 'https://www.amazon.com/dp/0691178240',
  },
  {
    title: 'Lincoln',
    author: 'David Herbert Donald',
    year: '1995',
    slug: 'lincoln',
    shelf: 'left',
    spine: '#2a2a2a',
    accent: '#e8d7a8',
    ink: '#f0e2b8',
    spineArt: 'portfolio/books/lincoln-spine.jpg',
    coverArt: 'portfolio/books/lincoln.jpg',
    blurb: 'A grounded biography of Abraham Lincoln.',
    about: [
      "David Herbert Donald’s Lincoln is a single-volume biography that stays close to what Abraham Lincoln knew, saw and decided at each moment, rather than reading his life backwards from its ending. It follows him from a frontier childhood through his years as a self-taught lawyer and Illinois politician to the presidency and the Civil War.",
      "Donald portrays a man of great patience and political skill who often described himself as shaped by events more than shaping them. The book is especially good on Lincoln’s inner life: his ambition, his melancholy, his humour and the slow way his views on slavery and the Union developed under pressure. It is a portrait of judgment exercised in the dark.",
    ],
    buy: 'https://www.walmart.com/ip/LINCOLN-9780684825359/376049',
  },
  {
    title: 'Astrophysics for People in a Hurry',
    author: 'Neil deGrasse Tyson',
    year: '2017',
    slug: 'astrophysics-for-people-in-a-hurry',
    shelf: 'left',
    spine: '#0b1c3d',
    accent: '#e8d48a',
    ink: '#e8d48a',
    spineArt: 'portfolio/books/astrophysics-hurry-spine.jpg',
    coverArt: 'portfolio/books/astrophysics-hurry.jpg',
    blurb: 'The cosmos, cut down to what you can finish on a commute.',
    about: [
      "Neil deGrasse Tyson’s Astrophysics for People in a Hurry fits the universe into a dozen short chapters, each readable in a single sitting. It moves from the first seconds after the Big Bang through the forming of the elements, galaxies, dark matter and dark energy, to the search for planets around other stars.",
      "Tyson’s gift is making scale feel personal. He keeps returning to how the atoms in our bodies were forged in stars and how small Earth looks from the edges of what we can observe. The book is a quick, warm introduction to how the cosmos works and to the habit of looking up with curiosity.",
    ],
    buy: 'https://www.walmart.com/ip/Astrophysics-for-People-in-a-Hurry-9780393609394/55521019',
  },
  {
    title: 'Psychology For Dummies',
    author: 'Adam Cash',
    year: '2021',
    slug: 'psychology-for-dummies',
    shelf: 'right',
    spine: '#f0c400',
    accent: '#e0148c',
    ink: '#161616',
    spineArt: 'portfolio/books/psychology-for-dummies-spine.jpg',
    coverArt: 'portfolio/books/psychology-for-dummies.jpg',
    blurb: 'A plain-language map of how the mind works.',
    about: [
      "Adam Cash’s Psychology For Dummies is a broad, plain-language tour of the whole field. It covers how the brain and nervous system work, how we perceive, learn and remember, and what drives emotion and motivation, before moving on to personality, development and how people influence one another.",
      "Later chapters explain psychological disorders and the main kinds of therapy, always with an eye to everyday life. It doesn’t go deep on any single topic, but it gives a clear map of how the many parts of psychology fit together, and a solid footing for reading further in any of them.",
    ],
    buy: 'https://www.amazon.com/Psychology-Dummies-Adam-Cash/dp/111970029X',
  },
  {
    title: 'The Psychology of Money',
    author: 'Morgan Housel',
    year: '2020',
    slug: 'the-psychology-of-money',
    shelf: 'right',
    spine: '#f3f0e8',
    accent: '#5f7d5a',
    ink: '#1a1a1a',
    spineArt: 'portfolio/books/psychology-of-money-spine.jpg',
    coverArt: 'portfolio/books/psychology-of-money.jpg',
    blurb: 'How people think about wealth, risk, and enough.',
    about: [
      "Morgan Housel’s The Psychology of Money argues that doing well with money has less to do with intelligence or spreadsheets and more to do with behaviour. Across short, story-driven chapters he looks at why smart people make poor financial choices, how luck and risk shape outcomes, and why different generations hold such different instincts about money.",
      "Housel’s recurring themes are patience, humility and knowing what “enough” means. Compounding rewards people who stay in the game, saving gives freedom more than status does, and the best plan is one you can actually stick to. It is a calm, practical book about the relationship between money, time and happiness.",
    ],
    buy: 'https://www.amazon.com/Psychology-Money-Timeless-lessons-happiness/dp/0857197681',
  },
  {
    title: 'Atomic Habits',
    author: 'James Clear',
    year: '2018',
    slug: 'atomic-habits',
    shelf: 'right',
    spine: '#f4efe4',
    accent: '#c9843a',
    ink: '#1c1c1c',
    spineArt: 'portfolio/books/atomic-habits-spine.jpg',
    coverArt: 'portfolio/books/atomic-habits.jpg',
    blurb: 'Small changes that compound into a different life.',
    about: [
      "James Clear’s Atomic Habits is built on the idea that small changes, repeated consistently, compound into remarkable results. Rather than setting big goals, Clear argues for building systems: tiny, reliable behaviours that move you one percent at a time, and for tying habits to the kind of person you want to become.",
      "The core of the book is a four-step model of how habits form: cue, craving, response and reward. From it come four practical laws: make good habits obvious, attractive, easy and satisfying, and reverse each one to break bad habits. With techniques like habit stacking and designing your environment, it is one of the most usable books on behaviour change.",
    ],
    buy: 'https://www.amazon.com/Atomic-Habits-Proven-Build-Break/dp/0735211299',
  },
  {
    title: 'Sapiens',
    author: 'Yuval Noah Harari',
    year: '2015',
    slug: 'sapiens',
    shelf: 'below',
    spine: '#f6f3ec',
    accent: '#c23b32',
    ink: '#1c1c1c',
    spineArt: 'portfolio/books/sapiens-spine.jpg',
    coverArt: 'portfolio/books/sapiens.jpg',
    blurb: 'A short history of how humans organized themselves.',
    about: [
      "Yuval Noah Harari’s Sapiens tells the story of humankind across about seventy thousand years, organised around three great revolutions: the cognitive revolution, when language let us share stories; the agricultural revolution, which settled us into farms and cities; and the scientific revolution, which tied knowledge to power and growth.",
      "Harari’s central claim is that humans dominate the planet because we can cooperate flexibly in huge numbers by believing in shared fictions: money, nations, religions, companies and rights. The book is sweeping and provocative, and it ends by asking whether all this progress has actually made people happier, and what we might become next.",
    ],
    buy: 'https://www.ynharari.com/book/sapiens/',
  },
  {
    title: "Man's Search for Meaning",
    author: 'Viktor E. Frankl',
    year: '1946',
    slug: 'mans-search-for-meaning',
    shelf: 'below',
    spine: '#141414',
    accent: '#c9a24a',
    ink: '#e6d3a1',
    spineArt: 'portfolio/books/mans-search-for-meaning-spine.jpg',
    coverArt: 'portfolio/books/mans-search-for-meaning.jpg',
    blurb: 'Meaning as something a person can still choose.',
    about: [
      "Viktor Frankl’s Man’s Search for Meaning is in two parts. The first is his account of surviving Auschwitz and other Nazi camps, written not as a catalogue of horrors but as a psychiatrist’s close observation of how prisoners endured, gave up or kept their humanity under unbearable conditions.",
      "The second part sets out logotherapy, the approach Frankl developed from that experience. Its core is that the main human drive is not pleasure or power but meaning, found in work, in love and in the attitude we choose toward suffering we cannot avoid. It is short, unflinching and has stayed with millions of readers for that reason.",
    ],
    buy: 'https://www.beacon.org/Mans-Search-for-Meaning-P602.aspx',
  },
  {
    title: 'Meditations',
    author: 'Marcus Aurelius',
    year: '180',
    slug: 'meditations',
    shelf: 'left',
    spine: '#111111',
    accent: '#b13232',
    ink: '#f2efe8',
    spineArt: 'portfolio/books/meditations-spine.jpg',
    coverArt: 'portfolio/books/meditations.jpg',
    blurb: 'Private notes on attention, duty, and keeping a clear head.',
    about: [
      "Meditations is the private notebook of Marcus Aurelius, Roman emperor and Stoic philosopher, written during military campaigns near the end of his life. It was never meant to be published. It is a set of reminders to himself about how to live well while carrying enormous responsibility.",
      "Again and again he returns to a few ideas: focus on what is in your control, accept what isn’t, treat other people with patience, and remember how brief life is. The writing is plain and often repetitive, which is part of its power. It reads less like a lecture and more like someone practising, day after day, to be a better person.",
    ],
    buy: 'https://www.modernlibrary.com/9780812968255/meditations/',
  },
  {
    title: 'Quiet',
    author: 'Susan Cain',
    year: '2012',
    slug: 'quiet',
    shelf: 'below',
    spine: '#8d8f92',
    accent: '#e23b32',
    ink: '#ffffff',
    spineArt: 'portfolio/books/quiet-spine.jpg',
    coverArt: 'portfolio/books/quiet.jpg',
    blurb: 'The power of introverts in a world that rewards talking.',
    about: [
      "Susan Cain’s Quiet looks at the introverts who make up a third to a half of the population, and at a culture that tends to reward the outgoing and the loud. She traces how the “extrovert ideal” took hold in schools, workplaces and business, and what is lost when quieter ways of thinking are overlooked.",
      "Drawing on psychology and neuroscience, Cain describes how introverts process stimulation differently, and the strengths that come with it: careful thought, deep focus and good listening. The book offers practical ideas for working, teaching, parenting and leading in ways that let both temperaments do their best work.",
    ],
    buy: 'https://www.quietrev.com/',
  },
  {
    title: 'Range',
    author: 'David Epstein',
    year: '2019',
    slug: 'range',
    shelf: 'below',
    spine: '#8fe0c8',
    accent: '#1c1c1c',
    ink: '#14352c',
    spineArt: 'portfolio/books/range-spine.jpg',
    coverArt: 'portfolio/books/range.jpg',
    blurb: 'Why generalists often do better than specialists.',
    about: [
      "David Epstein’s Range challenges the idea that success comes from specialising early and practising one thing relentlessly. He shows that this works in “kind” fields with clear rules and fast feedback, like golf or chess, but that most of life is “wicked”, with unclear rules and delayed results.",
      "In those settings, people who sample widely, start late and draw on experience from different fields often do better. Epstein’s examples run from athletes and musicians to scientists and inventors, all showing the value of analogy, broad thinking and changing course. It is an encouraging book for anyone whose path doesn’t run in a straight line.",
    ],
    buy: 'https://davidepstein.com/the-range/',
  },
  {
    title: 'The Seven Mysteries of Life',
    author: 'Guy Murchie',
    year: '1978',
    slug: 'the-seven-mysteries-of-life',
    shelf: 'left',
    spine: '#3b3f43',
    accent: '#f2e14a',
    ink: '#f4f4f2',
    coverArt: 'portfolio/books/seven-mysteries-of-life.jpg',
    blurb: 'An exploration of the hidden laws of nature.',
    about: [
      "Guy Murchie’s The Seven Mysteries of Life is a huge, wandering exploration of science and philosophy. Murchie, a journalist and pilot, moves through physics, biology, astronomy and the human senses to argue that the universe is far more connected than it first appears.",
      "The book is organised around seven mysteries, including the mystery of life itself, of the senses, of pain and of the spirit, and it is full of vivid facts and thought experiments that make the familiar look strange. It reads like a long conversation with a deeply curious mind, and it rewards slow, unhurried reading.",
    ],
  },
  {
    title: 'InnSaei',
    author: 'Hrund Gunnsteinsdóttir',
    year: '2018',
    slug: 'innsaei',
    shelf: 'right',
    spine: '#0e1a24',
    accent: '#6fc3d6',
    ink: '#e8f1f2',
    coverArt: 'portfolio/books/innsaei.jpg',
    blurb: 'Heal, revive and reset with the Icelandic art of intuition.',
    about: [
      "Hrund Gunnsteinsdóttir’s InnSaei takes its name from an Icelandic word often translated as intuition, with layered meanings: to see within, to see from the inside out, and “the sea within.” Drawing on her own experience of burnout and her work in international development, she explores how to reconnect with that inner sense in a noisy, always-on world.",
      "The book blends personal story with research on the mind and body and simple exercises for slowing down, noticing and listening to yourself. It argues that intuition is not the opposite of reason but a different kind of knowledge, and that making room for it leads to clearer decisions and a healthier way to live.",
    ],
  },
  {
    title: 'Benjamin Franklin',
    author: 'Walter Isaacson',
    year: '2003',
    slug: 'benjamin-franklin',
    shelf: 'below',
    spine: '#e7dfcf',
    accent: '#1f3b73',
    ink: '#2a2622',
    coverArt: 'portfolio/books/benjamin-franklin.jpg',
    blurb: 'An American life.',
    about: [
      "Walter Isaacson’s Benjamin Franklin: An American Life follows Franklin from runaway apprentice to the most famous American of his age: printer, writer, scientist, inventor, diplomat and founder. Isaacson draws on Franklin’s writings to show how his practical curiosity linked experiments with electricity to bifocals, lending libraries and fire companies.",
      "The book also explores Franklin’s politics and character, from his long, reluctant road to independence to the diplomacy in France that helped win the war. Isaacson presents him as the founder most like a modern American: pragmatic, witty, tolerant and endlessly interested in how to make things, and communities, work better.",
    ],
  },
  {
    title: 'Leonardo da Vinci',
    author: 'Walter Isaacson',
    year: '2017',
    slug: 'leonardo-da-vinci',
    shelf: 'below',
    spine: '#2a1a0c',
    accent: '#d9a441',
    ink: '#f3e4c3',
    coverArt: 'portfolio/books/leonardo-da-vinci.jpg',
    blurb: 'A life driven by curiosity.',
    about: [
      "Walter Isaacson’s Leonardo da Vinci is built from more than seven thousand pages of Leonardo’s notebooks. It follows the illegitimate son of a notary who became a painter, engineer, anatomist and stage designer, and who rarely finished what he started because he was always learning something new.",
      "Isaacson argues that Leonardo’s genius came from relentless curiosity and close observation more than from superhuman talent: wondering why the sky is blue, how a woodpecker’s tongue works, or how water swirls. Richly illustrated, the book shows how his studies of light, anatomy and motion fed directly into works like the Mona Lisa and The Last Supper.",
    ],
  },
  {
    title: 'The Lord of the Rings',
    author: 'J. R. R. Tolkien',
    year: '1954',
    slug: 'the-lord-of-the-rings',
    shelf: 'below',
    spine: '#2c3a45',
    accent: '#c9a65a',
    ink: '#e9e4d8',
    coverArt: 'portfolio/books/the-lord-of-the-rings.jpg',
    blurb: 'The Fellowship of the Ring, The Two Towers and The Return of the King in one volume.',
    about: [
      "J. R. R. Tolkien’s The Lord of the Rings, collected here in a single volume, brings together The Fellowship of the Ring, The Two Towers and The Return of the King. It follows the hobbit Frodo Baggins and his companions on the quest to destroy the One Ring, a weapon of the Dark Lord Sauron that corrupts anyone who holds it.",
      "Built on Tolkien’s invented languages, histories and maps, the story is vast in scale but anchored in small loyalties: friendship, mercy and the courage of ordinary people. Its themes of power, loss and hope have shaped the whole fantasy genre, and it remains one of the most widely read books of the twentieth century.",
    ],
  },
  {
    title: 'The Hobbit',
    author: 'J. R. R. Tolkien',
    year: '1937',
    slug: 'the-hobbit',
    shelf: 'below',
    spine: '#f1e9d6',
    accent: '#1f8a8a',
    ink: '#2b2b2b',
    coverArt: 'portfolio/books/the-hobbit.jpg',
    blurb: 'There and back again.',
    about: [
      "J. R. R. Tolkien’s The Hobbit follows Bilbo Baggins, a comfortable hobbit who would rather stay at home, after the wizard Gandalf and thirteen dwarves draw him into a quest to reclaim their mountain treasure from the dragon Smaug. Along the way he meets trolls, elves, goblins, giant spiders and, in a dark cave, a creature named Gollum and a ring that will change everything.",
      "Written first for children, the book is lighter and more playful than The Lord of the Rings, but it carries the same heart. Bilbo discovers a courage and cleverness he never knew he had, and the story asks quietly what treasure is really worth. It is the doorway into Middle-earth.",
    ],
  },
  {
    title: 'The Silmarillion',
    author: 'J. R. R. Tolkien',
    year: '1977',
    slug: 'the-silmarillion',
    shelf: 'below',
    spine: '#14161f',
    accent: '#c4262e',
    ink: '#f2f2f2',
    coverArt: 'portfolio/books/the-silmarillion.jpg',
    blurb: 'The myths and legends of Middle-earth.',
    about: [
      "J. R. R. Tolkien’s The Silmarillion, edited and published after his death by his son Christopher, tells the deep history behind The Hobbit and The Lord of the Rings. It begins with the creation of the world through music, then follows the Elves, the Silmarils (three jewels holding the light of the Two Trees), and the long war against the first Dark Lord, Morgoth.",
      "Written in the style of myth and chronicle rather than a single novel, it gathers tales like those of Beren and Lúthien and the fall of Númenor. It is a demanding read, but for anyone who loves Middle-earth it reveals the grief, grandeur and history that give Tolkien’s world its weight.",
    ],
  },
  {
    title: 'Edgar Payne',
    author: 'Scott A. Shields',
    year: '2012',
    slug: 'edgar-payne-the-scenic-journey',
    shelf: 'left',
    spine: '#7a2e1c',
    accent: '#e8c76a',
    ink: '#f3e7cf',
    coverArt: 'portfolio/books/edgar-payne-the-scenic-journey.jpg',
    coverAspect: 443 / 500, // a nearly square art book
    blurb: 'The scenic journey.',
    about: [
      "Edgar Payne: The Scenic Journey is a richly illustrated survey of the American painter Edgar Payne (1883–1947), published alongside a major museum retrospective of his work. Largely self-taught, Payne became one of the leading landscape painters of early twentieth-century California, best known for his bold, rhythmic views of the High Sierra, the deserts and canyons of the Southwest, and the coast around Laguna Beach.",
      "The book follows his travels and the way he built a painting: strong design, broad confident brushwork and a constant search for the structure beneath a scene. It sits well beside his own classic guide, Composition of Outdoor Painting, and gives a clear picture of an artist who spent his life going out to find the landscape rather than waiting for it to come to him.",
    ],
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
