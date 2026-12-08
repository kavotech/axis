// Headless browser sweep of every prototype page at desktop / tablet / mobile widths,
// with the matching original Nature's Pride page (reference build) for comparison.
// Needs both preview servers running (8080 prototype, 8081 reference).
// Usage: node tools/sweep.mjs [--no-ref] [--shots]
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const SHOTS = process.argv.includes('--shots');
const WITH_REF = !process.argv.includes('--no-ref');
const map = JSON.parse(fs.readFileSync(path.join(ROOT, 'notes', 'page-map.json'), 'utf8'));
const WIDTHS = [1440, 768, 375];
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 9333;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pef-sweep-'));
const shotDir = path.join(ROOT, 'notes', 'screens');
if (SHOTS) fs.mkdirSync(shotDir, { recursive: true });

const browser = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let wsUrl;
for (let i = 0; i < 50 && !wsUrl; i++) {
  try { const t = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); wsUrl = t.find((x) => x.type === 'page')?.webSocketDebuggerUrl; } catch {}
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r));
let seq = 0; const pending = new Map(); const listeners = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else listeners.forEach((l) => l(m));
});
const send = (method, params = {}) => new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;

await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable'); await send('Log.enable');

let issues = [];
listeners.push((m) => {
  if (m.method === 'Runtime.exceptionThrown') issues.push('JS exception: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n')[0]);
  if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) issues.push(`HTTP ${m.params.response.status}: ${m.params.response.url}`);
  if (m.method === 'Network.loadingFailed' && !m.params.canceled && m.params.errorText !== 'net::ERR_ABORTED') issues.push(`Load failed (${m.params.errorText}): ${m.params.requestId}`);
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/Failed to load resource/.test(m.params.entry.text)) issues.push('Console: ' + m.params.entry.text);
});
const external = [];
listeners.push((m) => { if (m.method === 'Network.requestWillBeSent') { const u = m.params.request.url; if (!/^(http:\/\/localhost|data:|blob:|about:)/.test(u)) external.push(u); } });

async function visit(url, width, shotName) {
  issues = [];
  await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
  const loaded = new Promise((r) => { const l = (m) => { if (m.method === 'Page.loadEventFired') { listeners.splice(listeners.indexOf(l), 1); r(); } }; listeners.push(l); });
  await send('Page.navigate', { url });
  await Promise.race([loaded, sleep(15000)]);
  await sleep(800);
  // scroll through the page so scroll animations (AOS) and lazy images fire
  await evaluate(`(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,120));}scrollTo(0,0);await new Promise(r=>setTimeout(r,600));})()`);
  const info = await evaluate(`({
    h1: document.querySelector('h1')?.textContent.trim(),
    title: document.title,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    height: document.documentElement.scrollHeight,
    broken: [...document.images].filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.currentSrc||i.src),
    videos: [...document.querySelectorAll('video')].map(v=>({src:v.currentSrc, ready:v.readyState})),
    hidden: [...document.querySelectorAll('[data-aos]')].filter(e=>getComputedStyle(e).opacity==='0').length,
  })`);
  if (shotName) {
    const h = Math.min(info.height, 12000);
    await send('Emulation.setDeviceMetricsOverride', { width, height: h, deviceScaleFactor: 1, mobile: width < 768 });
    await evaluate(`(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,60));}scrollTo(0,0);await new Promise(r=>setTimeout(r,900));})()`);
    const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 60, captureBeyondViewport: false });
    if (s.result?.data) fs.writeFileSync(path.join(shotDir, shotName), Buffer.from(s.result.data, 'base64'));
  }
  return { ...info, issues: [...new Set(issues)] };
}

const results = [];
for (const [out, src] of Object.entries(map)) {
  for (const w of WIDTHS) {
    const name = out.replace(/[\/@=]/g, '_').replace(/\.html$/, '');
    const p = await visit(`http://localhost:8080/${out}`, w, SHOTS ? `${name}__${w}__prototype.jpg` : null);
    let r = null;
    if (WITH_REF) r = await visit(`http://localhost:8081/${src}`, w, SHOTS ? `${name}__${w}__original.jpg` : null);
    results.push({ out, src, w, p, r });
    const flag = (p.issues.length || p.broken.length || p.overflow > 1 || !p.h1 || p.hidden) ? '  <-- check' : '';
    console.log(`${String(w).padStart(4)}  ${out.padEnd(62)} h=${p.height}${r ? ` (orig ${r.height})` : ''} overflow=${p.overflow} hidden=${p.hidden}${flag}`);
  }
}
fs.writeFileSync(path.join(ROOT, 'notes', 'sweep-results.json'), JSON.stringify({ results, externalRequests: [...new Set(external)] }, null, 2));
ws.close(); browser.kill();
const bad = results.filter(({ p }) => p.issues.length || p.broken.length || p.overflow > 1 || !p.h1);
console.log(`\n${results.length} page/width checks; ${bad.length} with problems. External requests: ${[...new Set(external)].length}`);
for (const b of bad) console.log(b.w, b.out, JSON.stringify({ issues: b.p.issues, broken: b.p.broken, overflow: b.p.overflow, h1: b.p.h1 }));
process.exit(0);
