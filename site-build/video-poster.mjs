// Captures the first frame of the hero video as its poster image, shown instantly while the
// video loads. Uses headless Edge; needs the prototype preview server on port 8080.
// Usage: node tools/video-poster.mjs   -> tools/assets/video/hero-poster.jpg (960 x 540)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = 9335;
const tmp = path.join(ROOT, 'prototype', 'dist', 'poster-card.html');
fs.writeFileSync(tmp, '<!DOCTYPE html><html><body style="margin:0;background:#000"><video id="v" src="/dist/video/hero-produce.mp4" muted playsinline preload="auto" style="width:1920px;height:1080px;display:block"></video></body></html>');

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pef-poster-'));
const browser = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl;
for (let i = 0; i < 50 && !wsUrl; i++) {
  try { wsUrl = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((x) => x.type === 'page')?.webSocketDebuggerUrl; } catch {}
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r));
let seq = 0; const pending = new Map();
ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });

await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'http://localhost:8080/dist/poster-card.html' });
await sleep(1500);
await send('Runtime.evaluate', { expression: "new Promise((r) => { const v = document.getElementById('v'); const go = () => { v.onseeked = () => r(true); v.currentTime = 0.05; }; if (v.readyState >= 2) go(); else v.onloadeddata = go; })", awaitPromise: true });
await sleep(400);
const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 72, clip: { x: 0, y: 0, width: 1920, height: 1080, scale: 0.5 } });
fs.writeFileSync(path.join(ROOT, 'tools', 'assets', 'video', 'hero-poster.jpg'), Buffer.from(shot.result.data, 'base64'));
ws.close(); browser.kill(); fs.rmSync(tmp, { force: true });
console.log('tools/assets/video/hero-poster.jpg written');
