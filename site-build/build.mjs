// Builds the Axis Agro website from the untouched reference mirror (same front end as the Punjab prototype).
// Source (read-only): naturespride-reference/www.naturespride.eu
// Output:             prototype/
// Usage: node tools/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as C from './content-axis.mjs';
import { MEDIA_REPLACE } from './logo-images.mjs';
import { optimize, useWebp } from './optimize.mjs';
// REFERENCE=1 builds the untouched Nature's Pride pages (paths repaired only) into reference-build/ for side-by-side comparison
const REF = process.env.REFERENCE === '1';
const route = REF ? (r) => r : C.route, fallback = REF ? (r) => 'en.html' : C.fallback;
const { init, indexCards } = C;
const applyContent = REF ? (h) => h : C.applyContent;

import { fileURLToPath } from 'node:url';
const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const ROOT = TOOLS;
// Untouched Nature's Pride mirror kept in the Punjab project (not committed here)
const SRC = process.env.NP_MIRROR || path.resolve(TOOLS, '..', '..', 'punjabsite', 'naturespride-reference', 'www.naturespride.eu');
const DST = path.join(TOOLS, process.env.BUILD_DIR || (process.env.REFERENCE === '1' ? 'reference-build' : 'out'));

const report = { missingPages: new Map(), missingMedia: new Map(), fallbackMedia: 0, exactMedia: 0, externalLinks: new Map() };

// ---------- helpers ----------
const decode = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d))
  .replace(/&amp;/g, '&');
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? walk(p) : [p];
});
const rel = (p) => path.relative(SRC, p).split(path.sep).join('/');
const exists = (r) => fs.existsSync(path.join(SRC, r));

// ---------- pages ----------
const pageFiles = [path.join(SRC, 'en.html'), ...walk(path.join(SRC, 'en')).filter((f) => f.endsWith('.html'))];
const pageSet = new Set(pageFiles.map(rel));

// /en/range?s=Name  ->  en/range@s=Name.html (wget naming)
function resolvePage(urlPath, query) {
  let p = urlPath.replace(/^\/+/, '').replace(/\/+$/, '');
  if (p === '' ) p = 'en';
  const q = query ? decode(query) : '';
  const candidates = [];
  if (q) candidates.push(`${p}@${q}.html`);
  candidates.push(`${p}.html`, `${p}/index.html`);
  for (const c of candidates) if (pageSet.has(c)) return '/' + (route(c) ?? fallback(c));
  return null;
}

// ---------- media ----------
const mediaIndex = new Map(); // "media/id/name.ext" -> [{file, params}]
for (const f of walk(path.join(SRC, 'media'))) {
  const r = rel(f);
  const at = r.indexOf('@');
  const base = at === -1 ? r : r.slice(0, at);
  const params = at === -1 ? null : new URLSearchParams(r.slice(at + 1));
  if (!mediaIndex.has(base)) mediaIndex.set(base, []);
  mediaIndex.get(base).push({ file: r, params });
}
const mediaOut = new Map(); // source rel -> output url

function outNameFor(srcRel) {
  if (mediaOut.has(srcRel)) return mediaOut.get(srcRel);
  const at = srcRel.indexOf('@');
  let out;
  if (at === -1) out = '/' + srcRel;
  else {
    const base = srcRel.slice(0, at);
    const ext = path.posix.extname(base);
    const p = new URLSearchParams(srcRel.slice(at + 1));
    const tag = [p.get('width') && 'w' + p.get('width'), p.get('height') && 'h' + p.get('height')].filter(Boolean).join('') || 'v';
    const h = crypto.createHash('md5').update(srcRel).digest('hex').slice(0, 6);
    out = '/' + base.slice(0, -ext.length) + `__${tag}_${h}` + ext;
  }
  mediaOut.set(srcRel, out);
  return out;
}

let swapKey = null; // media id -> a file of its logo-free replacement
function resolveMedia(urlPath, query) {
  let base = decode(decodeURIComponent(urlPath.replace(/^\/+/, '')));
  if (!REF) {
    if (!swapKey) {
      swapKey = {};
      for (const [bad, good] of Object.entries(MEDIA_REPLACE)) {
        const k = [...mediaIndex.keys()].find((x) => x.startsWith(`media/${good}/`));
        if (k) swapKey[bad] = k;
      }
    }
    const id = base.split('/')[1];
    if (swapKey[id]) base = swapKey[id];
  }
  const variants = mediaIndex.get(base);
  if (!variants) { report.missingMedia.set(base, (report.missingMedia.get(base) || 0) + 1); return null; }
  const want = new URLSearchParams(query ? decode(query) : '');
  const wantNoFormat = new URLSearchParams(want); wantNoFormat.delete('format');
  const key = (ps) => { const c = new URLSearchParams(ps); c.sort(); return c.toString(); };
  // 1. exact match
  for (const v of variants) if (v.params && key(v.params) === key(want)) { report.exactMedia++; return outNameFor(v.file); }
  if (!query) { const orig = variants.find((v) => !v.params); if (orig) { report.exactMedia++; return outNameFor(orig.file); } }
  report.fallbackMedia++;
  // 2. same params minus format (webp variant missing -> use jpg/png variant)
  for (const v of variants) if (v.params) { const c = new URLSearchParams(v.params); c.delete('format'); if (key(c) === key(wantNoFormat)) return outNameFor(v.file); }
  // 3. original full-size file
  const orig = variants.find((v) => !v.params);
  if (orig) return outNameFor(orig.file);
  // 4. closest width with same aspect ratio, else closest width
  const ww = +want.get('width') || 0, wh = +want.get('height') || 0;
  const ratio = wh ? ww / wh : 0;
  const scored = variants.map((v) => {
    const w = +v.params.get('width') || 0, h = +v.params.get('height') || 0;
    const r = h ? w / h : 0;
    const ratioPenalty = ratio && r ? Math.abs(r - ratio) * 10000 : 5000;
    const smaller = w < ww ? 2000 : 0; // prefer not upscaling
    return { v, s: ratioPenalty + smaller + Math.abs(w - ww) + (v.params.get('format') ? 1 : 0) };
  }).sort((a, b) => a.s - b.s);
  return outNameFor(scored[0].v.file);
}

// ---------- URL rewriting ----------
const SITE_HOSTS = /^https?:\/\/(www\.)?naturespride\.(eu|nl|de)/i;

function rewriteUrl(raw, currentPage) {
  const url = raw.trim();
  if (!url || url.startsWith('#') || url.startsWith('data:') || url.startsWith('mailto:') || url.startsWith('tel:') || url.startsWith('javascript:')) return raw;
  let u = url.replace(SITE_HOSTS, '');
  if (/^(https?:)?\/\//.test(u)) { const host = u.replace(/^(https?:)?\/\//, '').split('/')[0]; report.externalLinks.set(host, (report.externalLinks.get(host) || 0) + 1); return raw; }
  if (u === '') u = '/en';
  if (!u.startsWith('/')) return raw; // relative / templating artefacts
  const hashIdx = u.indexOf('#'); const hash = hashIdx >= 0 ? u.slice(hashIdx) : ''; if (hashIdx >= 0) u = u.slice(0, hashIdx);
  const qIdx = u.indexOf('?'); const q = qIdx >= 0 ? u.slice(qIdx + 1) : ''; const p = qIdx >= 0 ? u.slice(0, qIdx) : u;
  if (p.startsWith('/media/')) return resolveMedia(p, q) ?? raw;
  if (p.startsWith('/dist/') || p.startsWith('/favicons/')) return p + (q ? '?' + q : '') + hash;
  // Dutch / German versions are not part of this prototype -> current English page
  if (/^\/(nl|de)(\/|$)/.test(p)) return currentPage;
  if (/^\/en(\/|$)/.test(p)) {
    const r = resolvePage(p, q);
    if (r) return r + hash;
    report.missingPages.set(p + (q ? '?' + q : ''), (report.missingPages.get(p) || 0) + 1);
    const fb = '/' + fallback(p.replace(/^\//, '') + '.html');
    return fb + hash;
  }
  return raw;
}

function rewriteHtml(html, currentPage) {
  // srcset (comma-separated "url descriptor")
  html = html.replace(/\b((?:data-)?srcset)="([^"]*)"/g, (m, attr, val) => {
    const parts = val.split(/,\s+(?=\/|https?:)/).map((part) => {
      const [u, ...d] = part.trim().split(/\s+/);
      return [rewriteUrl(u, currentPage), ...d].join(' ');
    });
    return `${attr}="${parts.join(', ')}"`;
  });
  html = html.replace(/\b(src|href|poster|action|data-src|data-href|data-background|content)="([^"]*)"/g, (m, attr, val) => {
    if (attr === 'content' && !/^(https?:\/\/|\/)/.test(val)) return m;
    return `${attr}="${rewriteUrl(val, currentPage)}"`;
  });
  html = html.replace(/url\((['"]?)([^)'"]+)\1\)/g, (m, qt, val) => `url(${qt}${rewriteUrl(val, currentPage)}${qt})`);
  return html;
}

// ---------- remove third-party production integrations ----------
function stripIntegrations(html) {
  // Google Tag Manager (Nature's Pride container)
  html = html.replace(/<script>\(function\(w,d,s,l,i\)[\s\S]*?<\/script>/g, '');
  html = html.replace(/<noscript><iframe src="https:\/\/www\.googletagmanager\.com[\s\S]*?<\/noscript>/g, '');
  html = html.replace(/<script[^>]*googletagmanager[^>]*><\/script>/g, '');
  // Cookie consent service
  html = html.replace(/<script[^>]*cookiecode[^>]*>[\s\S]*?<\/script>/gi, '');
  // HubSpot forms (would post to Nature's Pride's HubSpot portal)
  html = html.replace(/<script[^>]*hsforms\.net[^>]*><\/script>/g, '');
  html = html.replace(/<script[^>]*>\s*hbspt\.forms\.create\([\s\S]*?<\/script>/g, '<!-- HubSpot form removed: prototype is not connected to any form backend -->');
  return html;
}

// ---------- build ----------
// Clear previous output (files copied from the read-only backup inherit the read-only flag)
fs.mkdirSync(DST, { recursive: true });
for (const f of walk(DST)) fs.chmodSync(f, 0o666);
for (const f of walk(DST)) fs.rmSync(f, { force: true });
const rmEmptyDirs = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) { const p = path.join(d, e.name); rmEmptyDirs(p); try { fs.rmdirSync(p); } catch {} } };
rmEmptyDirs(DST); // a directory held open by a shell is left in place, empty

const copyDir = (from, to) => {
  fs.cpSync(path.join(SRC, from), path.join(DST, to), { recursive: true });
  for (const f of walk(path.join(DST, to))) fs.chmodSync(f, 0o666);
};
copyDir('dist', 'dist');
copyDir('favicons', 'favicons');

if (!REF) for (const e of C.EXTRA_LISTINGS) pageSet.add(e.rel);
init([...pageSet]);
const extras = REF ? [] : [...C.EXTRA_LISTINGS, ...C.newProductPages()];
for (const e of extras) pageSet.add(e.rel);
for (const f of pageFiles) if (/^en\/range/.test(rel(f))) indexCards(fs.readFileSync(f, 'utf8'));

let built = 0;
const pageMap = {};
const jobs = [...pageFiles.map((f) => [rel(f), f]), ...extras.map((e) => [e.rel, path.join(SRC, e.template)])];
for (const [r, f] of jobs) {
  const outRel = route(r);
  if (!outRel) continue; // page not part of the prototype
  built++;
  pageMap[outRel] = r;
  let html = fs.readFileSync(f, 'utf8');
  html = stripIntegrations(html);
  html = applyContent(html, r);
  html = rewriteHtml(html, '/' + outRel);
  if (!REF && C.finalize) html = C.finalize(html);
  if (!REF) html = useWebp(html);
  const out = path.join(DST, outRel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}

// root -> English homepage
{
  // root page: redirects to the homepage, and carries the link-preview tags for the bare site address
  const home = fs.readFileSync(path.join(DST, 'en.html'), 'utf8');
  const tags = REF ? '' : (home.match(/<meta (?:property|name)="(?:og:|twitter:|theme-color)[^>]*>|<link rel="(?:icon|apple-touch-icon)"[^>]*>|<meta name="description"[^>]*>/g) || []).join('');
  fs.writeFileSync(path.join(DST, 'index.html'), '<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=/en.html"><title>Axis Agro International Ltd</title><link rel="canonical" href="https://www.axisagro.co.uk/">' + tags + '</head><body><a href="/en.html">Axis Agro International Ltd</a></body></html>');
}
fs.writeFileSync(path.join(DST, 'robots.txt'), REF ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n\nSitemap: https://www.axisagro.co.uk/sitemap.xml\n');
if (REF) fs.copyFileSync(path.join(SRC, 'favicons', 'favicon.ico'), path.join(DST, 'favicon.ico'));
else {
  // share image and icons made from the Punjab Exotic Foods logo
  const sharp = (await import('sharp')).default;
  const logo = path.join(TOOLS, '..', 'public', 'brand', 'axis-icon.png');
  fs.mkdirSync(path.join(DST, 'dist', 'icons'), { recursive: true });
  fs.copyFileSync(path.join(TOOLS, 'assets', 'og-image.jpg'), path.join(DST, 'dist', 'og-image.jpg'));
  const icon = async (size, bg, pad) => {
    const inner = Math.round(size * (1 - pad * 2));
    const l = await sharp(logo).resize(inner, inner, { fit: 'inside' }).png().toBuffer();
    const m = await sharp(l).metadata();
    return sharp({ create: { width: size, height: size, channels: 4, background: bg } })
      .composite([{ input: l, left: Math.round((size - m.width) / 2), top: Math.round((size - m.height) / 2) }]).png().toBuffer();
  };
  const clear = { r: 0, g: 0, b: 0, alpha: 0 }, purple = { r: 255, g: 255, b: 255, alpha: 1 };
  const i32 = await icon(32, clear, 0);
  fs.writeFileSync(path.join(DST, 'dist', 'icons', 'icon-32.png'), i32);
  fs.writeFileSync(path.join(DST, 'favicon.ico'), i32); // PNG data; browsers accept it at /favicon.ico
  fs.writeFileSync(path.join(DST, 'dist', 'icons', 'icon-192.png'), await icon(192, purple, 0.08));
  fs.writeFileSync(path.join(DST, 'dist', 'icons', 'apple-touch-icon.png'), await icon(180, purple, 0.08));
}
if (!REF) {
  fs.copyFileSync(path.join(TOOLS, 'prototype-overrides.css'), path.join(DST, 'dist', 'prototype-overrides.css'));
  fs.copyFileSync(path.join(TOOLS, 'prototype.js'), path.join(DST, 'dist', 'prototype.js'));
  fs.mkdirSync(path.join(DST, 'dist', 'video'), { recursive: true });
  fs.copyFileSync(path.join(TOOLS, 'assets', 'video', 'axis-hero-loop.mp4'), path.join(DST, 'dist', 'video', 'axis-hero-loop.mp4'));
  fs.copyFileSync(path.join(TOOLS, 'assets', 'video', 'axis-hero-loop-poster.jpg'), path.join(DST, 'dist', 'video', 'hero-loop-poster.jpg'));
  fs.mkdirSync(path.join(DST, 'dist', 'products'), { recursive: true });
  for (const f of fs.readdirSync(path.join(TOOLS, 'assets', 'products'))) if (f.endsWith('.jpg')) fs.copyFileSync(path.join(TOOLS, 'assets', 'products', f), path.join(DST, 'dist', 'products', f));
  fs.mkdirSync(path.join(DST, 'dist', 'images'), { recursive: true });
  await (await import('./axis-assets.mjs')).axisAssets(DST, C);
  const mf = path.join(DST, 'favicons', 'site.webmanifest');
  const m = JSON.parse(fs.readFileSync(mf, 'utf8'));
  m.name = 'Axis Agro International Ltd'; m.short_name = 'Axis Agro'; m.theme_color = C.THEME; m.background_color = '#ffffff';
  m.icons = []; // icon files referenced by the original manifest were not in the download
  fs.writeFileSync(mf, JSON.stringify(m, null, 2));
}
// The site JS awaits a CMS "toast" endpoint; an error there halts the rest of the script.
// Serve an empty static list instead of calling the Nature's Pride CMS.
fs.mkdirSync(path.join(DST, 'umbraco', 'surface', 'Toast'), { recursive: true });
fs.writeFileSync(path.join(DST, 'umbraco', 'surface', 'Toast', 'GetJsonData'), '[]');

// media actually referenced
for (const [srcRel, outUrl] of mediaOut) {
  const out = path.join(DST, outUrl.slice(1));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.copyFileSync(path.join(SRC, srcRel), out);
  fs.chmodSync(out, 0o666);
}
// photos of people, staff and premises from the reference site are swapped for Axis photos: never ship them
if (!REF && C.AXIS_PHOTO) for (const id of Object.keys(C.AXIS_PHOTO)) fs.rmSync(path.join(DST, 'media', id), { recursive: true, force: true });
let stickered = 0;
if (!REF) {
  const { applyStickers } = await import('./stickers.mjs');
  stickered = await applyStickers(DST, path.join(TOOLS, '..', 'public', 'brand', 'axis-icon.png'), path.join(SRC, 'media'));
}

if (!REF) fs.writeFileSync(path.join(TOOLS, 'reports', 'page-map.json'), JSON.stringify(pageMap, null, 2));
let opt = null;
if (!REF) {
  console.log(`Licensed font files replaced: ${(await import('./fonts.mjs')).swapFonts(DST)}`);
  const rc = await (await import('./recolour.mjs')).recolour(DST);
  console.log(`Recoloured to green: ${rc.css} stylesheets, ${rc.img} images`);
  // white header: the site header (not the hero or menu) keeps its pattern, in a light version on white
  for (const f of fs.readdirSync(path.join(DST, 'dist')).filter((n) => /^application.*.css$/.test(n))) {
    const p = path.join(DST, 'dist', f);
    const css = fs.readFileSync(p, 'utf8').replace(/(^|[}])header{[^}]*}/g, (r) => r.replace(/#1f4d2b/g, '#fff').replace(/bd1b39ab7cb73bf0852e.png/g, 'header-pattern-light.png'));
    fs.writeFileSync(p, css);
  }
  opt = await optimize(DST);
  // long-lived browser caching on Vercel (media and font/script/style names change when their content does)
  fs.writeFileSync(path.join(DST, 'vercel.json'), JSON.stringify({
    cleanUrls: false,
    headers: [
      { source: '/media/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/dist/(fonts|products|icons|video)/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/dist/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
    ],
  }, null, 2));
}

// ---------- report ----------
const lines = [];
lines.push(`Pages built: ${built} (of ${pageFiles.length} English pages in the mirror)`);
lines.push(`Media files copied: ${mediaOut.size} (exact refs ${report.exactMedia}, fallback refs ${report.fallbackMedia})`);
if (!REF) lines.push(`Photos with third-party labels removed: ${stickered}`);
if (opt) lines.push(`Fonts: ${Math.round(opt.fontsBefore / 1024)} KB -> ${Math.round(opt.fontsAfter / 1024)} KB; images: ${Math.round(opt.imgBefore / 1048576)} MB -> ${Math.round(opt.imgAfter / 1048576)} MB; WebP copies: ${opt.webp}`);
lines.push(`\nMissing pages (${report.missingPages.size}):`, ...[...report.missingPages].map(([k, v]) => `  ${k}  x${v}`));
lines.push(`\nMissing media (${report.missingMedia.size}):`, ...[...report.missingMedia].map(([k, v]) => `  ${k}  x${v}`));
lines.push(`\nExternal hosts linked:`, ...[...report.externalLinks].sort((a, b) => b[1] - a[1]).map(([k, v]) => `  ${k}  x${v}`));
fs.writeFileSync(path.join(TOOLS, 'reports', REF ? 'reference-build-report.txt' : 'build-report.txt'), lines.join('\n'));
console.log(lines.slice(0, 2).join('\n'), `\nmissing pages ${report.missingPages.size}, missing media ${report.missingMedia.size}`);
