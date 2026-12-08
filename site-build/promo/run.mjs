// Opens a studio page in Chrome and waits until it reports done (window.__done), printing its log.
// Usage: node promo/run.mjs <page?query> [width] [height] [timeoutSeconds]
import { chromium } from 'playwright-core';
const [, , page, w = '1080', h = '1920', t = '900'] = process.argv;
const b = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', (m) => console.log('[page]', m.text()));
p.on('pageerror', (e) => console.log('[error]', e.message));
await p.goto(`http://localhost:8097/${page}`);
const r = await p.waitForFunction(() => window.__done, null, { timeout: +t * 1000, polling: 1000 }).then((h) => h.jsonValue());
console.log('result', JSON.stringify(r));
await b.close();
