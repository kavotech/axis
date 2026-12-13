// Adds the leadership pages to a built site: "Our directors" (en/about-us/our-directors.html) and one
// profile page per director, plus links to them in the menu, the About us page, the contact page and
// the sitemap. Idempotent: running it again rebuilds the pages and adds nothing twice.
// Leader facts come from src/data/site.ts (ALL_LEADERS); photos are in public/images/leaders.
// Usage: node leaders.mjs [siteDir]   (default ../public; release.mjs also runs it on the release build)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://www.axisagro.co.uk';
const CO = 'Axis Agro International Ltd';
const DIR_PAGE = 'en/about-us/our-directors.html';
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const LEADERS = [
  {
    slug: 'oliver-alinaitwe',
    name: 'Oliver Amanya Alinaitwe',
    role: 'Founder | Axis Agro International Ltd',
    short: 'Founder',
    email: 'oliver@axisagro.co.uk',
    summary: 'A young British-born entrepreneur and the Founder of Axis Agro International Ltd, driven by a passion for international trade, agriculture and connecting African businesses with global markets.',
    bio: [
      'Oliver Amanya Alinaitwe is a young British-born entrepreneur and the Founder of Axis Agro International Ltd, driven by a passion for international trade, agriculture and connecting African businesses with global markets.',
      "Born in the United Kingdom, Oliver developed his interest in agriculture and international business after moving to Uganda as a teenager. During his time in the country, he recognised the enormous potential of Uganda's agricultural sector, from its fertile land and favourable climate to the quality and variety of fresh produce grown by local farmers.",
      "Coming from a family with a strong background in exports and international trade, Oliver was exposed to the industry from a young age. This experience, combined with his own entrepreneurial ambitions, inspired him to establish Axis Agro International Ltd, a UK-based company focused on connecting Uganda's agricultural products with buyers across the United Kingdom and international markets.",
      'Oliver strongly believes that Uganda has far more to offer the world than many people realise. With growing demand in the UK for fresh, high-quality agricultural products, he saw an opportunity to build a business that not only supplies British markets but also creates valuable opportunities for Ugandan farmers, producers and exporters.',
      'Through Axis Agro International Ltd, his vision is to strengthen trade relationships between Uganda and the United Kingdom, making Ugandan agricultural products more accessible, competitive and recognised in international markets.',
      'Despite his young age, Oliver is committed to building a company founded on reliability, quality, transparency and long-term partnerships. He believes that age should never limit ambition and that the next generation of entrepreneurs has an important role to play in shaping the future of international trade.',
    ],
    highlight: 'Uganda has far more to offer the world than many people realise',
    quote: "Having been born in the UK and experienced life in Uganda, I've been fortunate enough to see the opportunities on both sides. Uganda has incredible agricultural potential, and I believe its products deserve a much stronger presence in the British market. Axis Agro is my way of helping make that happen.",
    facts: [
      ['Role', 'Founder'],
      ['Company', 'Axis Agro International Ltd'],
      ['Born', 'United Kingdom'],
      ['Uganda', 'Moved there as a teenager'],
      ['Background', 'Family background in exports and international trade'],
    ],
    listTitle: 'His vision',
    responsibilities: [
      'Strengthen trade relationships between Uganda and the United Kingdom',
      'Make Ugandan agricultural products more accessible, competitive and recognised',
      'Supply British markets with fresh, high-quality agricultural products',
      'Create valuable opportunities for Ugandan farmers, producers and exporters',
    ],
    list2Title: 'What drives him',
    expertise: [
      'International trade and agriculture',
      'Connecting African businesses with global markets',
      'The belief that age should never limit ambition',
    ],
    values: [
      ['Reliability', 'A company buyers can depend on.'],
      ['Quality', 'Fresh, high-quality agricultural products.'],
      ['Transparency', 'Open, honest dealings on both sides of the trade.'],
      ['Long-term partnerships', 'Relationships built to last with buyers and producers.'],
    ],
  },
  {
    slug: 'micah-bamutura',
    name: 'Micah Bamutura',
    role: 'Strategic Agricultural Sourcing & Uganda Operations',
    short: 'Sourcing & Uganda Operations',
    email: 'uganda@axisagro.co.uk',
    summary: "Leads Axis Agro's agricultural sourcing and operations on the ground in Uganda.",
    bio: [
      "Micah leads Axis Agro's sourcing and operations in Uganda. He works directly with producers, cooperatives, aggregators and exporters to identify supply that can meet buyers' specifications, and he maintains the day-to-day relationships that make reliable sourcing possible.",
      'His role is practical and hands-on: coordinating coffee and commodity procurement, checking quality and grading at origin, organising local export preparation, and liaising with suppliers and logistics providers so that consignments are packed, documented and moved on time.',
      "Micah's knowledge of Ugandan agricultural supply chains, from smallholder farms to export warehouses, is central to how Axis Agro confirms what can be supplied before it is promised to a buyer.",
    ],
    highlight: 'from smallholder farms to export warehouses',
    facts: [
      ['Role', 'Strategic Agricultural Sourcing & Uganda Operations'],
      ['Company', 'Axis Agro International Ltd'],
      ['Based in', 'Uganda'],
      ['Contact', 'uganda@axisagro.co.uk'],
    ],
    listTitle: 'Areas of responsibility',
    responsibilities: [
      'Uganda agricultural sourcing',
      'Producer and supplier relationships',
      'Coffee and commodity procurement',
      'Quality coordination',
      'Local export preparation',
      'Agricultural supply-chain operations',
      'Supplier and logistics coordination',
    ],
    list2Title: 'Areas of expertise',
    expertise: ['Ugandan coffee and commodity supply chains', 'Grading and quality checks at origin', 'Supplier relationship management', 'Export preparation and inland logistics'],
    values: [
      ['Sourcing', "Matching producers and partners to each buyer's specification."],
      ['Quality', 'Grading and quality checks at origin.'],
      ['Relationships', 'Day-to-day contact with producers, cooperatives and exporters.'],
      ['Export preparation', 'Packing, documents and inland logistics on time.'],
    ],
  },
];

const photo = (l) => `/images/leaders/${l.slug}.webp`;
const square = (l) => `/images/leaders/${l.slug}-square.webp`;
const pageOf = (l) => `en/about-us/our-directors/${l.slug}.html`;
const href = (p) => `/${p}`;
const bold = (p, hl) => (hl && p.includes(hl) ? esc(p).replace(esc(hl), `<strong>${esc(hl)}</strong>`) : esc(p));

const CSS = `<style id="axis-leaders-css">
.axis-leader-photo { display: block; width: 100%; height: auto; max-width: 420px; margin: 0 auto; }
main section.text-block.axis-leader-bio figure.image { display: flex; align-items: flex-end; justify-content: center; }
.axis-facts { width: 100%; margin-top: 1rem; }
.axis-facts th { white-space: nowrap; padding-right: 1.5rem; vertical-align: top; }
.axis-leader-lists ul { padding-left: 1.25rem; }
.axis-leader-lists li { margin-bottom: .5rem; }
.axis-values { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 1.5rem; margin-top: 2rem; }
.axis-values > div { background: #f7f5e8; border-radius: 12px; padding: 1.5rem; }
.axis-values h3 { margin: 0 0 .5rem; font-size: 1.25rem; }
.axis-values p { margin: 0; }
.quote-block.axis-leader-quote .quote { max-width: 860px; margin: 0 auto; }
.axis-directors { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 2rem; max-width: 900px; margin: 0 auto; }
.axis-director-card { text-align: center; }
.axis-director-card a { color: inherit; text-decoration: none; display: block; }
.axis-director-card img { display: block; width: 100%; max-width: 320px; aspect-ratio: 1; object-fit: cover; margin: 0 auto 1.25rem; border-radius: 50%; background: #e7efd2; transition: transform .3s ease; }
.axis-director-card a:hover img { transform: scale(1.03); }
.axis-director-card h3 { margin: 0 0 .25rem; }
.axis-director-card .axis-role { margin: .25rem 0 1rem; }
</style>`;

// ---------------------------------------------------------------------------
// Page assembly from an existing About us page (same header, menu, footer and scripts)
// ---------------------------------------------------------------------------
function makePage(template, { file, title, description, image, crumbs, main }) {
  let h = template;
  const fullTitle = `${title} | ${CO}`;
  const url = `${SITE}/${file}`;
  h = h.replace(/<title>[^<]*<\/title>/, `<title>${esc(fullTitle)}</title>`);
  h = h.replace(/(<meta name="description" content=")[^"]*"/, `$1${esc(description)}"`);
  h = h.replace(/(<meta (?:property|name)="(?:og|twitter):title" content=")[^"]*"/g, `$1${esc(fullTitle)}"`);
  h = h.replace(/(<meta (?:property|name)="(?:og|twitter):description" content=")[^"]*"/g, `$1${esc(description)}"`);
  h = h.replace(/(<link rel="canonical" href=")[^"]*"/, `$1${url}"`);
  h = h.replace(/(<meta property="og:url" content=")[^"]*"/, `$1${url}"`);
  if (image) {
    h = h.replace(/(<meta (?:property="og:image(?::secure_url)?"|name="twitter:image") content=")[^"]*"/g, `$1${SITE}${image}"`);
    h = h.replace(/\s*<meta property="og:image:(?:type|width|height)" content="[^"]*">/g, '');
    h = h.replace(/(<meta property="og:image:alt" content=")[^"]*"/, `$1${esc(title)}"`);
  }
  // language switch points at this page
  h = h.replace(/(<ul class="languages">[\s\S]*?<a href=")[^"]*"/, `$1/${file}"`);
  // back link in the header
  const parent = crumbs[crumbs.length - 2];
  h = h.replace(/<a class="back arrow" href="[^"]*">[^<]*<\/a>/, `<a class="back arrow" href="${href(parent[1])}">Back to ${esc(parent[0])}</a>`);
  // breadcrumbs
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', ''], ...crumbs].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: p ? `${SITE}/${p}` : `${SITE}/` })) };
  h = h.replace(/\s*<script type="application\/ld\+json">\{"@context":"https:\/\/schema.org","@type":"BreadcrumbList"[^<]*<\/script>/, '');
  h = h.replace('</head>', `    <script type="application/ld+json">${JSON.stringify(ld)}</script>\n    ${CSS}\n</head>`);
  h = h.replace(/<body class="[^"]*" data-page-id="\d+">/, '<body class="is-text">');
  return h.replace(/<main id="main">[\s\S]*<\/main>/, () => `<main id="main">\n${main}\n    </main>`);
}

const intro = (h1, paras, extra = '') => `\t<section class="intro" id="intro">
\t\t<div class="container uncentered">
\t\t\t<div data-aos="fade-down">
\t\t\t\t<h1 data-aos="fade-up">${h1}</h1>
${paras.map((p) => `<p>${p}</p>`).join('\n')}
${extra}
\t\t\t</div>
\t\t</div>
\t\t\t<a href="#content" class="skip"><i class="icon icon-arrow-down"></i><span class="visuallyhidden">Go to content</span></a>
\t</section>`;

const shortcut = (link, img, h3, button, delay) => `\t\t\t\t\t<div class="info-shortcut" data-aos="fade" data-aos-delay="${delay}">
\t\t\t\t\t\t<figure class="image is-3by2" data-aos="zoom-in">
<a href="${link}"><picture><img alt="" height="544" src="${img}" width="816" loading="lazy" decoding="async" style="object-fit: cover;"></picture>\t\t\t\t\t\t\t<figcaption>
\t\t\t\t\t\t\t\t<h3>${h3}</h3>
\t\t\t\t\t\t\t\t\t<span class="button lightgreen">${button}</span>
\t\t\t\t\t\t\t</figcaption>
\t\t\t\t\t\t\t\t</a>
\t\t\t\t\t\t</figure>
\t\t\t\t\t</div>`;

const infoBlock = (title, cards) => `\t\t\t<section class="text-block info-block">
\t\t<div class="container text-centered" data-aos="fade-up">
\t\t\t\t<h2 data-aos="fade-up">${title}</h2>
\t\t</div>
\t<div class="container inbetween">
\t\t\t<div class="wrapper">
${cards.map((c, i) => shortcut(...c, (i + 1) * 100)).join('\n')}
\t\t\t</div>
\t</div>
</section>`;

const directorCards = (leaders) => `<div class="axis-directors">
${leaders.map((l, i) => `\t<div class="axis-director-card" data-aos="fade-up" data-aos-delay="${(i + 1) * 100}">
\t\t<a href="${href(pageOf(l))}">
\t\t\t<img src="${square(l)}" alt="${esc(l.name)}" width="600" height="600" loading="lazy" decoding="async">
\t\t\t<h3>${esc(l.name)}</h3>
\t\t\t<div class="axis-role">${esc(l.short)}</div>
\t\t\t<span class="button lightgreen">View profile</span>
\t\t</a>
\t</div>`).join('\n')}
</div>`;

function directorsMain() {
  return `${intro('Our directors', [
    `The people who lead ${esc(CO)}: in the United Kingdom, where buyers deal with us, and in Uganda, where we source.`,
  ])}

                <div id="content">
\t\t\t<section class="text-block default">
\t<div class="container" data-aos="fade-up">
${directorCards(LEADERS)}
\t</div>
</section>
${infoBlock('More about Axis Agro', [
    ['/en/about-us/our-story.html', '/images/pineapple-field.webp', 'Our story', 'Timeline'],
    ['/en/contact.html', '/images/container-port.webp', 'Get in touch today', 'Contact us'],
  ])}
                </div>`;
}

function profileMain(l) {
  const others = LEADERS.filter((o) => o !== l);
  const lists = [[l.listTitle, l.responsibilities], [l.list2Title, l.expertise]].filter(([, items]) => items?.length);
  return `${intro(esc(l.name), [`<strong>${esc(l.role)}</strong>`, esc(l.summary)], `<ul class="buttons" data-aos="fade-up"><li><a class="button" href="mailto:${l.email}">${l.email}</a></li></ul>`)}

                <div id="content">
\t\t\t<section class="text-block default image-align-right axis-leader-bio">
\t<div class="container large" data-aos="fade-up">
\t\t<h2 data-aos="fade-up">Biography</h2>
${l.bio.map((p) => `<p>${bold(p, l.highlight)}</p>`).join('\n')}
\t\t<table class="axis-facts" data-aos="fade-up">
<tbody>
${l.facts.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${v.includes('@') ? `<a href="mailto:${v}">${v}</a>` : esc(v)}</td></tr>`).join('\n')}
</tbody>
</table>
\t</div>
\t\t<figure class="image" data-aos="fade-left" data-aos-duration="500">
<img class="axis-leader-photo" src="${photo(l)}" alt="${esc(l.name)}" width="760" height="1013" decoding="async" fetchpriority="high">
\t\t</figure>
</section>
${l.quote ? `\t\t\t<section class="text-block quote-block axis-leader-quote background-lime">
\t<div class="container" data-aos="fade-up">
\t\t<div class="quote">
\t\t\t<blockquote>${esc(l.quote)}</blockquote>
\t\t\t<span class="author">${esc(l.name)}, ${esc(l.short)}</span>
\t\t</div>
\t</div>
</section>` : ''}
\t\t\t<section class="text-block text-cols axis-leader-lists">
\t<div class="container">
\t\t\t<div class="columns m-6">
${lists.map(([t, items], i) => `\t\t\t\t\t<div class="column" data-aos="fade" data-aos-delay="${(i + 1) * 100}">
\t\t\t\t\t\t\t<h3 data-aos="fade-up">${esc(t)}</h3>
\t\t\t\t\t\t<ul>
${items.map((x) => `\t\t\t\t\t\t\t<li>${esc(x)}</li>`).join('\n')}
\t\t\t\t\t\t</ul>
\t\t\t\t\t</div>`).join('\n')}
\t\t\t</div>
\t\t<h2 data-aos="fade-up">${l.slug === 'oliver-alinaitwe' ? 'What the company is built on' : 'What he brings'}</h2>
\t\t<div class="axis-values">
${l.values.map(([t, x]) => `\t\t\t<div data-aos="fade-up"><h3>${esc(t)}</h3><p>${esc(x)}</p></div>`).join('\n')}
\t\t</div>
\t</div>
</section>
${infoBlock('Discover more', [
    ...others.map((o) => [href(pageOf(o)), square(o), esc(o.name), 'View profile']),
    [href(DIR_PAGE), '/images/uganda-hills.webp', 'Our directors', 'All directors'],
    ['/en/contact.html', '/images/container-port.webp', 'Get in touch today', 'Contact us'],
  ].slice(0, 2))}
                </div>`;
}

// ---------------------------------------------------------------------------
// Links on existing pages
// ---------------------------------------------------------------------------
const NAV_RE = /(\n(\t*)<li>\s*<a href="\/en\/about-us\/our-network\.html">Our network<\/a>\s*<\/li>)/;
function addNavLink(h) {
  if (h.includes(`href="/${DIR_PAGE}">Our directors</a>`)) return h;
  return h.replace(NAV_RE, (m, block, tabs) => `${block}\n${tabs}<li>\n${tabs}\t<a href="/${DIR_PAGE}">Our directors</a>\n${tabs}</li>`);
}

function addAboutCard(h) {
  if (h.includes(`href="/${DIR_PAGE}"><picture>`)) return h;
  // "More about Axis Agro" shortcuts: add Our directors after Our network
  return h.replace(/(<a href="\/en\/about-us\/our-network\.html"><picture>[\s\S]*?<\/figure>\s*<\/div>)/, (m) => `${m}\n${shortcut(href(DIR_PAGE), '/images/uganda-hills.webp', 'Our directors', 'Meet the team', 300)}`);
}

function addContactDirectors(h) {
  if (h.includes('id="directors"')) return h;
  const section = `\t\t\t<section class="text-block default" id="directors">
\t<div class="container" data-aos="fade-up">
\t\t<h2 class="text-centered" data-aos="fade-up">Directors</h2>
${directorCards(LEADERS)}
\t</div>
</section>`;
  // after the company details, before the enquiry form
  h = h.replace(/(\t*<section class="text-block form-block" id="enquiry">)/, `${section}\n$1`);
  if (!h.includes('axis-leaders-css')) h = h.replace('</head>', `    ${CSS}\n</head>`);
  return h;
}

function addSitemap(xml) {
  const today = new Date().toISOString().slice(0, 10);
  const pages = [[DIR_PAGE, [...LEADERS.map(square)]], ...LEADERS.map((l) => [pageOf(l), [photo(l)]])];
  for (const [p, imgs] of pages) {
    const loc = `${SITE}/${p}`;
    xml = xml.replace(new RegExp(`\\s*<url>\\s*<loc>${loc.replace(/[.?*+^$()[\]{}|\\/]/g, '\\$&')}</loc>[\\s\\S]*?</url>`), '');
    const row = `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>0.7</priority>${imgs.map((i) => `\n    <image:image><image:loc>${SITE}${i}</image:loc></image:image>`).join('')}\n  </url>`;
    xml = xml.replace(/(\n  <url>\s*<loc>https:\/\/www\.axisagro\.co\.uk\/en\/about-us\/our-network\.html<\/loc>[\s\S]*?<\/url>)/, `$1\n${row}`);
  }
  return xml;
}

export function addLeaders(dir) {
  const read = (p) => fs.readFileSync(path.join(dir, p), 'utf8');
  const write = (p, s) => { fs.mkdirSync(path.dirname(path.join(dir, p)), { recursive: true }); fs.writeFileSync(path.join(dir, p), s); };

  // menu link on every page first, so the new pages (built from a page template) carry it too
  let navs = 0;
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.html')) {
        const h = fs.readFileSync(p, 'utf8');
        const n = addNavLink(h);
        if (n !== h) { fs.writeFileSync(p, n); navs++; }
      }
    }
  })(path.join(dir, 'en'));
  for (const f of ['en.html']) { const h = read(f); const n = addNavLink(h); if (n !== h) { write(f, n); navs++; } }

  const template = read('en/about-us/our-story.html');
  const about = [['About us', 'en/about-us.html']];
  write(DIR_PAGE, makePage(template, {
    file: DIR_PAGE,
    title: 'Our directors',
    description: `Meet the leadership of ${CO}: ${LEADERS.map((l) => `${l.name} (${l.short})`).join(' and ')}.`,
    crumbs: [...about, ['Our directors', DIR_PAGE]],
    main: directorsMain(),
  }));
  for (const l of LEADERS) {
    write(pageOf(l), makePage(template, {
      file: pageOf(l),
      title: `${l.name}, ${l.short}`,
      description: l.summary,
      image: photo(l),
      crumbs: [...about, ['Our directors', DIR_PAGE], [l.name, pageOf(l)]],
      main: profileMain(l),
    }));
  }
  write('en/about-us.html', addAboutCard(read('en/about-us.html')));
  write('en/contact.html', addContactDirectors(read('en/contact.html')));
  if (fs.existsSync(path.join(dir, 'sitemap.xml'))) write('sitemap.xml', addSitemap(read('sitemap.xml')));
  return { pages: 1 + LEADERS.length, navs };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public'));
  const r = addLeaders(dir);
  console.log(`leaders: ${r.pages} pages written, menu link added to ${r.navs} pages (${dir})`);
}
