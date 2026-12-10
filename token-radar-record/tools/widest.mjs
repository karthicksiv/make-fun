// Dev tool: at a width, name the elements that stick out past the viewport. Usage: node widest.mjs <index.html> <width> [hash]
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const [index, width, hash = ''] = process.argv.slice(2);
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: Number(width), height: 800 } });
await page.goto(`${pathToFileURL(index)}#${hash}`); await page.evaluate(() => document.fonts.ready);
const out = await page.evaluate(() => {
  const vw = document.documentElement.clientWidth, seen = [];
  for (const el of document.querySelectorAll('#app *')) { const r = el.getBoundingClientRect(); if (r.right > vw + 1 && r.width > 0) seen.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ').join('.')} right=${Math.round(r.right)} w=${Math.round(r.width)} "${(el.textContent || '').trim().slice(0, 40)}"`); }
  const t = document.querySelector('#rows table');
  return { vw, doc: document.documentElement.scrollWidth, table: t ? Math.round(t.getBoundingClientRect().width) : 0, seen: seen.slice(0, 14) };
});
console.log(JSON.stringify(out, null, 1));
await browser.close();
