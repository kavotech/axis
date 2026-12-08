// Turns the supplied Axis logo JPGs (green on white) into trimmed transparent PNGs:
// public/brand/axis-icon.png (mark only) and public/brand/axis-logo-full.png (mark + name).
import path from 'node:path';
import sharp from 'sharp';
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const PUB = path.join(HERE, '..', 'public', 'brand');
async function cut(src, out) {
  const { data, info } = await sharp(path.join(HERE, 'assets', 'brand', src)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // logo colour = average of the clearly-inked pixels
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < data.length; i += 3) if (Math.max(data[i], data[i + 1], data[i + 2]) < 110) { r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
  r = Math.round(r / n); g = Math.round(g / n); b = Math.round(b / n);
  const ink = Math.max(r, g, b);
  const px = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
    const light = (data[i] + data[i + 1] + data[i + 2]) / 3;
    const a = Math.max(0, Math.min(1, (238 - light) / (238 - ink - 20)));
    px[j] = r; px[j + 1] = g; px[j + 2] = b; px[j + 3] = Math.round(a * 255);
  }
  await sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } }).trim({ threshold: 1 }).png({ compressionLevel: 9 }).toFile(path.join(PUB, out));
  console.log(out, `rgb(${r},${g},${b})`, (await sharp(path.join(PUB, out)).metadata()).width);
}
await cut('axis-icon-source.jpg', 'axis-icon.png');
await cut('axis-logo-source.jpg', 'axis-logo-full.png');
