// Axis Agro assets for the built site: logos, Axis photos, round
// category pictures for the homepage slider, and the link-preview image.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const PUB = path.resolve(TOOLS, '..', 'public');

export async function axisAssets(DST, C) {
  const img = path.join(DST, 'dist', 'images');
  fs.mkdirSync(img, { recursive: true });

  // Axis logos (made from the supplied artwork by logo-cutout.mjs): green on light backgrounds,
  // white on the dark green header, menu bar and cookie notice. Full logo where there is room, icon where it is small.
  for (const n of ['axis-logo-full', 'axis-icon']) {
    const src = path.join(PUB, 'brand', `${n}.png`);
    await sharp(src).resize({ width: 700, withoutEnlargement: true }).png({ compressionLevel: 9 }).toFile(path.join(img, `${n}.png`));
    const { data, info } = await sharp(src).resize({ width: 700, withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = 255;
    await sharp(data, { raw: info }).png({ compressionLevel: 9 }).toFile(path.join(img, `${n}-white.png`));
  }

  // Light version of the header pattern for the white header: green ground turns white, the pattern lines pale green
  {
    const pat = path.join(img, 'bd1b39ab7cb73bf0852e.png');
    if (fs.existsSync(pat)) {
      const { data, info } = await sharp(pat).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const bg = [data[0], data[1], data[2]];
      for (let i = 0; i < data.length; i += 3) {
        const t = Math.min(1, (Math.abs(data[i] - bg[0]) + Math.abs(data[i + 1] - bg[1]) + Math.abs(data[i + 2] - bg[2])) / 45);
        const to = [226, 238, 222];
        for (let k = 0; k < 3; k++) data[i + k] = Math.round(255 + (to[k] - 255) * t);
      }
      await sharp(data, { raw: info }).png({ compressionLevel: 9 }).toFile(path.join(img, 'header-pattern-light.png'));
    }
  }

  // Axis photos (served from /images, as on the current site)
  fs.cpSync(path.join(PUB, 'images'), path.join(DST, 'images'), { recursive: true });

  // Product photos (cut-outs on white) for the range
  const CAT_DIR = path.join(TOOLS, 'assets', 'catalogue');
  const credits = fs.existsSync(path.join(CAT_DIR, 'credits.json')) ? JSON.parse(fs.readFileSync(path.join(CAT_DIR, 'credits.json'), 'utf8')) : {};
  fs.mkdirSync(path.join(DST, 'dist', 'catalogue'), { recursive: true });
  if (fs.existsSync(CAT_DIR)) for (const f of fs.readdirSync(CAT_DIR)) if (f.endsWith('.jpg')) fs.copyFileSync(path.join(CAT_DIR, f), path.join(DST, 'dist', 'catalogue', f));

  // Homepage category slides: product cut-out with the white made see-through, else a round Axis photo
  const cats = path.join(DST, 'dist', 'categories');
  fs.mkdirSync(cats, { recursive: true });
  const S = 420;
  const mask = Buffer.from(`<svg width="${S}" height="${S}"><circle cx="${S / 2}" cy="${S / 2}" r="${S / 2 - 6}" fill="#fff"/></svg>`);
  for (const [slug, c] of Object.entries(C.categories)) {
    const photo = C.CAT_PHOTO[slug];
    const cut = photo && credits[photo]?.plain && path.join(CAT_DIR, `${photo}.jpg`);
    if (cut && fs.existsSync(cut)) { await sharp(await cutout(cut, S)).webp({ quality: 85, alphaQuality: 90 }).toFile(path.join(cats, `${slug}.webp`)); continue; }
    const src = path.join(PUB, c.image.replace(/^\//, ''));
    if (!fs.existsSync(src)) { console.warn('  [assets] missing category image', c.image); continue; }
    await sharp(src).resize(S, S, { fit: 'cover' }).composite([{ input: mask, blend: 'dest-in' }]).webp({ quality: 82 }).toFile(path.join(cats, `${slug}.webp`));
  }

  // Link-preview image: Axis photo with the Axis logo on a white card
  const W = 1200, H = 630;
  const photo = await sharp(path.join(PUB, 'images', 'uganda-hills.webp')).resize(W, H, { fit: 'cover' }).toBuffer();
  const logo = await sharp(path.join(PUB, 'brand', 'axis-logo-full.png')).resize(360, 186, { fit: 'inside' }).toBuffer();
  const card = Buffer.from(`<svg width="440" height="260"><rect width="440" height="260" rx="22" fill="#fff" fill-opacity="0.94"/></svg>`);
  await sharp(photo).composite([{ input: card, left: 60, top: 60 }, { input: logo, left: 100, top: 97 }]).jpeg({ quality: 84 }).toFile(path.join(DST, 'dist', 'og-image.jpg'));
}

// White backdrop connected to the edges becomes transparent (soft edge), product kept as is
export async function cutout(file, size) {
  const { data, info } = await sharp(file).resize(size, size, { fit: 'contain', background: '#fff' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, n = W * H;
  const light = (i) => Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  const bg = new Uint8Array(n), stack = [];
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const i = stack.pop();
    if (bg[i] || light(i) < 226) continue;
    bg[i] = 1;
    const x = i % W, y = (i / W) | 0;
    if (x > 0) stack.push(i - 1); if (x < W - 1) stack.push(i + 1); if (y > 0) stack.push(i - W); if (y < H - 1) stack.push(i + W);
  }
  for (let i = 0; i < n; i++) if (bg[i]) data[i * 4 + 3] = Math.max(0, Math.min(255, Math.round((255 - light(i)) * 8)));
  return sharp(data, { raw: info }).png().toBuffer();
}
