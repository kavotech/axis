// Turns the reference site's purple into Axis green: CSS, SVG and the patterned PNG/WebP images.
// One HSL mapping for every purple shade, so tints, hovers and patterns stay in step:
// #610e6b (main purple) becomes #1f4d2b (Axis green).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
sharp.cache(false);

const rgb2hsl = (r, g, b) => {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
};
const hsl2rgb = (h, s, l) => {
  h = ((h % 360) + 360) % 360 / 360;
  if (!s) return [l, l, l].map((v) => Math.round(v * 255));
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255));
};
const [H0, S0, L0] = rgb2hsl(0x61, 0x0e, 0x6b), [H1, S1, L1] = rgb2hsl(0x1f, 0x4d, 0x2b);
const isPurple = (h, s) => s > 0.12 && h >= 262 && h <= 335;
export function mapRGB(r, g, b) {
  const [h, s, l] = rgb2hsl(r, g, b);
  if (!isPurple(h, s)) return null;
  const nl = l <= L0 ? l * (L1 / L0) : L1 + (l - L0) * ((1 - L1) / (1 - L0));
  return hsl2rgb(h - H0 + H1, Math.min(1, s * (S1 / S0)), nl);
}
const hex = (a) => '#' + a.map((v) => v.toString(16).padStart(2, '0')).join('');

export function recolourCss(css) {
  css = css.replace(/#([0-9a-f]{6}|[0-9a-f]{3})\b/gi, (m, h) => {
    const x = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const n = mapRGB(parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16));
    return n ? hex(n) : m;
  });
  return css.replace(/rgba?\((\d+),\s*(\d+),\s*(\d+)/g, (m, r, g, b) => {
    const n = mapRGB(+r, +g, +b);
    return n ? `${m.startsWith('rgba') ? 'rgba' : 'rgb'}(${n.join(',')}` : m;
  });
}

async function recolourImage(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let changed = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const n = mapRGB(data[i], data[i + 1], data[i + 2]);
    if (n) { data[i] = n[0]; data[i + 1] = n[1]; data[i + 2] = n[2]; changed++; }
  }
  if (changed < 20) return false;
  const img = sharp(data, { raw: info });
  const buf = file.endsWith('.webp') ? await img.webp({ quality: 90 }).toBuffer() : /.jpe?g$/i.test(file) ? await img.jpeg({ quality: 86 }).toBuffer() : await img.png({ compressionLevel: 9 }).toBuffer();
  fs.writeFileSync(file, buf);
  return true;
}

export async function recolour(DST) {
  const dist = path.join(DST, 'dist');
  let css = 0, img = 0;
  for (const f of fs.readdirSync(dist)) if (f.endsWith('.css')) { const p = path.join(dist, f); fs.writeFileSync(p, recolourCss(fs.readFileSync(p, 'utf8'))); css++; }
  const dir = path.join(dist, 'images');
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (f.endsWith('.svg')) { const s = fs.readFileSync(p, 'utf8'), t = recolourCss(s); if (s !== t) { fs.writeFileSync(p, t); img++; } }
    else if (/\.(png|webp)$/.test(f) && !/^axis-logo/.test(f)) { if (await recolourImage(p)) img++; }
  }
  // reference product photos shot on a purple background
  for (const id of ['vvcnlyln']) {
    const d = path.join(DST, 'media', id);
    if (fs.existsSync(d)) for (const f of fs.readdirSync(d)) if (/.(jpe?g|png|webp)$/i.test(f) && await recolourImage(path.join(d, f))) img++;
  }
  return { css, img };
}
