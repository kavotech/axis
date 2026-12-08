// Axis Agro International Ltd content layer, forked from the Punjab Exotic Foods prototype (content.mjs).
// Same page structure, helpers and front end; every business fact comes from the Axis site data
// (src/data, exported to axis-data.json by export-axis.ts). Nothing else is claimed.
// Links inside this file use the ORIGINAL Nature's Pride URLs; build.mjs maps them to the new routes.
import * as cheerio from 'cheerio';
import fs from 'node:fs';
import { MEDIA_REMOVE, MEDIA_REPLACE } from './logo-images.mjs';
import { loadCatalogue } from './catalogue.mjs';

const D = JSON.parse(fs.readFileSync(new URL('./axis-data.json', import.meta.url), 'utf8'));
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const amp = (t) => String(t).replace(/&(?![a-z]+;|#\d+;)/g, '&amp;');

// ---------------------------------------------------------------------------
// Business facts (from src/data/site.ts)
// ---------------------------------------------------------------------------
const CO = D.SITE.name; // Axis Agro International Ltd
export const SITE_URL = 'https://www.axisagro.co.uk';
const TEL = D.SITE.phone, TEL_HREF = `tel:${D.SITE.phoneHref}`;
const EMAIL = D.SITE.emails.general, UGANDA = D.SITE.emails.uganda, OPS = D.SITE.emails.operations;
const RECAPTCHA_SITE_KEY = '6Lep0wUtAAAAACeFsAAPhGjt6xcNyA5OYojAptei'; // public site key (src/lib/recaptcha-client.ts)
// Placeholder for links to the contact form with a product pre-filled (query strings survive the URL rewriter this way)
const CONTACT_Q = 'AXIS-CONTACT';

// Photos from the reference site that show people, staff, growers or premises are never used.
// Each is swapped for one of Axis Agro's own photos (public/images).
export const AXIS_PHOTO = {
  gyegvccz: '/images/uganda-hills.webp', // branding shoot (child)
  l4rj2p5n: '/images/market-tropical.webp', // branding shoot (family meal)
  ntfpfqqz: '/images/avocado-table.webp', // branding shoot (cooking)
  thlneklh: '/images/uganda-green.webp', // staff aerial
  '5h2f2wer': '/images/axis-produce-loading.webp', // nursery, two men
  lxvlbijy: '/images/pineapple-field.webp', // nursery, two men
  '5y5kn2fg': '/images/coffee-cherries.webp', // grower
  oodnnj4d: '/images/container-port.webp', // grower picking avocados
  w5de0soj: '/images/banana-plantation.webp', // grower
  xuabc0dt: '/images/coffee-hills.webp', // couple in field
  wrffjtor: '/images/mango-pile.webp', // hands with mangoes
  mjnngs1n: '/images/sweetpotato.webp', // hands digging
  cighzxdm: '/images/axis-sacks-warehouse.webp', // facility aerial
};

// ---------------------------------------------------------------------------
// Routes: original page -> Axis page
// ---------------------------------------------------------------------------
const L = { // original URL aliases used throughout
  home: '/en', range: '/en/range', contact: '/en/contact', privacy: '/en/privacy',
  about: '/en/about-us', story: '/en/about-us/history', network: '/en/about-us/good-employership',
  sourcing: '/en/let-everyone-enjoy-healthy-food', uganda: '/en/let-everyone-enjoy-healthy-food/our-expertise',
  featured: '/en/let-everyone-enjoy-healthy-food/eat-me', quality: '/en/let-everyone-enjoy-healthy-food/certifications',
  trade: '/en/care-for-people-and-nature', supply: '/en/care-for-people-and-nature/well-being-of-our-growers',
  logistics: '/en/care-for-people-and-nature/climate-action', documents: '/en/care-for-people-and-nature/responsible-water-management',
  why: '/en/the-progressive-partner', growers: '/en/the-progressive-partner/our-growers',
  service: '/en/the-progressive-partner/our-customers', advantage: '/en/the-progressive-partner/facilitator-in-the-chain',
};

const PAGES = {
  'en.html': 'en.html',
  'en/contact.html': 'en/contact.html',
  'en/privacy.html': 'en/privacy.html',
  'en/about-us.html': 'en/about-us.html',
  'en/about-us/history.html': 'en/about-us/our-story.html',
  'en/about-us/good-employership.html': 'en/about-us/our-network.html',
  'en/let-everyone-enjoy-healthy-food.html': 'en/sourcing.html',
  'en/let-everyone-enjoy-healthy-food/our-expertise.html': 'en/sourcing/sourcing-in-uganda.html',
  'en/let-everyone-enjoy-healthy-food/eat-me.html': 'en/sourcing/featured-range.html',
  'en/let-everyone-enjoy-healthy-food/certifications.html': 'en/sourcing/quality-and-inspection.html',
  'en/care-for-people-and-nature.html': 'en/import-and-export.html',
  'en/care-for-people-and-nature/well-being-of-our-growers.html': 'en/import-and-export/who-we-supply.html',
  'en/care-for-people-and-nature/climate-action.html': 'en/import-and-export/logistics-and-freight.html',
  'en/care-for-people-and-nature/responsible-water-management.html': 'en/import-and-export/export-documentation.html',
  'en/the-progressive-partner.html': 'en/why-choose-us.html',
  'en/the-progressive-partner/our-growers.html': 'en/why-choose-us/growers-and-partners.html',
  'en/the-progressive-partner/our-customers.html': 'en/why-choose-us/customer-service.html',
  'en/the-progressive-partner/facilitator-in-the-chain.html': 'en/why-choose-us/competitive-advantage.html',
};

// Range: the Axis Agro product list (catalogue.txt), 19 categories
const CATALOGUE = loadCatalogue();
const PHOTO_DIR = new URL('./assets/catalogue/', import.meta.url);
const hasPhoto = (photo) => fs.existsSync(new URL(`${photo}.jpg`, PHOTO_DIR));
// Axis photo used when a product has no product photo yet, and the product photo shown on each homepage category slide
const CAT_FALLBACK = { 'fresh-fruits': '/images/tropical-basket.webp', 'fresh-vegetables': '/images/bell-peppers.webp', 'roots-and-tubers': '/images/sweetpotato.webp', 'leafy-vegetables': '/images/uganda-green.webp', coffee: '/images/coffee-hills.webp', cocoa: '/images/cocoa-pods.webp', 'herbs-and-spices': '/images/ginger-basket.webp', 'grains-and-cereals': '/images/maize.webp', 'beans-and-pulses': '/images/maize.webp', oilseeds: '/images/axis-sesame-hand.webp', nuts: '/images/macadamia.webp', tea: '/images/uganda-hills.webp', 'dried-fruits': '/images/dried-fruit-mix.webp', 'flours-and-powders': '/images/maize.webp', oils: '/images/axis-sesame-hand.webp', frozen: '/images/mango-pile.webp', 'purees-and-juices': '/images/mango-pile.webp', honey: '/images/uganda-green.webp', 'animal-feed': '/images/maize.webp' };
export const CAT_PHOTO = { 'fresh-fruits': 'mango', 'fresh-vegetables': 'bell-pepper', 'roots-and-tubers': 'sweet-potato', 'leafy-vegetables': 'spinach', coffee: 'green-coffee-beans', cocoa: 'cocoa-beans', 'herbs-and-spices': 'ginger-root', 'grains-and-cereals': 'maize-kernels', 'beans-and-pulses': 'kidney-bean', oilseeds: 'sesame-seeds', nuts: 'peanuts-in-shell', tea: 'black-tea-leaves', 'dried-fruits': 'dried-mango', 'flours-and-powders': 'cassava-flour', oils: 'coconut-oil', frozen: 'passion-fruit', 'purees-and-juices': 'orange', honey: 'honey-jar', 'animal-feed': 'alfalfa-pellets' };
const CATS = Object.fromEntries(CATALOGUE.map((c) => [c.slug, { slug: c.slug, label: c.label, name: c.label, caption: c.caption, intro: c.intro, image: CAT_FALLBACK[c.slug] }]));
const SUBCATS = {};
// Reference-site cut-out photos reused for the matching homepage category slides (index of the original slide)
const SLIDE_PHOTO = { 'fresh-fruits': 0, 'fresh-vegetables': 2, 'herbs-and-spices': 4 };

// Products
const PRODUCTS = CATALOGUE.flatMap((c) => c.products.map((p) => ({
  key: p.key, slug: p.slug, cat: p.cat, name: p.name, caption: p.caption,
  desc: p.desc, more: p.more, origin: 'Uganda and East Africa', originNote: 'Origin, producer group and pack-house are confirmed for each consignment.',
  varieties: p.varieties, listTitle: p.listTitle, grades: [], packing: [], season: '',
  photo: p.photo, img: hasPhoto(p.photo) ? `/dist/catalogue/${p.photo}.jpg` : CAT_FALLBACK[p.cat], imgAlt: p.name,
  confirm: 'Specifications, packing, volumes and availability are confirmed in writing for each enquiry.',
})));
for (const p of PRODUCTS) { p.src = `en/range/${p.key}.html`; p.out = `en/range/${p.cat}/${p.slug}.html`; }
const productByKey = new Map(PRODUCTS.map((p) => [p.key, p]));

const routes = new Map(Object.entries(PAGES));
const variantOf = new Map(); // product source rel -> product
let OKRA_TPL = null; // reference product page used as the template for every product page
export function init(allRels) {
  for (const rel of allRels) {
    if (/^en\/range\/exotic-vegetables\/okra@product_property=okra\.html$/.test(rel)) OKRA_TPL = rel;
    const s = rel.match(/^en\/range(\/[^@]+)?(@s=(Name|Recommended))?\.html$/);
    if (s) {
      const sub = (s[1] || '').slice(1);
      const suffix = s[2] || '';
      if (!sub) routes.set(rel, `en/range${suffix}.html`);
      else if (CATS[sub]) routes.set(rel, `en/range/${CATS[sub].slug}${suffix}.html`);
    }
  }
  if (!OKRA_TPL) OKRA_TPL = allRels.find((r) => /^en\/range\/exotic-vegetables\/okra@/.test(r));
  for (const p of PRODUCTS) { variantOf.set(p.src, p); routes.set(p.src, p.out); }
}

// Category listing pages, built from the berries listing as a template
export const EXTRA_LISTINGS = Object.keys(CATS).flatMap((slug) => ['', '@s=Name', '@s=Recommended'].map((q) => ({ rel: `en/range/${slug}${q}.html`, template: `en/range/berries${q}.html` })));
export function newProductPages() {
  return PRODUCTS.map((p) => ({ rel: p.src, template: OKRA_TPL }));
}

export const route = (rel) => routes.get(rel) ?? null;

// Where links to pages left out should point
export function fallback(rel) {
  if (variantOf.has(rel)) return variantOf.get(rel).out;
  if (/^en\/(news|newsletter)/.test(rel)) return 'en/contact.html';
  let r = rel.replace(/@.*\.html$/, '.html');
  while (r.includes('/')) {
    if (routes.has(r)) return routes.get(r);
    r = r.replace(/\/[^/]+\.html$/, '.html');
  }
  return routes.get(r) ?? 'en.html';
}

// Page titles and descriptions (output route -> [title, description])
const META = {
  'en.html': ['Ugandan Fresh Produce & Agricultural Commodities', `${CO} is a UK-based importer, exporter and wholesale supplier of fresh produce, coffee and agricultural commodities from Uganda and East Africa, supplying buyers in the UK, Europe and worldwide.`],
  'en/contact.html': ['Contact us', `Contact ${CO}: general enquiries ${EMAIL}, Uganda operations ${UGANDA}, logistics ${OPS}. Telephone ${TEL}.`],
  'en/privacy.html': ['Privacy & cookies', `How ${CO} handles personal data submitted through this website, and the cookies it uses.`],
  'en/about-us.html': ['About us', `${CO} connects Ugandan agricultural supply with buyers in the UK, across Europe and worldwide.`],
  'en/about-us/our-story.html': ['Our story', `Why ${CO} was founded, how it connects Ugandan supply with buyers in the UK, Europe and around the world, and where it is heading.`],
  'en/about-us/our-network.html': ['Our network', 'Sourcing partners, growers, cooperatives, pack-houses, processors and freight partners in Uganda, East Africa and the UK.'],
  'en/sourcing.html': ['Sourcing', 'How Axis Agro sources fresh produce, coffee and commodities in Uganda: partner selection, specifications, sampling, traceability and export preparation.'],
  'en/sourcing/sourcing-in-uganda.html': ['Sourcing in Uganda', "Uganda's agricultural regions, key export crops, rainfall seasons and the air and sea routes used to move produce to the UK, Europe and markets worldwide."],
  'en/sourcing/featured-range.html': ['Featured range', 'Fresh fruit, vegetables, roots, herbs and spices, green coffee, cocoa, oilseeds, grains, nuts and dried produce from Uganda.'],
  'en/sourcing/quality-and-inspection.html': ['Quality & inspection', 'Specifications agreed in writing, produce checked before loading and documents prepared for each consignment.'],
  'en/import-and-export.html': ['Import & export', 'Supply of Ugandan fresh produce and commodities to wholesalers, retailers, foodservice and commodity buyers in the UK, Europe and worldwide.'],
  'en/import-and-export/who-we-supply.html': ['Who we supply', 'Wholesalers and distributors, retailers and packers, foodservice suppliers, and coffee roasters, processors and commodity traders.'],
  'en/import-and-export/logistics-and-freight.html': ['Logistics & freight', 'Air freight from Entebbe, sea freight via Mombasa, cold-chain planning and export packaging coordinated by Axis Agro.'],
  'en/import-and-export/export-documentation.html': ['Export documentation', 'Phytosanitary certificates, certificates of origin, invoices, packing lists and transport documents, prepared at origin.'],
  'en/why-choose-us.html': ['Why choose us', 'A UK point of contact, sourcing knowledge on the ground in Uganda, clear specifications and coordinated logistics.'],
  'en/why-choose-us/growers-and-partners.html': ['Growers & partners', 'How Axis Agro works with smallholder growers, cooperatives and commercial farms in Uganda through trusted partners.'],
  'en/why-choose-us/customer-service.html': ['Customer service', 'UK-based communication, written specifications and honest information about availability, quality and timing.'],
  'en/why-choose-us/competitive-advantage.html': ['Competitive advantage', 'What buyers gain by sourcing Ugandan produce through Axis Agro rather than managing suppliers at origin themselves.'],
  'en/range.html': ['Our range', 'Fresh produce, green coffee, cocoa, oilseeds, grains, nuts and dried produce from Uganda and East Africa.'],
};

// ---------------------------------------------------------------------------
// Shared header / footer
// ---------------------------------------------------------------------------
const NAV = [
  { label: 'Our range', href: L.range },
  { label: 'Sourcing', href: L.sourcing, items: [['Sourcing in Uganda', L.uganda], ['Featured range', L.featured], ['Quality & inspection', L.quality]] },
  { label: 'Import & export', href: L.trade, items: [['Who we supply', L.supply], ['Logistics & freight', L.logistics], ['Export documentation', L.documents]] },
  { label: 'Why choose us', href: L.why, items: [['Growers & partners', L.growers], ['Customer service', L.service], ['Competitive advantage', L.advantage]] },
  { label: 'About us', href: L.about, items: [['Our story', L.story], ['Our network', L.network]] },
  { label: 'Contact', href: L.contact },
];

function navItems() {
  return NAV.map((n, i) => {
    if (!n.items) return `\t\t\t\t<li >\n<a href="${n.href}">${n.label}</a>\t\t\t\t</li>`;
    const id = `nav-1-${i + 1}`;
    const back = `\t\t\t\t\t\t\t<li>\n\t\t\t\t\t\t\t\t<label for="${id}" class="button keyboard-access">\n\t\t\t\t\t\t\t\t\t<span>Back</span>\n\t\t\t\t\t\t\t\t</label>\n\t\t\t\t\t\t\t</li>`;
    return `\t\t\t\t<li class="sub">
\t\t\t\t\t\t<input type="checkbox" id="${id}" />
\t\t\t\t\t\t<label for="${id}" class="button keyboard-access">
\t\t\t\t\t\t\t<span>${amp(n.label)}</span>
\t\t\t\t\t\t\t<i class="icon icon-arrow-right"></i>
\t\t\t\t\t\t</label>
\t\t\t\t\t\t<ul>
${back}
\t\t\t\t\t\t\t<li >
\t\t\t\t\t\t\t\t<a href="${n.href}">${amp(n.label)}</a>
\t\t\t\t\t\t\t</li>
${n.items.map(([t, h]) => `\t\t\t\t\t\t\t\t<li >\n\t\t\t\t\t\t\t\t\t<a href="${h}">${amp(t)}</a>\n\t\t\t\t\t\t\t\t</li>`).join('\n')}
${back}
\t\t\t\t\t\t</ul>
\t\t\t\t</li>`;
  }).join('\n');
}

function sharedChrome($) {
  $('html').attr('lang', 'en-GB');
  $('script[type="application/ld+json"]').remove();
  $('link[rel="alternate"][hreflang], link[rel="canonical"]').remove();
  $('meta[property^="og:"], meta[name^="twitter:"], meta[name="robots"]').remove();
  $('head').append('\n    <link rel="stylesheet" href="/dist/prototype-overrides.css" />\n');

  // Logo
  $('a.logo').text(CO);

  // Header slider
  $('.menu-slider h2.stylized-title').text('Fresh produce from Uganda');
  $('.menu-slider .video-links a').each((_, a) => {
    const $a = $(a);
    $a.attr('href', L.story).removeAttr('rel').removeAttr('data_modal_target');
    $a.contents().filter((_, n) => n.type === 'text').remove();
    $a.children('i').remove();
    $a.append('\n                                                            Our story\n                                                        ');
  });

  // No social media accounts are published for Axis Agro
  $('ul.social-media').remove();

  // Languages: English only
  $('ul.languages li').not('.active').remove();

  // Main navigation
  const $navUl = $('header nav ul.navigation');
  if ($navUl.length) {
    const $extra = $navUl.children('li.extra').clone();
    $extra.find('ul.extra-links').html(`\n                                            <li class="extra-link"><a href="${L.home}">Home</a></li>\n                                            <li class="extra-link"><a href="${CONTACT_Q}#enquiry">Request a quote</a></li>\n                                            <li class="extra-link"><a href="mailto:${EMAIL}">Email us</a></li>\n                                    `);
    $navUl.html('\n' + navItems() + '\n');
    $navUl.append($extra);
  }

  // Search: sends queries to the range page
  $('form.search[action="/en/search"]').attr('action', L.range);
  $('input[placeholder="Search for..."]').attr('placeholder', 'Search our range...');

  // Footer columns
  const $cols = $('footer .footer-block .column');
  if ($cols.length >= 3) {
    const c1 = $cols.eq(0), c2 = $cols.eq(1), c3 = $cols.eq(2);
    c1.find('h2').text('What we do');
    c1.find('ul.links').html(`\n                                        <li><a href="${L.range}">Our range</a></li>\n                                        <li><a href="${L.sourcing}">Sourcing</a></li>\n                                        <li><a href="${L.trade}">Import &amp; export</a></li>\n                                        <li><a href="${L.why}">Why choose us</a></li>\n                                `);
    c1.find('ul.buttons a').attr('href', L.story).text('Our story');
    c2.find('h2').text('Direct contact?');
    c2.find('ul.links').html(`\n                                        <li><a href="mailto:${EMAIL}">${EMAIL}</a></li>\n                                        <li><a href="mailto:${UGANDA}">${UGANDA}</a></li>\n                                        <li><a href="mailto:${OPS}">${OPS}</a></li>\n                                        <li><a href="${TEL_HREF}">Call ${TEL}</a></li>\n                                `);
    c2.find('ul.buttons a').attr('href', L.contact).text('More contact details');
    c3.find('h2').text('Get a quote');
    c3.find('ul.buttons').html(`\n                                        <li><a class="button secondary" href="${CONTACT_Q}#enquiry">Request a quote</a></li>\n                                        <li><a class="button secondary" href="${L.range}">Browse our range</a></li>\n                                `);
  }
  // Footer call to action (was newsletter sign-up)
  const $reg = $('.footer-registration-block');
  $reg.find('.footer-registration-block__text').html('\n                    <h2><span class="line">Ready to source from Uganda?</span></h2>\n<p>Tell us what you need and we will reply with availability, specifications and terms.</p>            ');
  $reg.find('.footer-registration-block__button a').attr('href', L.contact).text('Get in touch');
  // Legal
  $('footer ul.legal li').first().text(`© 2026 ${D.SITE.legalName}. ${D.SITE.registration}.`);
}

// ---------------------------------------------------------------------------
// Helpers for page content
// ---------------------------------------------------------------------------
const P = (arr) => arr.map((t) => `<p>${t}</p>`).join('\n');
let $; // current page (set in applyContent; used by the helpers below)

function intro($, { h1, caption, ps }) {
  const $box = $('section#intro').find('h1').first().parent();
  $box.find('h1').first().text(h1);
  $box.children('p').remove();
  let html = '';
  if (caption) html += `\n<p class="caption">${caption}</p>`;
  if (ps) html += '\n' + P(ps);
  $box.find('h1').first().after(html);
}

// Find the section whose first heading starts with `match`
function sec($, match) {
  const $h = $('main h2, main h3').filter((_, h) => $(h).text().trim().startsWith(match)).first();
  if (!$h.length) { console.warn(`  [content] heading not found: "${match}"`); return $(); }
  return $h.closest('section');
}

// Rewrite a text section: heading, optional caption, paragraphs, list, buttons
function fill($s, { h2, caption, ps, list, buttons, id }) {
  if (!$s.length) return;
  const $h = $s.find('h2').first();
  const $box = $h.parent();
  if (h2 !== undefined) $h.text(h2);
  $box.children('p, ul:not(.buttons):not(.info-links)').remove();
  let html = '';
  if (caption) html += `\n<p class="caption">${caption}</p>`;
  if (ps) html += '\n' + P(ps);
  if (list) html += `\n<ul>\n${list.map((t) => `<li>${t}</li>`).join('\n')}\n</ul>`;
  $h.after(html);
  if (buttons !== undefined) {
    const $ul = $box.children('ul.buttons');
    if (!buttons.length) $ul.remove();
    else {
      const $tpl = $ul.children('li').first().clone();
      $ul.empty();
      for (const [t, href, ext] of buttons) {
        const $li = $tpl.clone();
        const $a = $li.find('a').first().attr('href', href).text(t);
        if (ext) $a.attr('target', '_blank').attr('rel', 'noopener'); else $a.removeAttr('target');
        $a.attr('class', 'button ');
        $ul.append($li);
      }
    }
  }
  if (id) $s.attr('id', id);
}

// Rewrite image tiles (.info-shortcut) inside a section
function tiles($s, items) {
  const $t = $s.find('.info-shortcut');
  $t.each((i, el) => {
    const it = items[i];
    const $el = $(el);
    if (!it) { ($el.closest('.swiper-slide').length ? $el.closest('.swiper-slide') : $el).remove(); return; }
    $el.find('h3').first().text(it[0]);
    if (it[1]) $el.find('span.button').first().text(it[1]);
    $el.find('a').first().attr('href', it[2]);
    if (it[3]) setPhoto($el.find('img').first(), it[3]);
  });
}

// Point an <img> (and its <picture>) at one of Axis Agro's own photos
function setPhoto($img, src) {
  if (!$img.length) return;
  $img.closest('picture').find('source').remove();
  $img.attr('src', src).removeAttr('srcset').removeAttr('sizes').removeAttr('data-src').removeAttr('data-srcset');
  $img.css('object-fit', 'cover');
}

function infoLinks($s, items) {
  const $ul = $s.find('ul.info-links');
  const $tpl = $ul.children('li').first().clone();
  $ul.empty();
  for (const [t, href] of items) { const $li = $tpl.clone(); $li.find('a').attr('href', href).text(`\n${t}\n`); $ul.append($li); }
}

// Unlink a video thumbnail that opened a reference-site video
function unlinkVideo($fig) {
  $fig.each((_, f) => {
    const $f = $(f);
    const $a = $f.children('a[rel="modal"], a[data_modal_target]');
    if ($a.length) { $a.replaceWith($a.contents()); }
    $f.removeClass('video');
  });
}

const catList = (slugs) => slugs.map((s) => CATS[s].label.toLowerCase()).join(', ');

// ---------------------------------------------------------------------------
// Page builders
// ---------------------------------------------------------------------------
const PAGE_BUILDERS = {
  'en.html'($) {
    const $cap = $('figure.header .caption-wrapper');
    $cap.find('h1').text('Fresh from Uganda, to the world');
    const $btns = $cap.find('.buttons a');
    $btns.eq(0).attr('href', L.range).text('Our range');
    $btns.eq(1).attr('href', L.contact).removeAttr('rel').removeAttr('data_modal_target');
    $btns.eq(1).contents().filter((_, n) => n.type === 'text').remove();
    $btns.eq(1).children('i').remove();
    $btns.eq(1).append('\n\t\t\t\t\t\t\tGet in touch\n\t\t\t\t\t\t');
    $('video').contents().filter((_, n) => n.type === 'text').each((_, n) => { if (n.data.trim()) n.data = '\n\tYour browser does not support the video tag.\n'; });

    // Category slider: one slide per Axis category
    const $slider = $('section.category-slider');
    $slider.find('h2 .line').text('Our range');
    const $slides = $slider.find('.category-slider__slide');
    const pics = $slides.map((_, a) => $(a).find('figure picture').first().clone()).get();
    const $tpl = $slides.first().clone();
    const $container = $slider.find('.category-slider__slider').first();
    const $wrapTpl = $slides.first().parent().is('.slide') ? $slides.first().parent().clone().empty() : null;
    $container.empty();
    for (const [slug, c] of Object.entries(CATS)) {
      const $s = $tpl.clone();
      $s.attr('href', `/en/range/${slug}`);
      $s.find('h3 .line').text(c.label);
      $s.find('.category-slider__caption').text(c.caption);
      const $pic = $s.find('figure picture').first();
      if (SLIDE_PHOTO[slug] !== undefined && pics[SLIDE_PHOTO[slug]]) $pic.replaceWith(pics[SLIDE_PHOTO[slug]].clone());
      else $pic.replaceWith(`<img alt="${esc(c.label)}" src="/dist/categories/${slug}.webp" width="420" height="420" loading="lazy">`);
      $s.find('img').attr('alt', c.label);
      if ($wrapTpl) $container.append($wrapTpl.clone().append($s)); else $container.append($s);
    }
    tiles($('section.info-banner-block'), [
      ['Sourcing', 'Learn more', L.sourcing, '/images/axis-produce-loading.webp'],
      ['Import & export', 'Learn more', L.trade, '/images/container-port.webp'],
      ['Why choose us', 'Learn more', L.why, '/images/coffee-hills.webp'],
    ]);
    tiles($('main section.info-block').last(), [
      ['Our featured range', 'View the range', L.featured],
      ['Get in touch today', 'Contact us', L.contact],
    ]);
  },

  'en/about-us.html'($) {
    intro($, { h1: 'About us', ps: [
      `${CO} is a UK-based importer, exporter and wholesale supplier of fresh produce and agricultural commodities.`,
      'We source through trusted partners in Uganda and East Africa for buyers in the UK, across Europe and worldwide.',
      'Our range covers fresh fruit and vegetables, roots and tubers, herbs and spices, green coffee, cocoa, oilseeds, grains and pulses, nuts and dried produce.',
    ] });
    unlinkVideo($('section#intro figure'));
    fill(sec($, 'Vision'), { h2: 'What we do', ps: ['We give buyers in the UK, Europe and around the world a direct, accountable link to Ugandan produce, from sourcing and specifications to documents and freight.'] });
    fill(sec($, 'Mission'), { h2: 'How we work', ps: ['Our UK team turns each enquiry into a written sourcing brief. Our team in Uganda checks it with partners and growers, and we confirm what can be supplied before it is promised.'] });
    const $stand = sec($, 'What we stand for');
    fill($stand, { h2: 'What we stand for', ps: ['Integrity, quality, partnership and responsibility. We describe products accurately, agree specifications in writing and favour long-term relationships with growers and buyers over one-off trades.'] });
    infoLinks($stand, [['Sourcing', L.sourcing], ['Import &amp; export', L.trade], ['Why choose us', L.why]]);
    tiles($stand, [['Sourcing', 'Learn more', L.sourcing], ['Import & export', 'Learn more', L.trade], ['Why choose us', 'Learn more', L.why]]);
    const $more = sec($, 'More about');
    $more.find('h2').first().text(`More about ${D.SITE.shortName}`);
    tiles($more, [['Our story', 'Timeline', L.story], ['Our network', 'Discover more', L.network]]);
  },

  'en/about-us/history.html'($) {
    intro($, { h1: 'Our story', ps: ['Uganda grows exceptional produce, yet much of it reaches international buyers through long, opaque chains. Axis Agro was created to give buyers clear answers on availability, specifications and documents.'] });
    const $all = $('section.timeline-block');
    const pic = (i) => $all.eq(i).children('figure').html();
    const entries = [
      { from: 2, img: 2, year: '2022', ps: [`${CO} was established in the United Kingdom.`] },
      { from: 3, img: 7, year: 'Origin', ps: ['Relationships built with sourcing partners, growers and exporters in Uganda.'] },
      { from: 4, img: 4, year: 'Supply', ps: ['Supply to wholesale buyers in the UK, and exports to buyers across Europe and the rest of the world.'] },
      { from: $all.length - 1, img: $all.length - 1, year: 'Today', ps: ['A broader catalogue, from coffee and fruit to spices, oilseeds, grains and processed produce, and a focus on planned, recurring supply programmes.'] },
    ];
    const keep = new Set();
    entries.forEach((e, n) => {
      const $s = $all.eq(e.from);
      keep.add(e.from);
      const anchor = e.year.toLowerCase();
      $s.children('a.anchor').attr('name', anchor);
      $s.children('a.timeline-year').attr('href', `#${anchor}`).text(e.year);
      const $box = $s.children('.container');
      $box.empty().append(`\n<h2>${e.year}</h2>\n${P(e.ps)}\n`);
      if (e.img !== e.from) $s.children('figure').html(pic(e.img));
      $s.removeClass('timeline-start timeline-end');
      if (n === 0) $s.addClass('timeline-start');
      if (n === entries.length - 1) $s.addClass('timeline-end');
    });
    $all.each((i, s) => { if (!keep.has(i)) $(s).remove(); });
  },

  'en/about-us/good-employership.html'($) {
    intro($, { h1: 'Our network', ps: ['Sourcing partners, growers, cooperatives, pack-houses, processors and freight partners in Uganda, East Africa and the UK.'] });
    fill(sec($, 'Passion for'), { h2: 'Who is in our network', ps: [
      `<strong>Sourcing partners in Uganda:</strong> ${D.SITE.sourcingPartners.map((s) => s.name).join(' and ')}.`,
      '<strong>Growers &amp; cooperatives:</strong> smallholders, outgrower groups and commercial farms across Uganda.',
      '<strong>Pack-houses &amp; processors:</strong> grading, packing, drying and milling partners at origin.',
      '<strong>Freight forwarders:</strong> air and sea freight partners via Entebbe and Mombasa.',
    ] });
    fill(sec($, 'Working conditions'), { h2: 'How the network works together', ps: ['When a buyer enquires, our UK team translates the request into a sourcing brief. Our operations team in Uganda checks it with partners and growers, confirms realistic volumes and quality, and organises preparation and packing.', 'Freight partners are booked once the product and timing are confirmed, and documents are prepared in parallel so that consignments clear smoothly at destination.'] });
    sec($, "Let's bootcamp").remove();
    sec($, 'Career progress').remove();
  },

  'en/contact.html'($) {
    intro($, { h1: 'Get in touch with us', caption: 'We will be happy to help you.', ps: ['Tell us the product, grade, volume, timing and delivery point you need, and we will reply in writing with availability, specifications and terms.'] });
    $('section#intro').find('h1').parent().append($('section#intro dl.anchor-list'));
    const $addr = sec($, 'Address details');
    $addr.find('h2').first().text('Company details');
    $addr.find('p.caption').text(CO);
    const $tables = $addr.find('table');
    $tables.eq(0).find('tbody').html(`\n<tr>\n<th rowspan="3">Company</th>\n<td>${D.SITE.legalName}</td>\n</tr>\n<tr>\n<td>${D.SITE.registration}</td>\n</tr>\n<tr>\n<td>Registered office address available on request</td>\n</tr>\n`);
    $tables.eq(1).find('tbody').html(`\n<tr>\n<th>Telephone</th>\n<td><a href="${TEL_HREF}">${TEL}</a></td>\n</tr>\n<tr>\n<th>General enquiries</th>\n<td><a href="mailto:${EMAIL}">${EMAIL}</a></td>\n</tr>\n<tr>\n<th>Uganda operations</th>\n<td><a href="mailto:${UGANDA}">${UGANDA}</a></td>\n</tr>\n<tr>\n<th>Logistics</th>\n<td><a href="mailto:${OPS}">${OPS}</a></td>\n</tr>\n`);
    $addr.find('ul.buttons').remove();
    const topics = ['General enquiry', 'Product availability', 'Supplier / sourcing partnership', 'Logistics & documentation', 'Media or other'];
    const $form = $('section.form-block .content');
    $('section.form-block').attr('id', 'enquiry');
    $form.find('h2').first().text('Send us your enquiry');
    $form.find('p.caption').first().text('Quotations, product availability and anything else').after(`
<div class="hbspt-form prototype-form">
<form class="hs-form" novalidate data-axis-form="contact">
<div class="hs-form-field hs-fieldtype-text"><label for="ax-name"><span>Name *</span></label><div class="input"><input id="ax-name" class="hs-input" type="text" name="name" autocomplete="name" required maxlength="120"></div></div>
<div class="hs-form-field hs-fieldtype-text"><label for="ax-company"><span>Company</span></label><div class="input"><input id="ax-company" class="hs-input" type="text" name="company" autocomplete="organization" maxlength="160"></div></div>
<div class="hs-form-field hs-fieldtype-text"><label for="ax-email"><span>Email *</span></label><div class="input"><input id="ax-email" class="hs-input" type="email" name="email" autocomplete="email" required maxlength="200"></div></div>
<div class="hs-form-field hs-fieldtype-phonenumber"><label for="ax-phone"><span>Telephone</span></label><div class="input"><input id="ax-phone" class="hs-input" type="tel" name="phone" autocomplete="tel" maxlength="30"></div></div>
<div class="hs-form-field hs-fieldtype-text"><label for="ax-country"><span>Country</span></label><div class="input"><input id="ax-country" class="hs-input" type="text" name="country" autocomplete="country-name" maxlength="80"></div></div>
<div class="hs-form-field hs-fieldtype-select"><label for="ax-topic"><span>Topic *</span></label><div class="input"><select id="ax-topic" class="hs-input" name="topic" required>${topics.map((t) => `<option>${amp(t)}</option>`).join('')}</select></div></div>
<div class="hs-form-field hs-fieldtype-textarea"><label for="ax-message"><span>Message *</span></label><div class="input"><textarea id="ax-message" class="hs-input" name="message" required minlength="10" maxlength="4000"></textarea></div></div>
<div class="hs-form-field hs-fieldtype-booleancheckbox axis-consent"><label for="ax-privacy"><input id="ax-privacy" type="checkbox" name="privacy" required> <span>I have read the <a href="${L.privacy}">privacy notice</a> and agree to Axis Agro using these details to reply to my enquiry. *</span></label></div>
<div class="axis-hp" aria-hidden="true"><label for="ax-fax">Fax</label><input id="ax-fax" type="text" name="fax" tabindex="-1" autocomplete="off"></div>
<div class="hs_submit"><div class="actions"><input type="submit" class="hs-button primary large" value="Send"></div></div>
<p class="prototype-form-note" role="status" hidden></p>
<p class="prototype-form-error" role="alert" hidden></p>
<p class="pef-recaptcha-terms">This site is protected by reCAPTCHA and the Google <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Privacy Policy</a> and <a href="https://policies.google.com/terms" target="_blank" rel="noopener">Terms of Service</a> apply. See our <a href="${L.privacy}">privacy notice</a>.</p>
</form>
</div>`);
  },

  'en/privacy.html'($) {
    intro($, { h1: 'Privacy policy', ps: ['Privacy &amp; cookie statement'] });
    const mail = `<a href="mailto:${EMAIL}">${EMAIL}</a>`;
    fill(sec($, 'Privacy policy by'), { h2: 'Privacy notice', ps: [
      `<strong>Who we are.</strong> ${D.SITE.legalName} ("Axis Agro", "we") is the controller of personal data collected through this website. Contact: ${mail}, ${TEL}. ${D.SITE.registration}; registered office address available on request.`,
      '<strong>What we collect.</strong> Through the enquiry form: your name, company, email, telephone, country, topic and message. Technical data: your IP address, used briefly in memory for rate limiting and never stored by us, the reCAPTCHA risk score and standard server logs kept by our hosting provider.',
      '<strong>Why we use it.</strong> To respond to your enquiry and prepare quotations (steps taken at your request before entering a contract, and our legitimate interest in responding to business enquiries); to protect the website from spam and abuse; and to keep records of commercial correspondence. We do not sell your data, we do not use it for automated decision-making, and we only send marketing if you separately ask us to.',
      "<strong>Who we share it with.</strong> Vercel Inc. (website hosting); Resend (email delivery: enquiries are delivered to our team by email and held in our business mailbox); Google (reCAPTCHA spam protection, subject to Google's privacy policy); and logistics, inspection or sourcing partners, only where needed to prepare your quotation and with the minimum information necessary. Some providers may process data outside the UK; where they do, we rely on appropriate safeguards such as the UK International Data Transfer Addendum or adequacy regulations.",
      '<strong>How long we keep it.</strong> Enquiries that do not lead to a contract are kept for up to 24 months and then deleted. Records relating to contracts are kept for as long as required for legal, tax and accounting purposes (typically six years).',
      `<strong>Your rights.</strong> Under UK data protection law you can ask to access, correct, delete or restrict use of your personal data, object to processing based on legitimate interests and request data portability. Email ${mail}. You can also complain to the Information Commissioner's Office (ico.org.uk).`,
    ] });
    fill(sec($, 'Cookie statement'), { h2: 'Cookie statement', ps: [
      'This website does not use analytics or advertising cookies.',
      'Your cookie choice is stored in your own browser so the notice is not shown again. Google reCAPTCHA, which protects our enquiry form from spam, may set its own cookies. You can change your choice at any time under Cookie settings at the bottom of every page.',
    ] });
    // Photo credits: product photos from Pixabay (Pixabay Content License)
    const credFile = new URL('credits.json', PHOTO_DIR);
    const credits = fs.existsSync(credFile) ? JSON.parse(fs.readFileSync(credFile, 'utf8')) : {};
    const used = new Set(PRODUCTS.filter((p) => p.img.startsWith('/dist/catalogue/')).map((p) => p.photo));
    const rows = Object.entries(credits).filter(([k]) => used.has(k)).sort().map(([, c]) => `<a href="${esc(c.page)}" target="_blank" rel="noopener">${esc(c.title)}</a> by ${esc(c.artist || 'Pixabay contributor')}, ${esc(c.license)}`);
    if (rows.length) {
      const $cookie = sec($, 'Cookie statement');
      const $cr = $cookie.clone();
      $cookie.after($cr);
      fill($cr, { h2: 'Photo credits', id: 'photo-credits', ps: ['Product photos are from Pixabay, used under the Pixabay Content License, with the background cleaned and the photo cropped. Other photos are Axis Agro\'s own.'], list: rows });
    }
  },

  'en/let-everyone-enjoy-healthy-food.html'($) {
    intro($, { h1: 'Sourcing', ps: ['We source fresh produce, coffee and commodities in Uganda through trusted partners, growers and exporters, and confirm what can be supplied before it is promised to a buyer.'] });
    $('section#intro figure.video').remove();
    fill(sec($, 'Our assortment'), { h2: 'Our range', ps: [`From avocados, pineapples and passion fruit to green coffee, cocoa, sesame and vanilla, our range covers ${catList(Object.keys(CATS))}.`], buttons: [['Our range', L.range]] });
    const $exp = sec($, 'Our expertise');
    fill($exp, { h2: 'Our sourcing process', ps: ['Brief, partner check, sampling, preparation, pre-shipment checks and shipment: every enquiry follows the same written process.'] });
    const a = [['Sourcing in Uganda', `${L.uganda}#sourcing-in-uganda`], ['Moving produce out of Uganda', `${L.uganda}#moving-produce`], ['Traceability', `${L.uganda}#traceability`]];
    infoLinks($exp, a);
    tiles($exp, a.map(([t, h]) => [t, 'Learn more', h]));
    fill(sec($, 'EAT ME'), { h2: 'Featured range', ps: ['Fresh fruit and vegetables, roots and traditional produce, herbs and spices, green coffee, cocoa, oilseeds, grains, nuts and dried produce.'], buttons: [['View the featured range', L.featured]] });
    fill(sec($, 'Certification'), { h2: 'Quality &amp; inspection', ps: ['Specifications are agreed in writing and checked before loading. Certificates are provided only when a producer holds them for the lot supplied.'], buttons: [['Learn more', L.quality]] });
    tiles(sec($, 'Discover more'), [['Who we supply', 'Learn more', L.supply], ['Import & export', 'Learn more', L.trade]]);
  },

  'en/let-everyone-enjoy-healthy-food/our-expertise.html'($) {
    intro($, { h1: 'Sourcing in Uganda', ps: ["Uganda's equatorial climate and two rainy seasons give many crops two harvests a year, with harvest windows that complement European seasons."] });
    fill(sec($, 'Intensive quality'), { h2: 'Growing regions and crops', id: 'sourcing-in-uganda', ps: [
      '<strong>Central &amp; Lake Victoria basin:</strong> Robusta coffee, vanilla, pineapples, matooke, fruit and vegetables.',
      '<strong>Eastern (Mt Elgon, Mbale):</strong> Bugisu Arabica coffee, bananas and vegetables.',
      '<strong>Western (Rwenzori, Bundibugyo):</strong> Arabica coffee, cocoa and matooke.',
      '<strong>Northern Uganda:</strong> sesame, sunflower, groundnuts, shea and soybeans.',
      'Indicative only: specific sourcing locations are confirmed per enquiry.',
    ] });
    fill(sec($, 'Unique ripening'), { h2: 'Moving produce out of Uganda', id: 'moving-produce', ps: ['Uganda is landlocked. Perishable produce is usually air-freighted from Entebbe International Airport, about 40 km from Kampala.', 'Bagged commodities such as coffee, cocoa and sesame typically travel by road or rail along the Northern Corridor to the Port of Mombasa in Kenya, and from there by sea.'] });
    fill(sec($, 'Progressive mindset'), { h2: 'Traceability', id: 'traceability', ps: ['Each consignment is linked to its producer group, pack-house or processor, lot marks and shipping documents, so buyers receive the country and region of origin, lot references and copies of any certificates held for that lot.'] });
    tiles(sec($, 'Discover more'), [['Why choose us', 'Learn more', L.why], ['Import & export', 'Learn more', L.trade]]);
  },

  'en/let-everyone-enjoy-healthy-food/eat-me.html'($) {
    intro($, { h1: 'Featured range', ps: ['A selection of the produce and commodities we supply. Products are marked Core range or Sourcing enquiry so buyers know what to expect; please contact us for current availability.'] });
    $('section#intro figure.video').remove();
    fill(sec($, 'New EAT ME'), { h2: 'Fresh fruit &amp; vegetables', ps: [CATS['fresh-fruits'].intro, CATS['fresh-vegetables'].intro, CATS['leafy-vegetables'].intro] });
    fill(sec($, 'Excitingly Good'), { h2: 'Roots, herbs &amp; spices', ps: [CATS['roots-and-tubers'].intro, CATS['herbs-and-spices'].intro] });
    fill(sec($, 'Inspiring consumers'), { h2: 'Coffee, cocoa, tea &amp; commodities', ps: [CATS.coffee.intro, CATS.cocoa.intro, CATS.tea.intro, `${CATS['grains-and-cereals'].intro} ${CATS['beans-and-pulses'].intro} ${CATS.oilseeds.intro}`] });
    fill(sec($, 'Building category'), { h2: 'Processed &amp; value-added', ps: [`${CATS.nuts.intro} ${CATS['dried-fruits'].intro}`, `${CATS['flours-and-powders'].intro} ${CATS.oils.intro}`, `${CATS.frozen.intro} ${CATS['purees-and-juices'].intro} ${CATS.honey.intro} ${CATS['animal-feed'].intro} Grades, volumes and packing are agreed for each programme.`], buttons: [['Contact us', L.contact]] });
    fill(sec($, 'Discover the world'), { h2: 'Explore our range', ps: ['Browse product information for every category we supply.'], buttons: [['Our range', L.range]] });
  },

  'en/let-everyone-enjoy-healthy-food/certifications.html'($) {
    intro($, { h1: 'Quality &amp; inspection', ps: ['Every consignment carries our name, so quality is agreed, checked and documented.'] });
    fill(sec($, 'IFS Food'), { h2: 'Agreed in writing', caption: 'Specifications', ps: ['Grade, size, count, moisture, packing and labelling are agreed in writing before shipment.'], buttons: [] });
    fill(sec($, 'IFS Broker'), { h2: 'Checked before loading', caption: 'Inspection', ps: ['Grade and size, condition, moisture and maturity, packing and marks are checked before loading. Laboratory tests for residues, aflatoxin or microbiology, and independent third-party inspection, are arranged on request.'], buttons: [] });
    fill(sec($, 'SKAL'), { h2: 'Certificates we can evidence', caption: 'Compliance', ps: ['Certificates are provided only when a producer holds them for the lot supplied. We never claim certifications we cannot evidence.'], buttons: [] });
    for (const h of ['BREEAM', 'On the way to PlanetProof', 'GLOBALG.A.P.']) sec($, h).remove();
  },

  'en/care-for-people-and-nature.html'($) {
    intro($, { h1: 'Import &amp; export', ps: [`${CO} supplies Ugandan fresh produce and commodities to wholesalers, retailers, foodservice suppliers and commodity buyers in the UK, Europe and worldwide, by carton, pallet or container.`] });
    unlinkVideo($('section#intro figure'));
    fill(sec($, 'sustainability report'), { h2: 'Export documentation', ps: ['Phytosanitary certificates, certificates of origin, invoices, packing lists and transport documents are prepared at origin to match the destination requirements.'], buttons: [['Export documentation', L.documents]] });
    const $cols = sec($, 'Care for People');
    const $c = $cols.find('.column');
    $c.eq(0).find('h2').text('UK, European & worldwide buyers');
    $c.eq(0).children('p').replaceWith('<p>Wholesalers, distributors, retailers, foodservice suppliers, roasters, processors and traders.</p>');
    $c.eq(0).find('ul.arrows').remove();
    $c.eq(0).append(`<ul class="arrows">\n<li><a href="${L.supply}">Who we supply</a></li>\n</ul>`);
    $c.eq(1).find('h2').text('Logistics & freight');
    $c.eq(1).children('p').replaceWith('<p>Air freight from Entebbe, sea freight via Mombasa and cold-chain planning with experienced forwarders.</p>');
    $c.eq(1).find('ul.arrows').remove();
    $c.eq(1).append(`<ul class="arrows">\n<li><a href="${L.logistics}">Logistics &amp; freight</a></li>\n</ul>`);
    sec($, 'Doing good business').remove();
    fill(sec($, "Nature's Pride Foundation"), { h2: 'Our network', ps: ['Sourcing partners, growers, pack-houses, processors and freight partners in Uganda, East Africa and the UK.'], buttons: [['Our network', L.network]] });
    tiles(sec($, 'Discover more'), [['Growers & partners', 'Learn more', L.growers], ['Get in touch today', 'Contact us', L.contact]]);
  },

  'en/care-for-people-and-nature/well-being-of-our-growers.html'($) {
    intro($, { h1: 'Who we supply', ps: ['Our customers range from wholesalers and distributors to retailers, foodservice suppliers and commodity buyers.'] });
    fill(sec($, 'Improving social'), { h2: 'Wholesalers &amp; distributors', ps: ['Flexible volumes by carton, pallet or full container, recurring weekly, monthly or seasonal programmes, and consistent packing and documents.'] });
    fill(sec($, 'The role of certification'), { h2: 'Retailers &amp; packers', ps: ['Agreed carton sizes, labels and marks, with grading to the specification your customers expect.'] });
    fill(sec($, 'The importance of'), { h2: 'Foodservice', ps: ['Practical pack sizes and specialty ingredients such as passion fruit, soursop, vanilla and fresh turmeric, with steady supply for menu planning.'] });
    fill(sec($, 'The human aspect'), { h2: 'Roasters, processors &amp; traders', ps: ['Screen-graded Robusta and Arabica green coffee, cocoa, oilseeds, grains and pulses, with sample-led contracting.'] });
    sec($, 'Working on WASH').remove();
    tiles($('main section.info-block').last(), [['Logistics & freight', 'Learn more', L.logistics], ['Import & export', 'Learn more', L.trade]]);
  },

  'en/care-for-people-and-nature/climate-action.html'($) {
    intro($, { h1: 'Logistics &amp; freight', ps: ['We coordinate air freight, sea freight, cold chain and packaging for produce from Uganda and East Africa.'] });
    fill(sec($, 'Validated CO2'), { h2: 'Air freight', ps: ['For perishable and high-value produce, usually from Entebbe International Airport (EBB).'] });
    fill(sec($, 'CO2 emission reduction by'), { h2: 'Sea freight', ps: ['FCL and LCL, dry and reefer containers, usually via the Port of Mombasa in Kenya, with Dar es Salaam in Tanzania as an alternative.'], buttons: [] });
    fill(sec($, 'CO2 emission reduction in'), { h2: 'Cold chain', ps: ["Pre-cooling, reefer or air freight planned around each product's handling needs."] });
    fill(sec($, 'Sea freight'), { h2: 'Packaging', ps: ['Cartons, bags and pallets agreed for each programme, with labels and lot marks that link packages to their consignment.'] });
    sec($, 'Sustainable packaging').remove();
    sec($, 'Reducing food waste').remove();
    tiles(sec($, 'Discover more'), [['Our range', 'View the range', L.range], ['Get in touch today', 'Contact us', L.contact]]);
  },

  'en/care-for-people-and-nature/responsible-water-management.html'($) {
    intro($, { h1: 'Export documentation', ps: ['The documents that accompany agricultural exports from Uganda, prepared at origin to match the requirements of the UK, the EU and each destination market.'] });
    unlinkVideo($('section#intro figure'));
    fill(sec($, 'Water audits'), { h2: 'Documents prepared at origin', ps: ['Phytosanitary certificates, certificates of origin, commercial invoices, packing lists, and air waybills or bills of lading, each referencing the lot supplied.'] });
    fill(sec($, 'Value chain'), { h2: 'Importing to the UK, Europe and beyond', ps: ['We coordinate with your customs agent or ours and keep you updated through to arrival. This is general guidance, not legal or customs advice: importers remain responsible for complying with the current rules of the destination country.'], buttons: [] });
    fill(sec($, 'Collective action for'), { h2: 'Delivery to your premises', ps: ['Shipment updates through to arrival, and delivery to your premises where agreed.'], buttons: [['Contact us', L.contact]] });
    tiles(sec($, 'Discover more'), [['Who we supply', 'Learn more', L.supply], ['Get in touch today', 'Contact us', L.contact]]);
  },

  'en/the-progressive-partner.html'($) {
    intro($, { h1: 'Why choose us', ps: ['A UK point of contact, knowledge on the ground in Uganda, clear specifications and coordinated logistics.'] });
    const $g = sec($, 'Our growers');
    fill($g, { h2: 'Growers &amp; partners', ps: ['We work with smallholders, cooperatives and commercial farms in Uganda through trusted partners.'] });
    infoLinks($g, [['Growers &amp; partners', L.growers], ['Sourcing in Uganda', L.uganda]]);
    tiles($g, [['Growers & partners', 'Learn more', L.growers], ['Sourcing in Uganda', 'Learn more', L.uganda]]);
    const $c = sec($, 'Our customers');
    fill($c, { h2: 'Customer service', ps: ['Commercial terms, documents and communication are handled from the United Kingdom, and everything that matters is agreed in writing.'] });
    infoLinks($c, [['Customer service', L.service], ['Quality &amp; inspection', L.quality], ['Who we supply', L.supply]]);
    tiles($c, [['Customer service', 'Learn more', L.service], ['Quality & inspection', 'Learn more', L.quality], ['Who we supply', 'Learn more', L.supply]]);
    fill(sec($, 'Facilitator'), { h2: 'Competitive advantage', ps: ['No need to vet and manage multiple suppliers in Uganda yourself: specifications, documents and freight are coordinated for you.'], buttons: [['Learn more', L.advantage]] });
    tiles(sec($, 'Discover more'), [['Import & export', 'Learn more', L.trade], ['Sourcing', 'Learn more', L.sourcing]]);
  },

  'en/the-progressive-partner/our-growers.html'($) {
    intro($, { h1: 'Growers &amp; partners', ps: ['Good produce starts with the right partners, and long-term relationships matter.'] });
    fill(sec($, 'What do we ask'), { h2: 'Who grows our produce', ps: ['<strong>Smallholders:</strong> family farms growing coffee, cocoa, fruit, spices and staples alongside food crops.', '<strong>Cooperatives:</strong> groups that aggregate, process and market produce for their members.', '<strong>Commercial farms:</strong> larger operations for crops such as pineapple and some vegetables.'] });
    fill(sec($, 'What do we offer'), { h2: 'What we aim to offer growers', ps: ['Clear quality requirements communicated before harvest, steady demand through recurring buyer programmes where possible, feedback on quality so growers can improve, and fair commercial dealings through our partners.', 'We do not publish farmer counts, income figures or impact statistics that we cannot evidence.'] });
    tiles(sec($, 'Discover more'), [['Sourcing in Uganda', 'Learn more', L.uganda], ['Our range', 'View the range', L.range]]);
  },

  'en/the-progressive-partner/our-customers.html'($) {
    intro($, { h1: 'Customer service', ps: ['Buyers told us it was hard to get clear answers on availability, specifications and documents, and harder still to know who was accountable when something changed.', 'That is the service we set out to provide.'] });
    fill(sec($, 'Sustainable packaging'), { h2: 'A UK point of contact', ps: ['Commercial terms, documents and communication are handled from the United Kingdom.'] });
    fill(sec($, 'Category management'), { h2: 'Clear specifications', ps: ['Quotations state what is confirmed and what still needs confirmation, and specifications are agreed in writing before shipment.'] });
    const $m = sec($, 'Marketing');
    $m.find('h2').first().text('Honest availability');
    $m.find('h2').first().nextAll('p').first().replaceWith('<p>Problems are reported promptly with options, not excuses. Choose the mailbox that best fits your enquiry.</p>');
    const $cols = $m.find('.column');
    $cols.eq(0).find('h3').text('General enquiries');
    $cols.eq(0).children('p').replaceWith(`<p>Email <a href="mailto:${EMAIL}">${EMAIL}</a> or call <a href="${TEL_HREF}">${TEL}</a>.</p>`);
    $cols.eq(1).find('h3').text('Uganda operations');
    $cols.eq(1).children('p').replaceWith(`<p>Suppliers, producers and sourcing: <a href="mailto:${UGANDA}">${UGANDA}</a>.</p>`);
    tiles(sec($, 'Discover more'), [['Who we supply', 'Learn more', L.supply], ['Get in touch today', 'Contact us', L.contact]]);
  },

  'en/the-progressive-partner/facilitator-in-the-chain.html'($) {
    intro($, { h1: 'Competitive advantage', ps: ['Compared with buying direct at origin, you do not need to vet and manage multiple suppliers in Uganda yourself. Specifications, documents and freight are coordinated for you, with UK-based communication and commercial terms.', 'You also gain access to a broad range across fruit, vegetables, coffee and commodities from one contact.'] });
    unlinkVideo($('section#intro figure'));
    tiles(sec($, 'Discover more'), [['Sourcing in Uganda', 'Learn more', L.uganda], ['Logistics & freight', 'Learn more', L.logistics]]);
  },
};

// ---------------------------------------------------------------------------
// Range listing pages
// ---------------------------------------------------------------------------
let cardTemplate = null; // product card (.column) from the reference okra listing
export function indexCards(html) {
  if (cardTemplate) return;
  const $ = cheerio.load(html);
  $('#overview > .column').each((_, col) => {
    const href = $(col).find('a.product').attr('href') || '';
    if (!cardTemplate && /exotic-vegetables\/okra/.test(href)) cardTemplate = $.html(col);
  });
}

function filterNav() {
  const li = (href, label) => `\t\t\t\t<li class="">\n\t\t\t\t\t<a href="${href}">${amp(label)}</a>\n\t\t\t\t</li>`;
  return Object.entries(CATS).map(([k, c]) => li(`/en/range/${k}`, c.label)).join('\n');
}

function rangePage($, rel) {
  const m = rel.match(/^en\/range(?:\/([^@]+))?(?:@s=(Name|Recommended))?\.html$/);
  const scope = m[1] || '';
  const byName = m[2] === 'Name';
  const info = scope ? CATS[scope] : { label: 'Our range', caption: 'Fresh produce and agricultural commodities from Uganda', intro: `${CO} supplies fresh produce, coffee, cocoa, tea, spices, grains, pulses, oilseeds, nuts and processed products from trusted partners in Uganda and East Africa. Choose a category, or contact us for availability, grades and packing.` };
  if (!info) return;
  $('nav.filter ul.navigation').html('\n' + filterNav() + '\n\t\t\t\t\t');
  $('nav.filter input[placeholder="Find product..."]').removeAttr('data-autocomplete').attr('placeholder', 'Find product...');
  $('nav.filter form.search').attr('action', L.range);
  const $box = $('#overview').parent();
  $box.children('h1').text(scope ? info.name : info.label);
  $box.children('p.caption').text(info.caption);
  $box.children('p:not(.caption)').replaceWith(`<p>${amp(info.intro)}</p>`);
  const base = scope ? `/en/range/${scope}` : '/en/range';
  $box.find('.filter .dropdown-list li').each((_, li) => {
    const $a = $(li).find('a');
    const isName = $a.text().trim() === 'Name';
    $a.attr('href', `${base}?s=${isName ? 'Name' : 'Recommended'}`);
    $(li).toggleClass('active', isName === byName);
  });
  // Redesigned range: category cards on the overview, clean product cards per category
  $box.children('.filter').remove(); // sort menu (A-Z is the only sensible order with cards)
  $('nav.filter ul.navigation li').each((_, li) => { const href = $(li).find('a').attr('href'); $(li).toggleClass('active', !!scope && href === '/en/range/' + scope); });
  const pills = '<nav class="axis-pills" aria-label="Range categories"><a href="/en/range"' + (scope ? '' : ' class="active"') + '>All categories</a>'
    + Object.entries(CATS).map(([k, c]) => '<a href="/en/range/' + k + '"' + (k === scope ? ' class="active" aria-current="page"' : '') + '>' + amp(c.label) + '</a>').join('') + '</nav>';
  let html;
  if (!scope) {
    html = Object.entries(CATS).map(([k, c], idx) => {
      const n = PRODUCTS.filter((p) => p.cat === k).length;
      return '<a class="axis-cat" href="/en/range/' + k + '" data-aos="fade-up" data-aos-delay="' + (idx % 4) * 80 + '">'
        + '<span class="axis-cat__img"><img src="/dist/categories/' + k + '.webp" alt="" width="420" height="420" loading="lazy"></span>'
        + '<h3>' + amp(c.label) + '</h3><p>' + amp(c.caption) + '</p><span class="axis-cat__count">' + n + ' products <i class="icon icon-arrow-right"></i></span></a>';
    }).join('\n');
  } else {
    const list = PRODUCTS.filter((p) => p.cat === scope);
    html = list.map((p, idx) => {
      const cut = p.img.startsWith('/dist/catalogue/');
      return '<a class="axis-card" href="/en/range/' + p.key + '" data-aos="fade-up" data-aos-delay="' + (idx % 4) * 80 + '">'
        + '<span class="axis-card__img' + (cut ? '' : ' axis-card__img--photo') + '"><img src="' + p.img + '" alt="' + esc(p.imgAlt) + '" width="560" height="560" loading="lazy"></span>'
        + '<span class="axis-card__body"><h3>' + amp(p.name) + '</h3><span class="axis-card__meta">' + amp(p.varieties.join(', ')) + '</span>'
        + '<span class="axis-card__more">View product <i class="icon icon-arrow-right"></i></span></span></a>';
    }).join('\n');
  }
  $('#overview').attr('class', 'axis-grid' + (scope ? '' : ' axis-grid--cats')).html('\n' + html + '\n').before(pills);
  $('ul.pager').remove();
}

// ---------------------------------------------------------------------------
// Product pages
// ---------------------------------------------------------------------------
function productPage($, p) {
  const $intro = $('section#intro');
  $intro.find('h1').text(p.name);
  $intro.find('p.caption').text(p.caption);
  const $txt = $intro.find('.column.text-left');
  $txt.children('p').remove();
  $txt.prepend(`\n${P([amp(p.desc), ...p.more.slice(0, 2).map(amp)])}`);
  $txt.find('dl.anchor-list ul.buttons').html(`\n\t\t\t\t\t<li><a class="button" href="#packing">Specification &amp; packing</a></li>\n\t\t\t\t\t<li><a class="button" href="${CONTACT_Q}?product=${encodeURIComponent(p.name)}#enquiry">Request a quote</a></li>\n\t\t\t`);
  $intro.find('picture source').remove();
  $intro.find('img').attr('src', p.img).attr('alt', p.imgAlt).removeAttr('srcset').removeAttr('sizes').attr('width', '560').attr('height', '560').css('object-fit', p.img.startsWith('/dist/catalogue/') ? 'contain' : 'cover').css('border-radius', p.img.startsWith('/dist/catalogue/') ? '0' : '50%');
  $('#content .gallery-block .slider').closest('.container').remove();
  $('head link[rel="preload"][as="image"]').remove();
  $('#content .swiper-slide').remove();
  $('#content .slider').each((_, sl) => $(sl).closest('.container').remove());

  const $content = $('#content');
  let $grown = $(), $pack = $();
  $content.children('section').each((_, s) => {
    const h = $(s).find('h2').first().text().trim();
    if (/grown in/i.test(h) && !$grown.length) $grown = $(s);
    else if (/^Packaging options/i.test(h) && !$pack.length) $pack = $(s);
    else $(s).remove();
  });
  if (p.origin && $grown.length) {
    $grown.find('h2').text('Origin');
    $grown.find('.container').children('p').remove();
    $grown.find('h2').after(`\n\t\t\t<p class="caption">${amp(p.origin)}</p>${p.originNote ? `\n<p>${amp(p.originNote)}</p>` : ''}${p.season ? `\n<p><strong>Season:</strong> ${amp(p.season)}</p>` : ''}`);
  } else $grown.remove();
  if ($pack.length) {
    const $box = $pack.find('h2').first().parent();
    $pack.attr('id', 'packing');
    $box.find('h2').first().text('Specification & packing');
    $box.children('ul:not(.buttons), p').remove();
    const group = (title, items) => items.length ? `<p><strong>${title}</strong></p>\n<ul>\n${items.map((t) => `<li><p>${amp(t)}</p></li>`).join('\n')}\n</ul>` : '';
    const lines = [group(amp(p.listTitle || 'Varieties &amp; forms'), p.varieties), group('Grades &amp; specification', p.grades), group('Packing', p.packing)].filter(Boolean).join('\n')
      + `\n<p>${amp(p.confirm || 'Specifications, volumes and seasonal availability are confirmed in writing for each enquiry.')}</p>`;
    $box.find('h2').first().after('\n\t\t' + lines);
    $box.find('ul.buttons a').attr('href', `${CONTACT_Q}?product=${encodeURIComponent(p.name)}#enquiry`).text('Request a quote');
  }
  const parent = CATS[p.cat];
  if (parent) $('header a.back').attr('href', `/en/range/${p.cat}`).text(`Back to ${parent.label}`);
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------
// Sticky header bar, cookie notice and extra scroll animations (as on the Punjab site).
function enhancements($) {
  const BACK = { 'Care for people and nature': 'Import & export', 'Exotic fruit': 'Our range', 'Exotic vegetables': 'Our range', 'Berries': 'Our range', 'Let everyone enjoy healthy food': 'Sourcing', 'Range': 'Our range', 'Ready-to-eat fruit': 'Our range', 'Seasonings': 'Our range', 'Sweet potatoes': 'Our range', 'The progressive partner': 'Why choose us', 'About us': 'About us', 'Home': 'Home' };
  $('header a.back').each((_, a) => { const t = $(a).text().trim().replace(/^Back to /, ''); if (BACK[t]) $(a).text(`Back to ${BACK[t]}`); });
  $('img[alt*="ipening"]').attr('alt', '');
  // logo-free hero video (Pexels, free licence) in place of the branded original, as on the Punjab site
  const $hero = $('video').filter((_, v) => $(v).find('source[src*="natures-pride-video"]').length || /natures-pride-video/.test($(v).attr('src') || ''));
  if ($hero.length) {
    $hero.removeAttr('src').attr('poster', '/dist/video/hero-loop-poster.jpg').attr('preload', 'metadata');
    // Axis hero video (supplied by Axis Agro); metadata only up front, the browser streams the rest
    $hero.html('\n<source src="/dist/video/axis-hero-loop.mp4" type="video/mp4">\n');
    $('head').prepend('\n    <link rel="preload" as="image" href="/dist/video/hero-loop-poster.jpg" fetchpriority="high">');
  }
  // fonts used above the fold start downloading immediately
  $('head').prepend(FONT_PRELOAD.map((f) => `\n    <link rel="preload" as="font" type="font/woff2" href="/dist/fonts/${f}" crossorigin>`).join(''));
  // Image loading: everything waits until it is near the screen, except the first picture of a page
  // without a hero video (that one is above the fold, so it loads first).
  $('img').each((_, el) => { const $i = $(el); if (!$i.closest('header').length) $i.attr('loading', 'lazy'); $i.attr('decoding', 'async'); });
  if (!$('figure.header video').length) $('main img').slice(0, 1).attr('fetchpriority', 'high').removeAttr('loading');
  else $('main img').removeAttr('fetchpriority');
  $('header > .container').prepend('<div class="pef-bar" aria-hidden="true"></div>');
  // Axis icon at the foot of the open menu
  $('header .nav-wrapper > nav').append('<img class="axis-menu-icon" src="/dist/images/axis-icon.png" alt="" width="64" height="58" loading="lazy">');

  const skip = 'header, footer, figure.header, .swiper-container, .swiper-wrapper, .slider, .category-slider, a.product, figcaption';
  const groups = new Map();
  $('main').find('h1, h2, h3, p.caption, .content > p, .buttons, figure.image, picture.image, .info-shortcut, ul.list, ul.check-list, .usps, table, form').each((_, el) => {
    const $el = $(el);
    if ($el.is('[data-aos]') || $el.closest(skip).length || $el.find('[data-aos]').length) return;
    const parent = el.parent;
    const i = groups.get(parent) || 0;
    groups.set(parent, i + 1);
    const isImg = /^(figure|picture)$/.test(el.tagName);
    $el.attr('data-aos', isImg ? 'zoom-in' : 'fade-up');
    if (i) $el.attr('data-aos-delay', String(Math.min(i, 4) * 100));
  });
  $('footer .columns > .column, footer .column').each((i, el) => {
    const $el = $(el);
    if (!$el.closest('[data-aos]').length && !$el.find('[data-aos]').length) $el.attr('data-aos', 'fade-up').attr('data-aos-delay', String(Math.min(i, 3) * 100));
  });
  $('main #packing ul:not(.buttons) > li, main .text-block .content ul:not(.buttons) > li').each((i, el) => {
    if (!$(el).closest('[data-aos]').is('li')) $(el).attr('data-aos', 'fade-left').attr('data-aos-delay', String(Math.min(i, 6) * 80));
  });

  $('footer ul.legal').append(`\n                            <li><a href="#cookie-settings" data-pef-cookie-settings>Cookie settings</a></li>`);
  $('body').append(`
    <div class="pef-cookies" role="dialog" aria-modal="false" aria-labelledby="pef-cookies-title" hidden>
      <div class="pef-cookies-inner">
        <img class="pef-cookies-logo" src="/dist/images/axis-logo-full.png" alt="${CO}" width="150" height="82">
        <h2 id="pef-cookies-title">Cookies on this website</h2>
        <p>We use essential cookies to make this website work, including Google reCAPTCHA, which protects our forms from spam. We do not use analytics or advertising cookies. You can change your choice at any time under Cookie settings at the bottom of every page. See our <a href="${L.privacy}">privacy &amp; cookies</a> page for details.</p>
        <div class="buttons">
          <button type="button" class="button action" data-pef-consent="all">Accept all</button>
          <button type="button" class="button" data-pef-consent="essential">Essential only</button>
        </div>
      </div>
    </div>
    <script>window.PEF_RECAPTCHA_SITE_KEY = "${RECAPTCHA_SITE_KEY}";</script>
    <script src="https://www.google.com/recaptcha/api.js?render=${RECAPTCHA_SITE_KEY}" async defer></script>
    <script src="/dist/prototype.js"></script>
`);
}

// Free font files replacing the reference site's licensed fonts (see fonts.mjs); preloaded above the fold
export const FONT_PRELOAD = ['axis-heading.woff2', 'axis-script.woff2', 'axis-sans-400.woff2', 'axis-sans-700.woff2'];

// Swap reference photos that show people or premises for Axis Agro's own photos
function swapPhotos($) {
  const idOf = (u) => ((u || '').match(/\/media\/([^/]+)\//) || [])[1];
  $('img').each((_, img) => {
    const $i = $(img);
    const ids = [$i.attr('src'), $i.attr('data-src'), ...($i.attr('srcset') || '').split(',')].map(idOf).filter(Boolean);
    const id = ids.find((x) => AXIS_PHOTO[x]);
    if (id) setPhoto($i, AXIS_PHOTO[id]);
  });
  $('a[href*="/media/"]').each((_, a) => { const id = idOf($(a).attr('href')); if (id && AXIS_PHOTO[id]) $(a).attr('href', AXIS_PHOTO[id]); });
  $('source').each((_, s) => { const id = idOf(($(s).attr('srcset') || '').split(',')[0]); if (id && AXIS_PHOTO[id]) $(s).remove(); });
  $('[style*="/media/"]').each((_, el) => {
    const st = $(el).attr('style');
    const id = idOf(st);
    if (id && AXIS_PHOTO[id]) $(el).attr('style', st.replace(/url\([^)]*\)/, `url(${AXIS_PHOTO[id]})`));
  });
}

export function applyContent(html, rel) {
  $ = cheerio.load(html);
  sharedChrome($);
  const out = route(rel);
  if (PAGE_BUILDERS[rel]) PAGE_BUILDERS[rel]($);
  else if (variantOf.has(rel)) productPage($, variantOf.get(rel));
  else if (/^en\/range/.test(rel)) rangePage($, rel);

  // Title + description
  let meta = META[out];
  const prod = variantOf.get(rel);
  if (!meta && prod) meta = [prod.name, `${prod.name} from ${CO}: ${prod.desc}`];
  if (!meta && /^en\/range\//.test(rel)) {
    const scope = rel.replace(/^en\/range\//, '').replace(/(@.*)?\.html$/, '');
    const c = CATS[scope];
    if (c) meta = [c.name, `${c.name} from ${CO}: ${c.intro}`];
  }
  if (!meta) { meta = [$('h1').first().text().trim() || CO, META['en.html'][1]]; }
  $('title').text(out === 'en.html' ? `${CO} – ${meta[0]}` : `${meta[0]} | ${CO}`);
  let $d = $('meta[name="description"]');
  if (!$d.length) { $('title').after('\n        <meta name="description" content="">'); $d = $('meta[name="description"]'); }
  $d.attr('content', meta[1].replace(/&amp;/g, '&'));

  // canonical address and link previews
  const url = out === 'en.html' ? `${SITE_URL}/` : `${SITE_URL}/${out}`;
  const sortVariant = /@s=/.test(rel);
  const canonical = sortVariant ? `${SITE_URL}/${out.replace(/@s=(Name|Recommended)/, '')}` : url;
  const ogTitle = out === 'en.html' ? `${CO} – ${meta[0]}` : `${meta[0]} | ${CO}`;
  const ogDesc = meta[1].replace(/&amp;/g, '&');
  const og = [
    ['property', 'og:type', 'website'], ['property', 'og:site_name', CO], ['property', 'og:locale', 'en_GB'],
    ['property', 'og:title', ogTitle], ['property', 'og:description', ogDesc],
    ['property', 'og:url', canonical],
    ['property', 'og:image', `${SITE_URL}/dist/og-image.jpg`], ['property', 'og:image:secure_url', `${SITE_URL}/dist/og-image.jpg`],
    ['property', 'og:image:type', 'image/jpeg'], ['property', 'og:image:width', '1200'], ['property', 'og:image:height', '630'],
    ['property', 'og:image:alt', `${CO}: fresh produce and agricultural commodities from Uganda`],
    ['name', 'twitter:card', 'summary_large_image'], ['name', 'twitter:title', ogTitle], ['name', 'twitter:description', ogDesc],
    ['name', 'twitter:image', `${SITE_URL}/dist/og-image.jpg`], ['name', 'theme-color', THEME],
  ];
  $('meta[property^="og:"], meta[name^="twitter:"], meta[name="theme-color"]').remove();
  $('head').append(`\n    <link rel="canonical" href="${canonical}">\n` + og.map(([k, n, v]) => `    <meta ${k}="${n}" content="${esc(v)}">`).join('\n') + '\n');
  if (sortVariant) $('head').append('    <meta name="robots" content="noindex, follow">\n');
  if (out === 'en.html') $('head').append(`    <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: D.SITE.legalName, url: SITE_URL, email: EMAIL, telephone: TEL, logo: `${SITE_URL}/brand/axis-logo-full.png`, areaServed: ['GB', 'Europe', 'Worldwide'] })}</script>\n`);
  $('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="mask-icon"], link[rel="manifest"], meta[name="msapplication-TileColor"], meta[name="msapplication-config"]').remove();
  $('head').append('    <link rel="icon" type="image/png" sizes="32x32" href="/dist/icons/icon-32.png">\n    <link rel="icon" type="image/png" sizes="192x192" href="/dist/icons/icon-192.png">\n    <link rel="apple-touch-icon" sizes="180x180" href="/dist/icons/apple-touch-icon.png">\n');

  $('img[alt]').each((_, i) => { if (/nature|eat me|pride/i.test($(i).attr('alt'))) $(i).attr('alt', ''); });
  swapPhotos($);

  enhancements($);

  let s = $.html();
  s = s.replace(/<!--else if \(Model\.Form[\s\S]*?-->/g, '');
  s = s.replace(/&amp;amp;/g, '&amp;');
  s = s.replace(/Uw browser ondersteunt de video tag niet\./g, 'Your browser does not support the video tag.')
       .replace(/Contact opnemen/g, 'Contact us');
  return s;
}

// Runs after the URL rewriter: contact links that carry a product name
export function finalize(html) {
  // photo swap again here: some images are only filled in by the URL rewriter (logo-free stand-ins)
  if (Object.keys(AXIS_PHOTO).some((id) => html.includes(`/media/${id}/`))) {
    $ = cheerio.load(html);
    swapPhotos($);
    html = $.html();
  }
  return html.replace(new RegExp(`${CONTACT_Q}(\\?[^"#]*)?#enquiry`, 'g'), (m, q) => `/en/contact.html${q || ''}#enquiry`);
}

export const THEME = '#1f4d2b';
export const productList = PRODUCTS;
export const categories = CATS;
// unused here, kept so the build can import the same names as the Punjab content file
export { MEDIA_REMOVE, MEDIA_REPLACE, SUBCATS };
