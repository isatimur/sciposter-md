// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<theme>.html   every example in every theme
//   site/examples/<example>-handout.html   the A4 handout of every example
//   site/shots/hero.jpg                    the default theme's poster, for the hero
//   site/shots/theme-<theme>.jpg           the first example in each theme
//   site/shots/example-<example>.jpg       every example in its own theme
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright and skill-kit; skip them with --no-shots)
import { readdirSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPoster } from '../skills/sciposter-md/scripts/sciposter-md.mjs';
import { renderPoster, renderHandout } from '../skills/sciposter-md/scripts/lib/render.mjs';
import { validate } from '../skills/sciposter-md/scripts/lib/validate.mjs';
import { THEME_IDS } from '../skills/sciposter-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/sciposter-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
rmSync(exDir, { recursive: true, force: true });
rmSync(shotDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const files = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.md')).sort();
const HERO = 'paper-gliders';
const pages = [];
const docs = {};
for (const file of files) {
  const name = path.basename(file, '.md');
  const doc = loadPoster(path.join(root, 'examples', file));
  const { errors } = validate(doc);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  docs[name] = doc;
  for (const theme of THEME_IDS) {
    const out = path.join(exDir, `${name}-${theme}.html`);
    writeFileSync(out, renderPoster(doc, { theme }));
    pages.push({ out, name, theme });
  }
  const out = path.join(exDir, `${name}-handout.html`);
  writeFileSync(out, renderHandout(doc));
  pages.push({ out, name, theme: 'handout' });
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`]
  .concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(
  path.join(site, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { withBrowser } = await import('skill-kit');
  const jobs = [
    { page: pages.find((p) => p.name === HERO && p.theme === 'cobalt'), to: 'hero.jpg' },
    ...THEME_IDS.map((t) => ({ page: pages.find((p) => p.name === HERO && p.theme === t), to: `theme-${t}.jpg` })),
    ...files.map((f) => {
      const name = path.basename(f, '.md');
      return { page: pages.find((p) => p.name === name && p.theme === docs[name].meta.theme), to: `example-${name}.jpg` };
    }),
  ];
  await withBrowser(async ({ page, open }) => {
    for (const j of jobs) {
      await open(j.page.out);
      const fit = await page.evaluate(() => document.documentElement.dataset.fit);
      if (fit !== 'ok') throw new Error(`${j.page.out}: the text does not fit the page`);
      await (await page.$('.poster')).screenshot({ path: path.join(shotDir, j.to), type: 'jpeg', quality: 88 });
      console.log(`shot site/shots/${j.to}`);
    }
  }, { viewport: { width: 1500, height: 1500 }, deviceScaleFactor: 1.5 });
}
