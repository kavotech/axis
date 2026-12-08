// Pixabay candidates (free licence for commercial use) for every catalogue photo term:
// cut-out / white-background shots first. Saves small previews and labelled sheets for choosing by eye.
// Key: PIXABAY_API_KEY in the git-ignored .env.local. Usage: node candidates-px.mjs <outDir> [term ...]
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { loadCatalogue } from './catalogue.mjs';
sharp.cache(false);

const OUT = process.argv[2];
const only = process.argv.slice(3);
fs.mkdirSync(OUT, { recursive: true });
const KEY = (fs.readFileSync(new URL('./.env.local', import.meta.url), 'utf8').match(/^PIXABAY_API_KEY=(.+)$/m) || [])[1]?.trim();
if (!KEY) throw new Error('PIXABAY_API_KEY missing in .env.local');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Simpler English search words for Pixabay where the catalogue term is botanical
const PX = { 'coccinia-grandis-fruit': 'ivy gourd', 'luffa-acutangula': 'ridge gourd', 'solanum-scabrum': 'african nightshade', 'cleome-gynandra': 'spider plant leaves', 'xanthosoma-tuber': 'cocoyam', 'calabash-bottle-gourd': 'bottle gourd', 'lablab-beans': 'hyacinth beans', 'green-cooking-bananas': 'green bananas', 'physalis-fruit': 'physalis', 'pitaya-fruit': 'dragon fruit', 'cranberry-beans': 'borlotti beans', 'yellow-beans-dry': 'yellow beans', 'cascara-coffee-cherry': 'coffee cherries', 'oilseed-cake': 'sunflower seeds', 'bran': 'bran', 'cocoa-mass': 'cocoa', 'essential-oil-bottle': 'essential oil', orange: 'orange fruit', rice: 'rice grains', 'passion-fruit': 'maracuja', 'cashew-nuts': 'cashew', 'black-bean': 'black beans', peanuts: 'peanuts', 'white-bean': 'white beans', 'baobab-fruit': 'baobab', 'wheat-bran': 'wheat bran', 'curry-leaves': 'curry leaf' };

if (process.env.PXQ) Object.assign(PX, JSON.parse(fs.readFileSync(process.env.PXQ, 'utf8')));
let last = 0;
async function api(q) {
  for (let t = 0; t < 4; t++) {
    const wait = 700 - (Date.now() - last); if (wait > 0) await sleep(wait); // stay under 100 requests a minute
    last = Date.now();
    try {
      const r = await fetch('https://pixabay.com/api/?' + new URLSearchParams({ key: KEY, q, image_type: 'photo', per_page: '20', safesearch: 'true' }));
      if (r.status === 429) { await sleep(15000); continue; }
      if (!r.ok) return [];
      return (await r.json()).hits || [];
    } catch { await sleep(3000); }
  }
  return [];
}
async function get(url) { for (let t = 0; t < 3; t++) { try { const r = await fetch(url); if (r.ok) return Buffer.from(await r.arrayBuffer()); } catch {} await sleep(1500); } return null; }
async function whiteEdge(buf) {
  const { data, info } = await sharp(buf).flatten({ background: '#fff' }).resize(100, 100, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  let n = 0, w = 0;
  for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) {
    if (x > 3 && x < 96 && y > 3 && y < 96) continue;
    const i = (y * 100 + x) * info.channels; n++;
    const mn = Math.min(data[i], data[i + 1], data[i + 2]), mx = Math.max(data[i], data[i + 1], data[i + 2]);
    if (mn > 222 && mx - mn < 22) w++;
  }
  return w / n;
}

const terms = new Map();
for (const c of loadCatalogue()) for (const p of c.products) if (!terms.has(p.photo)) terms.set(p.photo, p.query);
const file = path.join(OUT, 'candidates.json');
const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
const queue = [...terms].filter(([t]) => !only.length || only.includes(t));
let done = 0;
await Promise.all([0, 1, 2].map(async () => {
  while (queue.length) {
    const [term, q0] = queue.shift();
    const q = PX[term] || q0;
    const seen = new Set(), cands = [];
    for (const query of [`${q} isolated`, `${q} transparent`, q]) {
      for (const h of await api(query)) if (!seen.has(h.id)) {
        seen.add(h.id);
        cands.push({ id: h.id, tags: h.tags, page: h.pageURL, user: h.user, preview: h.previewURL, web: h.webformatURL, large: h.largeImageURL, w: h.imageWidth, h: h.imageHeight });
      }
    }
    const scored = [];
    for (const c of cands.slice(0, 24)) {
      const b = await get(c.preview);
      if (!b) continue;
      scored.push({ ...c, white: await whiteEdge(b), buf: b });
    }
    // plain backgrounds first, otherwise keep Pixabay's relevance order
    scored.sort((a, b) => (b.white > 0.85) - (a.white > 0.85));
    all[term] = scored.slice(0, 8).map(({ buf, ...c }) => c);
    const d = path.join(OUT, term); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
    scored.slice(0, 8).forEach((c, i) => fs.writeFileSync(path.join(d, `${i}.jpg`), c.buf));
    fs.writeFileSync(file, JSON.stringify(all, null, 1));
    console.log(`[${++done}] ${term} ${scored.length}`);
  }
}));

// sheets: one row per term, 8 candidates numbered 0-7
const T = 130, L = 170, rows = Object.keys(all).filter((t) => terms.has(t) && (!only.length || only.includes(t))).sort(), per = 12;
const escX = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
for (let s = 0; s * per < rows.length; s++) {
  const chunk = rows.slice(s * per, (s + 1) * per), comps = [];
  for (const [r, term] of chunk.entries()) {
    const y = r * (T + 4);
    comps.push({ input: Buffer.from(`<svg width="${L}" height="${T}"><rect width="100%" height="100%" fill="#1f4d2b"/><text x="6" y="${T / 2}" font-size="14" fill="#fff" font-family="Arial">${escX(term.slice(0, 22))}</text></svg>`), left: 0, top: y });
    for (let i = 0; i < 8; i++) {
      const f = path.join(OUT, term, `${i}.jpg`);
      if (!fs.existsSync(f)) continue;
      const img = await sharp(f).resize(T - 4, T - 4, { fit: 'contain', background: '#fff' }).composite([{ input: Buffer.from(`<svg width="20" height="18"><rect width="20" height="18" fill="#000"/><text x="6" y="14" font-size="13" fill="#fff" font-family="Arial">${i}</text></svg>`), left: 0, top: 0 }]).png().toBuffer();
      comps.push({ input: img, left: L + i * T, top: y });
    }
  }
  await sharp({ create: { width: L + 8 * T, height: chunk.length * (T + 4), channels: 3, background: '#bbb' } }).composite(comps).jpeg({ quality: 78 }).toFile(path.join(OUT, `sheet-${String(s).padStart(2, '0')}.jpg`));
}
console.log('sheets', Math.ceil(rows.length / per));
