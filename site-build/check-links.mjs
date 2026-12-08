// Verifies every local URL referenced from prototype HTML/CSS resolves to a file.
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'prototype');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(ROOT).filter((f) => /\.(html|css)$/.test(f));
const missing = new Map();
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  const urls = [];
  for (const m of s.matchAll(/\b(?:src|href|poster|action|data-src)="(\/[^"]*)"/g)) urls.push(m[1]);
  for (const m of s.matchAll(/\bsrcset="([^"]*)"/g)) for (const p of m[1].split(/,\s+/)) urls.push(p.trim().split(/\s+/)[0]);
  for (const m of s.matchAll(/url\(['"]?(\/[^)'"]+)/g)) urls.push(m[1]);
  for (let u of urls) {
    if (!u.startsWith('/') || u.startsWith('//')) continue;
    u = u.replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&amp;/g, '&');
    u = decodeURIComponent(u.split('#')[0].split('?')[0]);
    if (u === '/' ) continue;
    const p = path.join(ROOT, u);
    if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      const k = u.replace(/\/media\/[^/]+\//, '/media/*/');
      const e = missing.get(u) || { n: 0, pages: new Set() }; e.n++; e.pages.add(path.relative(ROOT, f)); missing.set(u, e);
    }
  }
}
const rows = [...missing].sort((a, b) => b[1].n - a[1].n);
console.log(`Checked ${files.length} files; ${rows.length} unresolved local URLs`);
for (const [u, e] of rows.slice(0, +process.argv[2] || 40)) console.log(`${String(e.n).padStart(5)}  ${u}   e.g. ${[...e.pages][0]}`);
