// Dev tool: capture any view of the page. Usage: node shot.mjs <index.html> <out dir> name:width:height:hash[:scale] ...
// Prints page errors, sideways overflow and the page's load time for each.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const [index, outDir, ...shots] = process.argv.slice(2);
const browser = await chromium.launch();
for (const spec of shots) {
  const [name, w, h, hash = '', scale = '1'] = spec.split(':');
  const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: Number(scale) });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const t0 = Date.now();
  await page.goto(`${pathToFileURL(index)}#${hash.replaceAll('+', '&')}`); await page.evaluate(() => document.fonts.ready);
  const ms = Date.now() - t0;
  await page.screenshot({ path: `${outDir}/${name}.png` });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const rows = await page.evaluate(() => [...document.querySelectorAll('#rows tbody tr')].filter((tr) => tr.getBoundingClientRect().bottom <= innerHeight).length);
  console.log(name, `${w}x${h}`, 'errors:', errors.length ? errors.join(' | ') : 'none', '| x-overflow:', overflow, '| rows in view:', rows, '| load', ms, 'ms');
  await page.close();
}
await browser.close();
