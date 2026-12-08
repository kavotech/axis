// Speed optimisations applied to the built prototype:
// - fonts: woff2 files cut down to the characters an English site uses (much smaller downloads)
// - images: oversized photos scaled down, JPEGs recompressed, decorative PNGs reduced,
//   and a WebP copy of every photo (served to browsers that support it via <picture>)
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import subsetFont from 'subset-font';
sharp.cache(false);

const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];

// Basic Latin, Latin-1 (accents, £, ×, ½…), dashes, quotes, bullet, ellipsis, euro, trade mark
const TEXT = [[0x20, 0x7e], [0xa0, 0xff], [0x2010, 0x2027], [0x20ac, 0x20ac], [0x2122, 0x2122]]
  .flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i))).join('');
const FONTS = ['axis-sans-400', 'axis-sans-500', 'axis-sans-700', 'axis-heading', 'axis-script'];

export async function optimize(dst) {
  const stats = { fontsBefore: 0, fontsAfter: 0, imgBefore: 0, imgAfter: 0, webp: 0 };

  for (const id of FONTS) {
    const f = path.join(dst, 'dist', 'fonts', `${id}.woff2`);
    if (!fs.existsSync(f)) continue;
    const src = fs.readFileSync(f);
    const out = await subsetFont(src, TEXT, { targetFormat: 'woff2' });
    stats.fontsBefore += src.length; stats.fontsAfter += out.length;
    if (out.length < src.length) fs.writeFileSync(f, out);
  }

  const save = (file, buf, before) => { if (buf.length < before) { fs.writeFileSync(file, buf); return buf.length; } return before; };

  // decorative images in the stylesheet (patterns, illustrations) and the logo
  for (const file of walk(path.join(dst, 'dist', 'images')).filter((f) => /.(png|jpe?g)$/i.test(f))) {
    const src = fs.readFileSync(file); stats.imgBefore += src.length;
    let img = sharp(src);
    const m = await img.metadata();
    if (/punjab-logo\.png$/.test(file) && m.width > 560) img = img.resize(560);
    else if (m.width > 2400) img = img.resize(2400);
    let buf = src;
    if (/\.png$/i.test(file)) buf = await img.png({ palette: true, quality: 90, effort: 10, compressionLevel: 9 }).toBuffer();
    else if (/\.jpe?g$/i.test(file)) buf = await img.jpeg({ quality: 80, mozjpeg: true }).toBuffer();
    stats.imgAfter += save(file, buf, src.length);
    // large illustrations also get a WebP copy (used from prototype-overrides.css)
    if (src.length > 500000) fs.writeFileSync(file.replace(/\.(png|jpe?g)$/i, '.webp'), await sharp(src).resize(1800, null, { withoutEnlargement: true }).webp({ quality: 80, alphaQuality: 85 }).toBuffer());
  }

  // photos
  for (const file of walk(path.join(dst, 'media'))) {
    if (!/\.(jpe?g|png)$/i.test(file)) continue;
    const src = fs.readFileSync(file); stats.imgBefore += src.length;
    const m = await sharp(src).metadata();
    const big = Math.max(m.width, m.height) > 1920;
    const base = () => { const s = sharp(src).rotate(); return big ? s.resize(1920, 1920, { fit: 'inside' }) : s; };
    let buf;
    if (/\.png$/i.test(file)) buf = await base().png({ compressionLevel: 9, adaptiveFiltering: true, effort: 10 }).toBuffer();
    else buf = await base().jpeg({ quality: 78, mozjpeg: true, progressive: true }).toBuffer();
    stats.imgAfter += save(file, buf, src.length);
    const webp = await base().webp({ quality: 76, alphaQuality: 90, effort: 5 }).toBuffer();
    fs.writeFileSync(file.replace(/\.(jpe?g|png)$/i, '.webp'), webp);
    stats.webp++;
  }
  return stats;
}

// Point <source type="image/webp"> entries at the WebP copies made above.
export function useWebp(html) {
  return html.replace(/<source\b[^>]*type="image\/webp"[^>]*>/g, (tag) => tag.replace(/(\/media\/[^\s",]+)\.(?:jpe?g|png)(?=[\s",])/gi, '$1.webp'));
}
