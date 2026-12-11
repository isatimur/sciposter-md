// Every piece of user text must reach the page escaped. Three layers:
//   1. known attack strings in every field of the document, in every theme;
//   2. the same strings written into real Markdown and parsed;
//   3. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePoster } from '../skills/sciposter-md/scripts/lib/parse.mjs';
import { renderPoster, renderHandout, renderPreview } from '../skills/sciposter-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/sciposter-md/scripts/themes/index.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '</svg><script>alert(1)</script>',
  '[click](javascript:alert(1))',
  '**<b onmouseover=alert(1)>bold</b>**',
  '`</code><script>alert(1)</script>`',
  '&lt;script&gt; already escaped &amp; stays text',
];

const META_TEXT = ['title', 'subtitle', 'link_label', 'contact', 'venue', 'note', 'summary', 'lang'];

/** A document with the attack in one place. `where` names the place. */
function docWith(where, attack) {
  const meta = { title: 'T', authors: [{ name: 'A', affs: [1] }], affiliations: ['Lab'], link: 'https://example.com/x' };
  const chart = { type: 'chart', kind: 'bar', title: 'C', x: 'X', y: 'Y', caption: 'Cap', header: ['L', 'S1', 'S2'], rows: [['a', '1', '2'], ['b', '3', '4']] };
  const blocks = [
    { type: 'p', text: 'text' }, { type: 'h3', text: 'sub' }, { type: 'ul', items: ['one'] }, { type: 'ol', items: ['**Step** text', 'plain'] },
    { type: 'callout', text: 'finding' }, { type: 'code', text: 'code' },
    { type: 'table', header: ['H1', 'H2'], align: ['', ''], rows: [['c1', 'c2']] },
    { type: 'figure', caption: 'cap', src: 'x.png', data: 'data:image/png;base64,AAAA', w: 10, h: 10 }, chart,
  ];
  const doc = { meta, sections: [{ title: 'S', blocks }, { title: 'References', blocks: [{ type: 'ol', items: ['ref'] }] }], problems: [] };
  if (META_TEXT.includes(where)) meta[where] = attack;
  else if (where === 'author') meta.authors[0].name = attack;
  else if (where === 'affiliation') meta.affiliations[0] = attack;
  else if (where === 'section title') doc.sections[0].title = attack;
  else if (where === 'p' || where === 'h3' || where === 'callout' || where === 'code') blocks.find((b) => b.type === where).text = attack;
  else if (where === 'ul') blocks[2].items[0] = attack;
  else if (where === 'ol') blocks[3].items[1] = attack;
  else if (where === 'step name') blocks[3].items[0] = `**${attack}** ${attack}`;
  else if (where === 'table head') blocks[6].header[0] = attack;
  else if (where === 'table cell') blocks[6].rows[0][1] = attack;
  else if (where === 'figure caption') blocks[7].caption = attack;
  else if (where.startsWith('chart ')) {
    const key = where.slice(6);
    if (key === 'series') chart.header[1] = attack;
    else if (key === 'label') chart.rows[0][0] = attack;
    else chart[key] = attack;
  } else if (where === 'reference') doc.sections[1].blocks[0].items[0] = attack;
  else throw new Error(`unknown place ${where}`);
  return doc;
}

const PLACES = [
  ...META_TEXT, 'author', 'affiliation', 'section title', 'p', 'h3', 'callout', 'code', 'ul', 'ol', 'step name',
  'table head', 'table cell', 'figure caption', 'chart title', 'chart x', 'chart y', 'chart caption', 'chart series', 'chart label', 'reference',
];

/** The only <script> is the fit script; no tag carries a handler; no tag was injected. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    // Look at attribute names only: drop quoted values, which hold escaped text.
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(tag, /\s(href|src|action|xlink:href)="\s*(javascript|vbscript):/i, `${label}: script URL in ${tag.slice(0, 80)}`);
    for (const [, href] of tag.matchAll(/\shref="([^"]*)"/g)) assert.match(href, /^(https?:\/\/|mailto:)/i, `${label}: link target ${href.slice(0, 60)}`);
  }
  assert.doesNotMatch(html, /<(iframe|object|embed|b)\b/i, `${label}: injected tag`);
  for (const [tag] of html.matchAll(/<img\b[^>]*>/gi)) assert.match(tag, /^<img( class="p-logo")? src="data:image\//, `${label}: injected image`);
  for (const [tag] of html.matchAll(/<svg\b[^>]*>/gi)) assert.match(tag, /class="(chart-svg|qr-svg)"/, `${label}: injected svg`);
  assert.doesNotMatch(html, /alert\(1\)<\/script>/i, `${label}: script body`);
}

test('attack strings in every field and every theme are escaped', () => {
  for (const attack of ATTACKS) {
    for (const where of PLACES) {
      const doc = docWith(where, attack);
      for (const theme of THEME_IDS) assertSafe(renderPoster(doc, { theme }), `${where}/${theme}: ${attack}`);
      assertSafe(renderHandout(doc), `${where}/handout: ${attack}`);
    }
  }
});

test('attack strings written in Markdown are escaped after parsing', () => {
  for (const attack of ATTACKS) {
    const md = `---\nsubtitle: ${attack}\nauthors:\n  - ${attack} [1]\naffiliations:\n  - ${attack}\nvenue: ${attack}\n---\n# ${attack}\n\n## ${attack}\n${attack}\n\n- ${attack}\n\n1. **${attack}** ${attack}\n\n> ${attack}\n\n| ${attack} | n |\n|---|---|\n| ${attack} | 1 |\n\n\`\`\`chart bar\ntitle: ${attack}\ny: ${attack}\ncaption: ${attack}\n| ${attack} | ${attack} |\n| ${attack} | 2 |\n\`\`\`\n`;
    const doc = parsePoster(md);
    for (const theme of THEME_IDS) assertSafe(renderPoster(doc, { theme }), `markdown/${theme}: ${attack}`);
  }
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderPoster(docWith('lang', 'en" onload="alert(1)'));
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('preview escapes too', () => {
  const doc = docWith('title', ATTACKS[0]);
  doc.meta.summary = ATTACKS[1];
  doc.sections[0].title = ATTACKS[2];
  assertSafe(renderPreview(doc, { themes: THEME_IDS }), 'preview');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', '*', '`', '[', ']', '(', ')', '|', '^', '~', 'script', 'onerror', 'javascript:', 'https://', ' ', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261205;
  const CASES = 300;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const where = PLACES[Math.floor(r() * PLACES.length)];
    const doc = docWith(where, text(24));
    doc.sections[0].blocks[0].text = text(40);
    doc.meta.title = where === 'title' ? doc.meta.title : text(12);
    const theme = THEME_IDS[i % THEME_IDS.length];
    try {
      assertSafe(renderPoster(doc, { theme }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, place ${where}, title ${JSON.stringify(doc.meta.title)})`;
      throw e;
    }
  }
});
