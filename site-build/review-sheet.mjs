// Labelled contact sheets of the catalogue photos, for checking them by eye.
// Usage: node review-sheet.mjs <outDir> [names...]
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const OUT = process.argv[2];
const only = process.argv.slice(3);
fs.mkdirSync(OUT, { recursive: true });
const DIR = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), 'assets', 'catalogue');
const credits = JSON.parse(fs.readFileSync(path.join(DIR, 'credits.json'), 'utf8'));
const items = fs.readdirSync(DIR).filter((f) => f.endsWith('.jpg')).map((f) => f.slice(0, -4)).filter((n) => !only.length || only.includes(n)).sort();
const T = 200, COLS = 8, ROWS = 5, per = COLS * ROWS;
const escX = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
for (let page = 0; page * per < items.length; page++) {
  const chunk = items.slice(page * per, (page + 1) * per);
  const comps = [];
  for (let i = 0; i < chunk.length; i++) {
    const n = chunk[i];
    const img = await sharp(path.join(DIR, `${n}.jpg`)).resize(T, T).png().toBuffer();
    const label = Buffer.from(`<svg width="${T}" height="22"><rect width="100%" height="100%" fill="${credits[n]?.plain ? '#1f4d2b' : '#8a2b2b'}"/><text x="4" y="16" font-size="13" fill="#fff" font-family="Arial">${escX(n.slice(0, 26))}</text></svg>`);
    const x = (i % COLS) * T, y = Math.floor(i / COLS) * (T + 22);
    comps.push({ input: label, left: x, top: y }, { input: img, left: x, top: y + 22 });
  }
  const rows = Math.ceil(chunk.length / COLS);
  await sharp({ create: { width: COLS * T, height: rows * (T + 22), channels: 3, background: '#ddd' } }).composite(comps).jpeg({ quality: 80 }).toFile(path.join(OUT, `review-${page}.jpg`));
}
console.log('sheets', Math.ceil(items.length / per), 'photos', items.length);
