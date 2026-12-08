// Live preview of the redesign: serves out/ and rebuilds whenever a build file changes.
// Usage: node site-build/watch.mjs [port]
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.argv[2] || '8095';
const LIVE = path.join(DIR, 'live-root.txt');
const current = () => (fs.existsSync(LIVE) ? fs.readFileSync(LIVE, 'utf8').trim() : '');
if (!current()) fs.writeFileSync(LIVE, 'out');
spawn(process.execPath, [path.join(DIR, 'serve.mjs'), PORT, 'live'], { cwd: DIR, stdio: 'inherit' });

let running = false, again = false, timer = null;
function build() {
  if (running) { again = true; return; }
  running = true;
  const t = Date.now();
  console.log('[watch] rebuilding...');
  const target = current() === 'live-a' ? 'live-b' : 'live-a';
  const p = spawn(process.execPath, [path.join(DIR, 'build.mjs')], { cwd: DIR, stdio: 'inherit', env: { ...process.env, BUILD_DIR: target } });
  p.on('exit', (code) => {
    if (code === 0) fs.writeFileSync(LIVE, target);
    console.log(`[watch] ${code === 0 ? 'rebuilt' : 'build FAILED'} in ${((Date.now() - t) / 1000).toFixed(1)}s`);
    running = false;
    if (again) { again = false; build(); }
  });
}
const watched = /\.(mjs|css|js|json)$/;
fs.watch(DIR, (ev, f) => {
  if (!f || !watched.test(f) || /^(watch\.mjs|package(-lock)?\.json)$/.test(f)) return;
  clearTimeout(timer);
  timer = setTimeout(build, 400);
});
build();
