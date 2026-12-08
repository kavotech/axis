// Contact sheet of every distinct photo in out/media (largest copy per media id), labelled by id.
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp';
const OUT = process.argv[2];
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const best = new Map();
for (const f of walk('out/media')) { if (!/\.(jpe?g|png|webp)$/i.test(f) || /\.webp$/i.test(f)) continue; const id = f.split(path.sep)[2]; const s = fs.statSync(f).size; if (!best.has(id) || best.get(id).s < s) best.set(id, { f, s }); }
const items = [...best.entries()].sort();
const T = 220, COLS = 8, per = 48;
for (let page = 0; page * per < items.length; page++) {
  const chunk = items.slice(page * per, (page + 1) * per); const rows = Math.ceil(chunk.length / COLS);
  const comps = [];
  for (let i = 0; i < chunk.length; i++) {
    const [id, { f }] = chunk[i];
    const img = await sharp(f).resize(T, T - 24, { fit: 'cover' }).png().toBuffer();
    const label = Buffer.from(`<svg width="${T}" height="24"><rect width="100%" height="100%" fill="#000"/><text x="4" y="17" font-size="14" fill="#fff" font-family="Arial">${id} ${path.basename(f).slice(0, 18)}</text></svg>`);
    const x = (i % COLS) * T, y = Math.floor(i / COLS) * T;
    comps.push({ input: img, left: x, top: y + 24 }, { input: label, left: x, top: y });
  }
  await sharp({ create: { width: COLS * T, height: rows * T, channels: 3, background: '#fff' } }).composite(comps).jpeg({ quality: 80 }).toFile(`${OUT}/sheet-${page}.jpg`);
}
console.log('ids', items.length);
