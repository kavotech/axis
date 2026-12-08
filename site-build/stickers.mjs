// Removes the third-party brand stickers and topseal labels from fruit photos by filling each label
// area with nearby skin/fruit texture from the same photo, colour-matched to its surroundings.
// Positions are given once per image (on its largest copy) and mapped onto every resized copy,
// which the CMS produced as crops around a focal point.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
sharp.cache(false);

// id (media folder) -> reference size and stickers [cx, cy, r] (cx/cy as fractions of width/height,
// r as a fraction of the longer side).
export const STICKERS = {
  // loose fruit with "EAT ME" / "Ready to eat" stickers (packs and punnets are left as they are)
  i2ygmucc: { W: 1000, H: 1000, s: [[0.485, 0.18, 0.135, 1, 0.66], [0.515, 0.665, 0.11, 3, 0.8]] },
  vvcnlyln: { W: 1000, H: 1000, s: [[0.625, 0.37, 0.085], [0.515, 0.27, 0.058], [0.62, 0.28, 0.045]] },
  '42uj03cp': { W: 816, H: 544, s: [[0.032, 0.404, 0.05], [0.458, 0.56, 0.052], [0.783, 0.594, 0.048], [0.182, 0.703, 0.052], [0.758, 0.951, 0.04]] },
  '243iskf3': { W: 560, H: 560, s: [[0.345, 0.43, 0.092]] },
  llylqqi0: { W: 560, H: 560, s: [[0.59, 0.395, 0.088]] },
  rusltbda: { W: 560, H: 560, s: [[0.62, 0.49, 0.092]] },
  zpznvs4g: { W: 1080, H: 1080, s: [[0.48, 0.565, 0.118]] },
  '1jonxbjb': { W: 816, H: 544, s: [[0.522, 0.085, 0.049], [0.907, 0.115, 0.04], [0.711, 0.045, 0.036], [0.678, 0.245, 0.052], [0.879, 0.24, 0.049], [0.246, 0.388, 0.049], [0.412, 0.39, 0.047], [0.433, 0.505, 0.047], [0.572, 0.53, 0.048], [0.151, 0.592, 0.052]] },
  jvtbsw2w: { W: 420, H: 420, s: [[0.545, 0.29, 0.112], [0.585, 0.69, 0.074]] },
  rtmp1ia2: { W: 420, H: 420, s: [[0.76, 0.555, 0.085]] },
  olmbnt3m: { W: 816, H: 544, s: [[0.601, 0.269, 0.037], [0.504, 0.627, 0.037]] },
};

// Fill the disc (cx, cy, R) by continuing the surrounding colours smoothly inwards, then add
// fine grain matching the skin texture just outside the disc so the patch does not look flat.
function removeDisc(px, W, H, C, cx, cy, R, gm = 1, k = 1) {
  const at = (x, y, k) => px[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * C + k];
  const x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(W - 1, Math.ceil(cx + R));
  const y0 = Math.max(0, Math.floor(cy - R * k)), y1 = Math.min(H - 1, Math.ceil(cy + R * k));
  const inDisc = (x, y) => ((x - cx) / R) ** 2 + ((y - cy) / (R * k)) ** 2 <= 1;
  // boundary samples just outside the disc (averaged over a small neighbourhood)
  const N = Math.max(48, Math.min(256, Math.round(R * 2)));
  const pad = Math.max(2, R * 0.06), half = Math.max(1, Math.round(R * 0.03));
  const ring = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const bx = Math.round(cx + Math.cos(t) * (R + pad)), by = Math.round(cy + Math.sin(t) * (R * k + pad));
    if (bx < 0 || by < 0 || bx >= W || by >= H) continue;
    if (C === 4 && at(bx, by, 3) < 128) continue; // skip transparent background
    const c = [0, 0, 0]; let n = 0;
    for (let yy = by - half; yy <= by + half; yy++) for (let xx = bx - half; xx <= bx + half; xx++) {
      if (inDisc(xx, yy)) continue;
      for (let k = 0; k < 3; k++) c[k] += at(xx, yy, k);
      n++;
    }
    if (n) ring.push([bx, by, c.map((v) => v / n)]);
  }
  if (ring.length < 8) return false;
  const med = [0, 1, 2].map((k) => ring.map((r) => r[2][k]).sort((a, b) => a - b)[ring.length >> 1]);
  const kept = ring.filter((r) => Math.hypot(r[2][0] - med[0], r[2][1] - med[1], r[2][2] - med[2]) < 95);
  if (kept.length >= 8 && kept.length < ring.length) ring.splice(0, ring.length, ...kept);
  // grain: spread of luminance around the local mean in a band outside the disc
  let s2 = 0, sn = 0;
  for (const [bx, by, c] of ring) {
    const m = (c[0] + c[1] + c[2]) / 3;
    for (let j = 0; j < 4; j++) {
      const xx = bx + ((j & 1) ? 1 : -1) * half, yy = by + ((j & 2) ? 1 : -1) * half;
      if (inDisc(xx, yy)) continue;
      const l = (at(xx, yy, 0) + at(xx, yy, 1) + at(xx, yy, 2)) / 3;
      s2 += (l - m) ** 2; sn++;
    }
  }
  const grain = Math.min(9 * gm, 0.5 * gm * Math.sqrt(s2 / Math.max(1, sn)));
  let seed = 12345 + Math.round(cx * 7 + cy * 13);
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  // grain field, lightly blurred so it reads as skin texture rather than pixel noise
  const g = new Float32Array(bw * bh);
  for (let i = 0; i < g.length; i++) g[i] = (rnd() + rnd() + rnd() - 1.5) * 2;
  const gb = new Float32Array(bw * bh);
  const br = Math.max(1, Math.round(R / (gm > 1 ? 60 : 90)));
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    let s = 0, n = 0;
    for (let yy = Math.max(0, y - br); yy <= Math.min(bh - 1, y + br); yy++) for (let xx = Math.max(0, x - br); xx <= Math.min(bw - 1, x + br); xx++) { s += g[yy * bw + xx]; n++; }
    gb[y * bw + x] = s / n;
  }
  let gs = 0; for (let i = 0; i < gb.length; i++) gs += gb[i] * gb[i];
  const gnorm = Math.sqrt(gs / gb.length) || 1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (!inDisc(x, y)) continue;
    let wsum = 0, d0 = 0, d1 = 0, d2 = 0;
    for (const [bx, by, c] of ring) { const w = 1 / ((bx - x) ** 2 + (by - y) ** 2 + 1) ** 1.6; wsum += w; d0 += w * c[0]; d1 += w * c[1]; d2 += w * c[2]; }
    const n = (gb[(y - y0) * bw + (x - x0)] / gnorm) * grain;
    const p = (y * W + x) * C;
    px[p] = Math.max(0, Math.min(255, Math.round(d0 / wsum + n)));
    px[p + 1] = Math.max(0, Math.min(255, Math.round(d1 / wsum + n)));
    px[p + 2] = Math.max(0, Math.min(255, Math.round(d2 / wsum + n)));
  }
  return true;
}

export async function applyStickers(dst, _unused, srcMedia) {
  let n = 0;
  for (const [id, cfg] of Object.entries(STICKERS)) {
    const dir = path.join(dst, 'media', id);
    if (!fs.existsSync(dir)) continue;
    // the CMS crops resized copies around a focal point (rxy) saved in the original URLs
    let fx = 0.5, fy = 0.5;
    const sdir = srcMedia && path.join(srcMedia, id);
    if (sdir && fs.existsSync(sdir)) {
      const m = fs.readdirSync(sdir).map((f) => f.match(/rxy=([\d.]+),([\d.]+)/)).find(Boolean);
      if (m) { fx = +m[1]; fy = +m[2]; }
    }
    for (const f of fs.readdirSync(dir)) {
      const file = path.join(dir, f);
      if (!/\.(png|jpe?g|webp)$/i.test(f)) continue;
      const src = fs.readFileSync(file);
      const meta = await sharp(src).metadata();
      const fw = meta.width, fh = meta.height;
      const sc = Math.max(fw / cfg.W, fh / cfg.H);
      const clamp = (v, max) => Math.min(Math.max(v, 0), max);
      const ox = clamp(fx * cfg.W * sc - fw / 2, cfg.W * sc - fw), oy = clamp(fy * cfg.H * sc - fh / 2, cfg.H * sc - fh);
      const discs = [];
      for (const [cx, cy, r, gm = 1, k = 1] of cfg.s) {
        const x = cx * cfg.W * sc - ox, y = cy * cfg.H * sc - oy, R = 1.15 * r * Math.max(cfg.W, cfg.H) * sc;
        if (x + R < 0 || y + R < 0 || x - R > fw || y - R > fh) continue;
        discs.push([x, y, R, gm, k]);
      }
      if (!discs.length) continue;
      const { data, info } = await sharp(src).raw().toBuffer({ resolveWithObject: true });
      const C = info.channels;
      const blocked = new Uint8Array(fw * fh);
      for (const [x, y, R] of discs) {
        const m = R * 1.15;
        for (let yy = Math.max(0, Math.floor(y - m)); yy <= Math.min(fh - 1, Math.ceil(y + m)); yy++)
          for (let xx = Math.max(0, Math.floor(x - m)); xx <= Math.min(fw - 1, Math.ceil(x + m)); xx++)
            if ((xx - x) ** 2 + (yy - y) ** 2 <= m * m) blocked[yy * fw + xx] = 1;
      }
      for (const [x, y, R, gm, k] of discs) removeDisc(data, fw, fh, C, x, y, R, gm, k);
      let img = sharp(data, { raw: { width: fw, height: fh, channels: C } });
      const ext = f.split('.').pop().toLowerCase();
      img = ext === 'png' ? img.png() : ext === 'webp' ? img.webp({ quality: 85 }) : img.jpeg({ quality: 88, mozjpeg: true });
      const buf = await img.toBuffer();
      fs.chmodSync(file, 0o666);
      fs.writeFileSync(file, buf);
      n++;
    }
  }
  return n;
}
