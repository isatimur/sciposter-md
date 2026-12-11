// What `npm run print-check` prints. The kit (skill-kit) does the rest:
// it opens each case in Chromium, prints it to PDF, and checks the page count.
// Every poster must print on one page at its own size, with every column inside
// the page and body text of at least 24 pt at A0 (scaled with the paper).
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPoster } from '../skills/sciposter-md/scripts/sciposter-md.mjs';
import { renderPoster, renderHandout } from '../skills/sciposter-md/scripts/lib/render.mjs';
import { validate } from '../skills/sciposter-md/scripts/lib/validate.mjs';
import { SIZES, SIZE_IDS, COLUMNS, HANDOUT, BODY_PT, HANDOUT_PT, scaleOf } from '../skills/sciposter-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/sciposter-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MM_PER_PT = 25.4 / 72;

export function* cases() {
  const files = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.md')).sort();
  const docs = files.map((file) => {
    const doc = loadPoster(path.join(root, 'examples', file));
    const { errors } = validate(doc);
    if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
    return { name: path.basename(file, '.md'), doc };
  });
  // Every example in every theme, at its own size and column count.
  for (const { name, doc } of docs) {
    const paper = SIZES[doc.meta.size || 'a0'];
    for (const theme of THEME_IDS) {
      yield { name: `${name}-${theme}`, html: renderPoster(doc, { theme }), pages: 1, paper, minPt: BODY_PT.min * scaleOf(paper) };
    }
  }
  // The first example at every size with 2, 3 and 4 columns.
  for (const size of SIZE_IDS) {
    for (const columns of COLUMNS) {
      const paper = SIZES[size];
      yield { name: `${docs[0].name}-${size}-${columns}col`, html: renderPoster(docs[0].doc, { size, columns }), pages: 1, paper, minPt: BODY_PT.min * scaleOf(paper) };
    }
  }
  // The A4 handout of every example, in two themes.
  for (const { name, doc } of docs) {
    for (const theme of [doc.meta.theme, THEME_IDS.find((t) => t !== doc.meta.theme)]) {
      yield { name: `${name}-handout-${theme}`, html: renderHandout(doc, { theme }), pages: 1, paper: HANDOUT, minPt: HANDOUT_PT.min };
    }
  }
}

/** The page has the paper's size, nothing leaves a column, and the body text is large enough. */
export async function measure(page, c) {
  const m = await page.evaluate(() => {
    const poster = document.querySelector('.poster');
    const box = poster.getBoundingClientRect();
    const cols = [...poster.querySelectorAll('.p-col')];
    const spill = cols.filter((col) => {
      const edge = col.getBoundingClientRect();
      return [...col.children].some((el) => {
        const r = el.getBoundingClientRect();
        return r.bottom > edge.bottom + 1.5 || r.right > edge.right + 1.5 || r.left < edge.left - 1.5;
      });
    }).length;
    const wide = [...poster.querySelectorAll('.sec-body > *, .p-link')].filter((el) => el.scrollWidth > el.clientWidth + 2).length;
    const body = poster.querySelector('.sec-body p, .sec-body li');
    return {
      w: (box.width * 25.4) / 96,
      h: (box.height * 25.4) / 96,
      spill,
      wide,
      empty: cols.filter((col) => !col.children.length).length,
      pt: body ? (parseFloat(getComputedStyle(body).fontSize) * 72) / 96 : 0,
    };
  });
  const problems = [];
  if (Math.abs(m.w - c.paper.w) > 0.6 || Math.abs(m.h - c.paper.h) > 0.6) problems.push(`page is ${m.w.toFixed(1)} x ${m.h.toFixed(1)} mm, expected ${c.paper.w} x ${c.paper.h}`);
  if (m.spill) problems.push(`${m.spill} column(s) spill`);
  if (m.wide) problems.push(`${m.wide} block(s) wider than the column`);
  if (m.empty) problems.push(`${m.empty} empty column(s)`);
  // The handout sets a few themes' text a little off the base size; allow 5%.
  if (m.pt < c.minPt * 0.95) problems.push(`body text ${m.pt.toFixed(1)} pt is below ${c.minPt.toFixed(1)} pt`);
  return { ok: !problems.length, note: problems.length ? problems.join('; ') : `body ${m.pt.toFixed(1)} pt (${(m.pt * MM_PER_PT).toFixed(1)} mm)` };
}

// data-scale is the body size over the smallest allowed size: below 1 means too small to read.
export const minScale = 1;
