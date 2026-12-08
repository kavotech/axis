// Full-page screenshots: node shots.mjs <baseUrl> <outDir> <width> <page...>
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const [, , base, out, width, ...pages] = process.argv;
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: +width, height: 900 } });
for (const u of pages) {
  await p.goto(base + u, { waitUntil: 'networkidle' }).catch(() => {});
  await p.addStyleTag({ content: '[data-aos]{opacity:1!important;transform:none!important;transition:none!important}.pef-cookies{display:none!important}' });
  const h = await p.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < h; y += 700) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(60); }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
  const name = `${out}/p${width}-${u.replace(/[\/.=@]/g, '_')}`;
  await p.screenshot({ path: name + '.png', fullPage: true });
  const m = await sharp(name + '.png').metadata();
  await sharp(name + '.png').resize({ width: Math.min(+width, 700) }).jpeg({ quality: 72 }).toFile(name + '.jpg');
  console.log(u, m.height);
}
await b.close();
