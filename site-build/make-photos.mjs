// Downloads the chosen Pixabay photos (assets/catalogue/picks.json: term -> candidate number) and makes the
// product shots: background cleaned to white, product trimmed and centred on a 560px white square.
// Writes assets/catalogue/<term>.jpg and credits.json. Usage: node make-photos.mjs <candidatesDir> [--force]
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
sharp.cache(false);

const CAND = process.argv[2];
const force = process.argv.includes('--force');
const DIR = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), 'assets', 'catalogue');
const cand = JSON.parse(fs.readFileSync(path.join(CAND, 'candidates.json'), 'utf8'));
// second search round: PICKS=assets/catalogue/picks-2.json with its own candidates folder
const picks = JSON.parse(fs.readFileSync(process.env.PICKS || path.join(DIR, 'picks.json'), 'utf8'));
const CRED = path.join(DIR, 'credits.json');
const credits = fs.existsSync(CRED) ? JSON.parse(fs.readFileSync(CRED, 'utf8')) : {};
const SIZE = 560;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) { for (let t = 0; t < 3; t++) { try { const r = await fetch(url); if (r.ok) return Buffer.from(await r.arrayBuffer()); } catch {} await sleep(1500); } return null; }

async function whiteEdge(buf) {
  const { data, info } = await sharp(buf).flatten({ background: '#fff' }).resize(100, 100, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  let n = 0, w = 0;
  for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) {
    if (x > 3 && x < 96 && y > 3 && y < 96) continue;
    const i = (y * 100 + x) * info.channels; n++;
    if (Math.min(data[i], data[i + 1], data[i + 2]) > 222) w++;
  }
  return w / n;
}

// Background removal: flood fill from the edges over the light, even studio background and turn it white,
// with a soft edge. Returns null when the background is not a plain light one.
async function whiten(buf) {
  const { data, info } = await sharp(buf).flatten({ background: '#fff' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, px = (x, y) => (y * W + x) * 3;
  const border = [];
  for (let x = 0; x < W; x += 4) border.push(px(x, 0), px(x, H - 1));
  for (let y = 0; y < H; y += 4) border.push(px(0, y), px(W - 1, y));
  const lum = (i) => (data[i] + data[i + 1] + data[i + 2]) / 3;
  const light = border.filter((i) => lum(i) > 175 && Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) < 30);
  if (light.length / border.length < 0.7) return null;
  const bg = [0, 1, 2].map((k) => light.reduce((s, i) => s + data[i + k], 0) / light.length);
  const TOL = 34, dist = (i) => Math.max(Math.abs(data[i] - bg[0]), Math.abs(data[i + 1] - bg[1]), Math.abs(data[i + 2] - bg[2]));
  const seen = new Uint8Array(W * H), stack = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const p = stack.pop(); if (seen[p]) continue;
    const i = p * 3; if (dist(i) > TOL && lum(i) < 238) continue; // stop at the product (very bright pixels are always background)
    seen[p] = 1;
    const x = p % W, y = (p / W) | 0;
    if (x > 0) stack.push(p - 1); if (x < W - 1) stack.push(p + 1); if (y > 0) stack.push(p - W); if (y < H - 1) stack.push(p + W);
  }
  // soft edge: background = white, pixels touching the background blend half-way
  const out = Buffer.from(data);
  for (let p = 0; p < W * H; p++) {
    const i = p * 3;
    if (seen[p]) { out[i] = out[i + 1] = out[i + 2] = 255; continue; }
    const x = p % W, y = (p / W) | 0;
    const edge = (x > 0 && seen[p - 1]) || (x < W - 1 && seen[p + 1]) || (y > 0 && seen[p - W]) || (y < H - 1 && seen[p + W]);
    if (edge) for (let k = 0; k < 3; k++) out[i + k] = Math.round((out[i + k] + 255) / 2);
  }
  return sharp(out, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
}

// pale products on a pale background: only near-white pixels are whitened, no edge fill
const PALE = new Set(['garlic', 'garlic-powder', 'cocoa-powder']);
async function gentle(buf) {
  const { data, info } = await sharp(buf).flatten({ background: '#fff' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const m = Math.min(data[i], data[i + 1], data[i + 2]);
    if (m > 222) { const k = Math.min(1, (m - 222) / 22); for (let j = 0; j < 3; j++) data[i + j] = Math.round(data[i + j] + (255 - data[i + j]) * k); }
  }
  return sharp(data, { raw: info }).png().toBuffer();
}
const ROUND = new Set(['cocoa-butter']); // keep its own background, round crop
async function prepare(buf, term) {
  const clean = ROUND.has(term) ? null : PALE.has(term) ? await gentle(buf) : await whiten(buf);
  const plain = !!clean;
  if (!plain) { // photo with its own background: round crop on white, like the homepage slides
    const inner = Math.round(SIZE * 0.8);
    const mask = Buffer.from(`<svg width="${inner}" height="${inner}"><circle cx="${inner / 2}" cy="${inner / 2}" r="${inner / 2}" fill="#fff"/></svg>`);
    const sq = await sharp(buf).resize(inner, inner, { fit: 'cover', position: 'attention' }).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
    return { plain, out: await sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: '#ffffff' } }).composite([{ input: sq, left: Math.round((SIZE - inner) / 2), top: Math.round((SIZE - inner) / 2) }]).jpeg({ quality: 86, mozjpeg: true }).toBuffer() };
  }
  let trimmed; try { trimmed = await sharp(clean).trim({ background: '#ffffff', threshold: 10 }).png().toBuffer(); } catch { trimmed = clean; }
  const inner = Math.round(SIZE * 0.84);
  const fitted = await sharp(trimmed).resize(inner, inner, { fit: 'inside' }).png().toBuffer();
  const m = await sharp(fitted).metadata();
  return { plain, out: await sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: '#ffffff' } }).composite([{ input: fitted, left: Math.round((SIZE - m.width) / 2), top: Math.round((SIZE - m.height) / 2) }]).jpeg({ quality: 86, mozjpeg: true }).toBuffer() };
}

const jobs = Object.entries(picks);
await Promise.all([0, 1, 2, 3].map(async () => {
  while (jobs.length) {
    const [term, idx] = jobs.shift();
    const c = cand[term]?.[idx];
    if (!c) { console.log('no candidate', term, idx); continue; }
    const out = path.join(DIR, `${term}.jpg`);
    if (!force && fs.existsSync(out) && credits[term]?.id === c.id) continue;
    const cache = path.join(CAND, term, 'large.jpg');
    const buf = fs.existsSync(cache) ? fs.readFileSync(cache) : ((await get(c.large)) || (await get(c.web)));
    if (buf && !fs.existsSync(cache)) fs.writeFileSync(cache, buf);
    if (!buf) { console.log('FAILED', term); continue; }
    const { plain, out: jpg } = await prepare(buf, term);
    fs.writeFileSync(out, jpg);
    credits[term] = { source: 'Pixabay', id: c.id, title: `Pixabay photo ${c.id}`, page: c.page, artist: c.user, license: 'Pixabay Content License', plain };
    console.log('ok', term, plain ? 'cut-out' : 'round');
  }
}));
fs.writeFileSync(CRED, JSON.stringify(credits, null, 1));
console.log('done', Object.keys(credits).length);
