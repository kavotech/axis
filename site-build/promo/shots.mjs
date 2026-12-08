// Website screenshots for the promo video, taken from the local preview (port 8095).
// Phone: 390px wide at 2x, full page. Desktop: 1440 x 900 at 1x, first screen. Writes promo/shots/*.png
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'shots');
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:8095';
const CALM = '[data-aos]{opacity:1!important;transform:none!important;transition:none!important}.pef-cookies,.grecaptcha-badge,.axis-top,.axis-progress{display:none!important}*,*::before,*::after{animation:none!important}img.axis-fade{opacity:1!important}';
const PHONE = [['home', '/en.html'], ['range', '/en/range.html'], ['fruits', '/en/range/fresh-fruits.html'], ['product', '/en/range/fresh-fruits/avocados.html'], ['coffee', '/en/range/coffee.html'], ['contact', '/en/contact.html']];
const DESK = [['home', '/en.html'], ['range', '/en/range.html'], ['fruits', '/en/range/fresh-fruits.html']];
const b = await chromium.launch({ channel: 'chrome' });

async function shoot(ctx, name, url, full) {
  const p = await ctx.newPage();
  await p.goto(BASE + url, { waitUntil: 'networkidle' }).catch(() => {});
  await p.addStyleTag({ content: CALM });
  const h = await p.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < h; y += 600) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(80); }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelectorAll('video').forEach((v) => { v.pause(); v.currentTime = 1.5; }));
  await p.waitForTimeout(500);
  const file = path.join(OUT, name + '.png');
  await p.screenshot({ path: file, fullPage: full });
  console.log(name, await p.evaluate(() => document.title));
  await p.close();
}
const phone = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
for (const [n, u] of PHONE) await shoot(phone, 'phone-' + n, u, true);
const desk = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
for (const [n, u] of DESK) await shoot(desk, 'desk-' + n, u, false);
await b.close();
