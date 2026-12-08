// Saves a frame of the hero video as its poster (shown while the video loads). Needs the live preview on 8095.
import { chromium } from 'playwright-core';
const T = +(process.argv[2] || 2);
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 640, height: 360 } });
await p.goto('http://127.0.0.1:8095/en.html');
await p.setContent(`<style>body{margin:0;background:#000}video{width:640px;height:360px;display:block}</style><video muted playsinline src="http://127.0.0.1:8095/dist/video/axis-hero.mp4"></video>`);
await p.evaluate(async (t) => { const v = document.querySelector('video'); await new Promise((r) => { v.onloadeddata = r; if (v.readyState >= 2) r(); }); v.currentTime = t; await new Promise((r) => (v.onseeked = r)); }, T);
await p.locator('video').screenshot({ path: 'assets/video/axis-hero-poster.jpg', type: 'jpeg', quality: 82 });
await b.close();
console.log('poster saved');
