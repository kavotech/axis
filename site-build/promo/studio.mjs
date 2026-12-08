// Local studio for making videos in Chrome (no ffmpeg needed): serves the promo pages, the site's public/
// files and the build assets on one origin, and saves what the page records. Local only (127.0.0.1).
// Usage: node promo/studio.mjs [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOTS = { nm: path.resolve(HERE, '../node_modules'), public: path.resolve(HERE, '../../public'), assets: path.resolve(HERE, '../assets'), shots: path.join(HERE, 'shots'), out: path.join(HERE, 'out'), '': HERE };
const PORT = +process.argv[2] || 8097;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.webm': 'video/webm' };
fs.mkdirSync(ROOTS.out, { recursive: true });

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = decodeURIComponent(url.pathname);
  if (req.method === 'POST' && p.startsWith('/save/')) {
    const name = path.basename(p.slice(6));
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => { fs.writeFileSync(path.join(ROOTS.out, name), Buffer.concat(chunks)); console.log('saved', name, Buffer.concat(chunks).length); res.writeHead(200).end('ok'); });
    return;
  }
  const [, top, ...rest] = p.split('/');
  const root = ROOTS[top] !== undefined && top ? ROOTS[top] : ROOTS[''];
  const rel = ROOTS[top] !== undefined && top ? rest.join('/') : p.slice(1);
  const file = path.join(root, rel || 'index.html');
  if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404).end('Not found'); return; }
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range;
    if (range) {
      const [s, e] = range.replace('bytes=', '').split('-');
      const start = +s, end = e ? +e : st.size - 1;
      res.writeHead(206, { 'content-type': type, 'content-range': `bytes ${start}-${end}/${st.size}`, 'accept-ranges': 'bytes', 'content-length': end - start + 1 });
      fs.createReadStream(file, { start, end }).pipe(res);
      return;
    }
    res.writeHead(200, { 'content-type': type, 'content-length': st.size, 'accept-ranges': 'bytes', 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
}).listen(PORT, '127.0.0.1', () => console.log(`studio http://localhost:${PORT}/`));
