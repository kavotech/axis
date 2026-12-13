// Release step: takes a production build (BUILD_DIR, default release/), adds breadcrumb structured data
// and sitemap.xml, then copies the site into the Next.js public/ folder that Vercel serves.
// Usage: BUILD_DIR=release node build.mjs && node release.mjs [buildDir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { addLeaders } from './leaders.mjs';

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(TOOLS, process.argv[2] || 'release');
const PUB = path.resolve(TOOLS, '..', 'public');
const SITE = 'https://www.axisagro.co.uk';
const today = new Date().toISOString().slice(0, 10);

addLeaders(SRC); // Our directors and the director profile pages, with their links

const pages = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.html')) pages.push(path.relative(SRC, p).split(path.sep).join('/'));
  }
})(SRC);
const indexable = pages.filter((p) => p !== 'index.html' && !p.includes('@'));
const urlOf = (p) => (p === 'en.html' ? `${SITE}/` : `${SITE}/${p}`);
const read = (p) => fs.readFileSync(path.join(SRC, p), 'utf8');
const nameOf = (p) => ((read(p).match(/<title>([^<|]*)/) || [])[1] || '').trim().replace(/&amp;/g, '&');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Breadcrumbs (Home > section > page) as schema.org BreadcrumbList
let crumbs = 0;
for (const p of indexable) {
  if (p === 'en.html') continue;
  const parts = p.replace(/\.html$/, '').split('/'); // en, range, fresh-fruits, avocados
  const trail = [{ name: 'Home', item: `${SITE}/` }];
  for (let i = 2; i <= parts.length; i++) {
    const page = `${parts.slice(0, i).join('/')}.html`;
    if (fs.existsSync(path.join(SRC, page))) trail.push({ name: nameOf(page), item: urlOf(page) });
  }
  if (trail.length < 2) continue;
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: t.item })) };
  const file = path.join(SRC, p);
  const html = fs.readFileSync(file, 'utf8');
  if (!html.includes('"BreadcrumbList"')) { fs.writeFileSync(file, html.replace('</head>', `    <script type="application/ld+json">${JSON.stringify(ld)}</script>\n</head>`)); crumbs++; }
}

// sitemap.xml with the product photo of each product page
const prio = (p) => (p === 'en.html' ? '1.0' : /^en\/range\/[^/]+\/[^/]+\.html$/.test(p) ? '0.6' : /^en\/range/.test(p) ? '0.8' : '0.7');
const rows = indexable.sort((a, b) => (a === 'en.html' ? -1 : b === 'en.html' ? 1 : a.localeCompare(b))).map((p) => {
  const img = p.startsWith('en/range/') ? (read(p).match(/src="(\/dist\/catalogue\/[^"]+)"/) || [])[1] : null;
  return `  <url>\n    <loc>${esc(urlOf(p))}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${prio(p)}</priority>${img ? `\n    <image:image><image:loc>${SITE}${img}</image:loc></image:image>` : ''}\n  </url>`;
});
fs.writeFileSync(path.join(SRC, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${rows.join('\n')}\n</urlset>\n`);

// copy into public/: generated folders are replaced, the Axis photos and brand files are kept
for (const d of ['en', 'dist', 'media', 'favicons', 'umbraco']) fs.rmSync(path.join(PUB, d), { recursive: true, force: true });
for (const f of fs.readdirSync(SRC)) {
  if (['index.html', 'vercel.json'].includes(f)) continue; // "/" is served from en.html; cache headers live in next.config.ts
  fs.cpSync(path.join(SRC, f), path.join(PUB, f), { recursive: true });
}
console.log(`pages ${indexable.length} in sitemap, breadcrumbs ${crumbs}, copied to public/`);
