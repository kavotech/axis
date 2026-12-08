// Replaces the reference site's licensed fonts with free (SIL Open Font Licence) lookalikes.
// The CSS family names stay the same, so every rule that uses them keeps working:
//   Museo Sans  -> Nunito Sans 400/500/700   (body text)
//   Veneer      -> Anton                     (headings)
//   TurbinadoPro-> Kaushan Script            (script headlines)
// To use the original fonts later (with web licences for axisagro.co.uk), drop the files in and remove this step.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const NM = path.join(path.dirname(fileURLToPath(import.meta.url)), 'node_modules', '@fontsource');
const FILES = {
  'axis-sans-400.woff2': 'nunito-sans/files/nunito-sans-latin-400-normal.woff2',
  'axis-sans-500.woff2': 'nunito-sans/files/nunito-sans-latin-500-normal.woff2',
  'axis-sans-700.woff2': 'nunito-sans/files/nunito-sans-latin-700-normal.woff2',
  'axis-heading.woff2': 'anton/files/anton-latin-400-normal.woff2',
  'axis-script.woff2': 'kaushan-script/files/kaushan-script-latin-400-normal.woff2',
};
const FACE = (family, weight, file) => `@font-face{font-display:swap;font-family:${family};font-style:normal;font-weight:${weight};src:url(/dist/fonts/${file}) format("woff2")}`;

export function swapFonts(DST) {
  const fonts = path.join(DST, 'dist', 'fonts');
  for (const [out, src] of Object.entries(FILES)) fs.copyFileSync(path.join(NM, src), path.join(fonts, out));
  const removed = new Set();
  for (const f of fs.readdirSync(path.join(DST, 'dist'))) {
    if (!f.endsWith('.css')) continue;
    const p = path.join(DST, 'dist', f);
    let css = fs.readFileSync(p, 'utf8');
    css = css.replace(/@font-face\{[^}]*font-family:(Museo Sans|Veneer|TurbinadoPro);[^}]*\}/g, (m, fam) => {
      for (const u of m.matchAll(/\/dist\/fonts\/([a-z0-9]+\.woff2?)/g)) removed.add(u[1]);
      const w = +(m.match(/font-weight:(\d+)/) || [0, 400])[1];
      if (fam === 'Museo Sans') return FACE(fam, w, `axis-sans-${w}.woff2`);
      return FACE(fam, 400, fam === 'Veneer' ? 'axis-heading.woff2' : 'axis-script.woff2');
    });
    fs.writeFileSync(p, css);
  }
  for (const f of removed) fs.rmSync(path.join(fonts, f), { force: true });
  return removed.size;
}
