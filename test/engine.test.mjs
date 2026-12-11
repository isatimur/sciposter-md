// Engine tests: the parser, the validator, the column layout, the charts and the renderer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePoster, parseAuthor, META_KEYS } from '../skills/sciposter-md/scripts/lib/parse.mjs';
import { validate, LIMITS, MAX_AUTHORS, MAX_LINK_BYTES } from '../skills/sciposter-md/scripts/lib/validate.mjs';
import { partition, assignColumns, estimateFill } from '../skills/sciposter-md/scripts/lib/layout.mjs';
import { renderPoster, renderHandout, renderPreview } from '../skills/sciposter-md/scripts/lib/render.mjs';
import { chartSvg, chartProblems, niceTicks, num } from '../skills/sciposter-md/scripts/lib/chart.mjs';
import { loadImage, imageSize } from '../skills/sciposter-md/scripts/lib/assets.mjs';
import { inline, textDir } from '../skills/sciposter-md/scripts/lib/text.mjs';
import { SIZES, SIZE_IDS, BODY_PT, HANDOUT_PT } from '../skills/sciposter-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../skills/sciposter-md/scripts/themes/index.mjs';
import { loadPoster } from '../skills/sciposter-md/scripts/sciposter-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exDir = path.join(root, 'examples');
const exampleFiles = fs.readdirSync(exDir).filter((f) => f.endsWith('.md')).sort();
const examples = exampleFiles.map((f) => ({ name: f, doc: loadPoster(path.join(exDir, f)) }));

const SMALL = `---
authors:
  - Ada Example [1]
  - Bo Sample [1, 2]
affiliations:
  - First Invented Lab
  - Second Invented Lab
link: https://example.com/p
---
# A small poster

## Abstract
Some text with **bold**, *italic* and \`code\`.

## Method
1. **First** do this.
2. Then that.

## Results
| Group | Score |
|---|---|
| A | 1.5 |
| B | 2.5 |

> The key finding.

\`\`\`chart bar
y: Score
| Group | Score |
| A | 1.5 |
| B | 2.5 |
\`\`\`

## References
1. Example A. *An invented reference.*
`;

test('there are at least five examples, and each says it is fictional', () => {
  assert.ok(examples.length >= 5);
  for (const { name, doc } of examples) assert.match(`${doc.meta.note}`, /fictional|invented|خيالي/i, name);
});

test('parser: front matter, authors, sections and block types', () => {
  const doc = parsePoster(SMALL);
  assert.deepEqual(doc.problems, []);
  assert.equal(doc.meta.title, 'A small poster');
  assert.deepEqual(doc.meta.authors, [{ name: 'Ada Example', affs: [1] }, { name: 'Bo Sample', affs: [1, 2] }]);
  assert.equal(doc.meta.affiliations.length, 2);
  assert.deepEqual(doc.sections.map((s) => s.title), ['Abstract', 'Method', 'Results', 'References']);
  assert.deepEqual(doc.sections[2].blocks.map((b) => b.type), ['table', 'callout', 'chart']);
  assert.equal(doc.sections[2].blocks[2].kind, 'bar');
  assert.deepEqual(parseAuthor('Solo Writer'), { name: 'Solo Writer', affs: [] });
});

test('parser: a heading inside a fenced block is not a section', () => {
  const doc = parsePoster('# T\n\n## One\n```\n## not a heading\n```\n');
  assert.equal(doc.sections.length, 1);
  assert.equal(doc.sections[0].blocks[0].type, 'code');
});

test('every example is valid and has no warnings', () => {
  for (const { name, doc } of examples) {
    const { errors, warnings } = validate(doc, { handout: true });
    assert.deepEqual(errors, [], name);
    assert.deepEqual(warnings, [], name);
  }
});

test('validate lists every problem and says how to fix it', () => {
  const doc = parsePoster(`---
theme: neon
size: a9
columns: 5
lang: english language
colour: red
authors:
  - Ada Example [3]
link: ftp://example.com
---
## Results
\`\`\`chart pie
| A | B |
| x | y |
\`\`\`
`);
  const { errors } = validate(doc);
  const all = errors.join('\n');
  for (const re of [/no title/, /"theme" is "neon"/, /"size" is "a9"/, /"columns" is "5"/, /"lang"/, /unknown key "colour"/, /affiliation 3/, /"link"/, /type is "pie"/, /is not a number/]) {
    assert.match(all, re);
  }
});

test('validate: limits, missing content and a table with a short row', () => {
  const long = parsePoster(`---\nsubtitle: ${'x'.repeat(LIMITS.subtitle + 1)}\nlink: https://example.com/${'a'.repeat(MAX_LINK_BYTES)}\nauthors:\n${Array.from({ length: MAX_AUTHORS + 1 }, (_, i) => `  - Author ${i}`).join('\n')}\n---\n# T\n`);
  const all = validate(long).errors.join('\n');
  assert.match(all, /"subtitle" has 201 characters/);
  assert.match(all, /too long for the QR code/);
  assert.match(all, /25 authors/);
  assert.match(all, /no content/);
  const table = parsePoster('# T\n\n## R\n| a | b |\n|---|---|\n| 1 |\n');
  assert.match(validate(table).errors.join('\n'), /row 1 has 1 cells/);
});

test('validate warns when the content is too long, and names the size', () => {
  const body = Array.from({ length: 14 }, (_, i) => `## Section ${i}\n${'Many words fill this poster to the brim. '.repeat(40)}\n`).join('\n');
  const doc = parsePoster(`---\nauthors:\n  - Ada Example\nlink: https://example.com\n---\n# Too long\n\n${body}`);
  const a0 = validate(doc);
  assert.deepEqual(a0.errors, []);
  assert.match(a0.warnings.join('\n'), /too long for A0 portrait.*24 pt at A0.*Cut about \d+ words/);
  assert.match(validate(doc, { handout: true }).warnings.join('\n'), /too long for the A4 handout/);
  assert.ok(estimateFill(doc, SIZES.a0, 3) > 1);
  assert.ok(estimateFill(examples[0].doc, SIZES.a0, 3) < 1);
});

test('validate warns about a missing link and missing authors', () => {
  const { warnings } = validate(parsePoster('# T\n\n## A\ntext\n'));
  assert.match(warnings.join('\n'), /no authors/);
  assert.match(warnings.join('\n'), /QR code/);
});

test('images: a missing file, a web address and a wrong type are errors', () => {
  assert.match(loadImage('nope.png', exDir).error, /not found/);
  assert.match(loadImage('https://example.com/a.png', exDir).error, /download the image/);
  assert.match(loadImage('notes.txt', exDir).error, /not an image file/);
  const ok = loadImage('figures/courtyard.svg', exDir);
  assert.match(ok.data, /^data:image\/svg\+xml;base64,/);
  assert.deepEqual([ok.w, ok.h], [640, 380]);
  const png = Buffer.alloc(30);
  png.writeUInt32BE(300, 16);
  png.writeUInt32BE(200, 20);
  assert.deepEqual(imageSize(png, '.png'), { w: 300, h: 200 });
});

test('partition keeps the order and balances the columns', () => {
  assert.deepEqual(partition([10, 10, 10, 10, 10, 10], 3, 0, 0), [0, 2, 4, 6]);
  assert.deepEqual(partition([30, 10, 10, 10], 2, 0, 0), [0, 1, 4]);
  // A block fixed to the foot of the last column takes room there.
  assert.deepEqual(partition([10, 10, 10, 10], 2, 0, 20), [0, 3, 4]);
  assert.deepEqual(partition([5], 3, 0, 0).at(-1), 1);
});

test('columns: balanced by default, by hand with a column mark', () => {
  const doc = parsePoster(SMALL);
  const auto = assignColumns(doc, SIZES.a0, 3, 30);
  assert.equal(auto.manual, false);
  assert.equal(auto.columns.flat().length, 4);
  assert.ok(auto.columns.every((c) => c.length >= 1));
  const byHand = parsePoster('# T\n\n## A\none\n<!-- column -->\n\n## B\ntwo\n\n## C\nthree\n');
  const r = assignColumns(byHand, SIZES.a0, 3, 30);
  assert.equal(r.manual, true);
  assert.deepEqual(r.columns.map((c) => c.map((s) => s.title)), [['A'], ['B', 'C'], []]);
  assert.match(renderPoster(byHand), /data-manual/);
});

test('every theme renders every example', () => {
  for (const { name, doc } of examples) {
    for (const theme of THEME_IDS) {
      const html = renderPoster(doc, { theme });
      assert.match(html, new RegExp(`class="poster theme-${theme} `), `${name}/${theme}`);
      assert.match(html, /data-fit="pending"/);
      assert.ok(html.includes(THEMES[theme].css));
      assert.match(html, /class="qr-svg"/);
    }
  }
  assert.equal(THEME_IDS.length, 5);
  assert.ok(THEME_IDS.includes(DEFAULT_THEME));
});

test('each theme has its own type and palette', () => {
  const fonts = THEME_IDS.map((id) => THEMES[id].fonts.join('|'));
  assert.equal(new Set(fonts).size, THEME_IDS.length);
  const accents = THEME_IDS.map((id) => /--accent:(#[0-9a-f]+)/.exec(THEMES[id].css)[1]);
  assert.equal(new Set(accents).size, THEME_IDS.length);
  for (const id of THEME_IDS) assert.ok(THEMES[id].label && THEMES[id].mood, id);
});

test('sizes: the page rule, the column count and the body text limits', () => {
  const doc = parsePoster(SMALL);
  const expected = { a0: '841mm 1189mm', 'a0-landscape': '1189mm 841mm', a1: '594mm 841mm', 'a1-landscape': '841mm 594mm', '36x48': '914.4mm 1219.2mm', '48x36': '1219.2mm 914.4mm' };
  assert.deepEqual(Object.keys(expected), SIZE_IDS);
  for (const size of SIZE_IDS) {
    const html = renderPoster(doc, { size });
    assert.ok(html.includes(`@page{size:${expected[size]};margin:0}`), size);
    const landscape = SIZES[size].w > SIZES[size].h;
    assert.equal((html.match(/class="p-col"/g) || []).length, landscape ? 4 : 3, size);
  }
  for (const columns of [2, 3, 4]) assert.equal((renderPoster(doc, { columns }).match(/class="p-col"/g) || []).length, columns);
  // Body text is at least 24 pt at A0, and scales with the short side of the paper.
  assert.match(renderPoster(doc, { size: 'a0' }), new RegExp(`data-min="${BODY_PT.min}" data-max="${BODY_PT.max}"`));
  assert.match(renderPoster(doc, { size: 'a1' }), /data-min="16.95"/);
  assert.throws(() => renderPoster(doc, { size: 'a9' }), /unknown size/);
  assert.throws(() => renderPoster(doc, { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderPoster(doc, { columns: 7 }), /columns/);
});

test('handout: one A4 page in two columns at reading size', () => {
  const html = renderHandout(parsePoster(SMALL), { theme: 'journal' });
  assert.ok(html.includes('@page{size:210mm 297mm;margin:0}'));
  assert.match(html, /class="poster theme-journal cols-2 handout"/);
  assert.equal((html.match(/class="p-col"/g) || []).length, 2);
  assert.match(html, new RegExp(`data-min="${HANDOUT_PT.min}" data-max="${HANDOUT_PT.max}"`));
});

test('preview shows three themes by default and any list on request', () => {
  const doc = parsePoster(SMALL);
  assert.equal((renderPreview(doc).match(/<figure class="pv"/g) || []).length, 3);
  const two = renderPreview(doc, { themes: ['press', 'field'] });
  assert.equal((two.match(/<figure class="pv"/g) || []).length, 2);
  assert.match(two, /theme-press/);
  assert.match(two, /theme-field/);
});

test('blocks: steps, references, callout, table numbers, chart and QR code', () => {
  const html = renderPoster(parsePoster(SMALL));
  assert.match(html, /<ol class="steps"><li dir="auto"><strong class="step-name">First<\/strong><span class="step-text">do this\.<\/span><\/li>/);
  assert.match(html, /<ol class="refs">/);
  assert.match(html, /<aside class="callout">/);
  assert.match(html, /<td class="num" dir="auto">1\.5<\/td>/);
  assert.match(html, /<svg[^>]*class="chart-svg"/);
  assert.match(html, /<sup>1,2<\/sup>/);
  assert.match(html, /class="p-link-url" dir="ltr">example\.com\/p</);
  assert.doesNotMatch(renderPoster(parsePoster('# T\n\n## A\ntext\n')), /class="qr-svg"|class="p-link"/);
});

test('webfonts can be switched off', () => {
  const doc = parsePoster(SMALL);
  assert.match(renderPoster(doc), /fonts\.googleapis\.com/);
  assert.doesNotMatch(renderPoster(doc, { webfonts: false }), /fonts\.googleapis\.com/);
});

test('right-to-left and non-Latin text', () => {
  const ar = examples.find((e) => e.name.endsWith('-ar.md')).doc;
  const html = renderPoster(ar);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /Noto\+Sans\+Arabic/);
  assert.match(html, /هل تبرّد حديقة السطح/);
  // Charts keep left-to-right axes inside a right-to-left page.
  assert.match(html, /class="chart-svg"[^>]*direction="ltr"/);
  // Without a lang, a Hebrew title still sets the page right to left.
  assert.match(renderPoster(parsePoster('# שלום עולם\n\n## תקציר\nטקסט\n')), /<html lang="en" dir="rtl"/);
  const mixed = renderPoster(parsePoster('---\nauthors:\n  - 山田 花子 [1]\n  - Зоя Кузнецова [1]\n  - Željko Ćosić [1]\naffiliations:\n  - 架空の研究所\n---\n# 苔の壁と中庭\n\n## 要旨\n本文です。\n'));
  for (const s of ['山田 花子', 'Зоя Кузнецова', 'Željko Ćosić', '架空の研究所', '苔の壁と中庭', '本文です。']) assert.ok(mixed.includes(s), s);
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('123 abc'), 'ltr');
});

test('inline Markdown: emphasis, code, safe links only', () => {
  assert.equal(inline('**b** *i* `c<d>`'), '<strong>b</strong> <em>i</em> <code>c&lt;d&gt;</code>');
  assert.equal(inline('[x](https://example.com/a)'), '<a href="https://example.com/a">x</a>');
  assert.equal(inline('[x](javascript:alert(1))'), '[x](javascript:alert(1))');
  assert.equal(inline('CO~2~ and m^2^'), 'CO<sub>2</sub> and m<sup>2</sup>');
});

test('charts: bar, line and scatter draw their marks', () => {
  const table = { title: '', x: '', y: 'Y', caption: '', header: ['L', 'A', 'B'], rows: [['1', '2', '3'], ['2', '4', '5'], ['3', '6', '8']] };
  const bar = chartSvg({ ...table, kind: 'bar' });
  assert.equal((bar.match(/<rect [^>]*class="bar s[12]"/g) || []).length, 6 + 2); // six bars and two legend keys
  const line = chartSvg({ ...table, kind: 'line' });
  assert.equal((line.match(/<polyline/g) || []).length, 2);
  const scatter = chartSvg({ ...table, kind: 'scatter', header: ['X', 'Y'], rows: [['1', '2'], ['2', '4']] });
  assert.equal((scatter.match(/<circle/g) || []).length, 2);
  assert.doesNotMatch(scatter, /<polyline/);
  assert.match(chartSvg({ ...table, kind: 'bar' }, { width: 400 }), /viewBox="0 0 400 340"/);
  assert.deepEqual(niceTicks(0, 14), [0, 5, 10, 15]);
  assert.equal(num('1e3'), 1000);
  assert.equal(num('12 kg'), null);
  assert.deepEqual(chartProblems({ ...table, kind: 'bar' }), []);
  assert.match(chartProblems({ ...table, kind: 'bar', header: ['L', 'A', 'B', 'C', 'D', 'E'] }).join('\n'), /limit is 4/);
});

test('the schema and the validator agree', () => {
  const a = fs.readFileSync(path.join(root, 'schema', 'sciposter-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills', 'sciposter-md', 'schema.json'), 'utf8');
  assert.equal(a, b, 'skills/sciposter-md/schema.json is a copy of schema/sciposter-md.schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(Object.keys(schema.properties).sort(), [...META_KEYS].sort());
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.equal(schema.properties.theme.default, DEFAULT_THEME);
  assert.deepEqual(schema.properties.size.enum, SIZE_IDS);
  for (const [key, max] of Object.entries(LIMITS)) assert.equal(schema.properties[key].maxLength, max, key);
  assert.equal(schema.properties.authors.maxItems, MAX_AUTHORS);
  assert.equal(schema.properties.link.maxLength, MAX_LINK_BYTES);
});
