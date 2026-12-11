// Validate a parsed poster. Zero dependencies: the front matter rules mirror
// schema/sciposter-md.schema.json, and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { SIZES, SIZE_IDS, DEFAULT_SIZE, COLUMNS, BODY_PT, HANDOUT, HANDOUT_PT, HANDOUT_COLUMNS } from './papers.mjs';
import { estimateFill } from './layout.mjs';
import { charCount, wordCount, safeUrl } from './text.mjs';
import { chartProblems } from './chart.mjs';

export const LIMITS = { title: 200, subtitle: 200, link_label: 60, contact: 120, venue: 160, note: 200, summary: 300 };
export const REQUIRED = ['title'];
export const MAX_AUTHORS = 24;
export const MAX_LINK_BYTES = 213;
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const LONG_WORDS = 900;

/** Columns as a number, or null for "auto" and unset. */
export function columnsOf(meta) {
  const c = meta.columns;
  if (c === undefined || c === '' || c === 'auto') return null;
  return Number(c);
}

/** All text of a block, for counting. */
function blockText(b) {
  switch (b.type) {
    case 'p': case 'h3': case 'callout': case 'code': return b.text;
    case 'ul': case 'ol': return b.items.join(' ');
    case 'table': return [b.header, ...b.rows].flat().join(' ');
    case 'figure': case 'chart': return b.caption || '';
    default: return '';
  }
}

export function posterWords(doc) {
  return doc.sections.reduce((n, s) => n + wordCount(s.title) + s.blocks.reduce((k, b) => k + wordCount(blockText(b)), 0), 0);
}

/** Check a parsed document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc, { size, columns, handout = false } = {}) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || !doc.meta || !Array.isArray(doc.sections)) {
    return { errors: ['the poster must be a Markdown file with a "# Title" and "## Section" headings'], warnings };
  }
  errors.push(...(doc.problems || []));
  const m = doc.meta;
  if (typeof m.title !== 'string' || !m.title.trim()) errors.push('no title: start the poster with a "# Title" line');
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof m[key] === 'string' && charCount(m[key]) > max) errors.push(`"${key}" has ${charCount(m[key])} characters; the limit is ${max}`);
  }
  if (m.theme !== undefined && !THEME_IDS.includes(m.theme)) errors.push(`"theme" is "${m.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (m.size !== undefined && !SIZE_IDS.includes(m.size)) errors.push(`"size" is "${m.size}"; use one of: ${SIZE_IDS.join(', ')}`);
  const cols = columnsOf(m);
  if (cols !== null && !COLUMNS.includes(cols)) errors.push(`"columns" is "${m.columns}"; use 2, 3, 4 or auto`);
  if (m.lang !== undefined && !LANG.test(m.lang)) errors.push(`"lang" is "${m.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  if (m.authors.length > MAX_AUTHORS) errors.push(`${m.authors.length} authors; the limit is ${MAX_AUTHORS}. List the main authors and a group name`);
  for (const a of m.authors) {
    if (!a.name) errors.push('an author has no name');
    for (const n of a.affs) {
      if (n < 1 || n > m.affiliations.length) errors.push(`author "${a.name}" points to affiliation ${n}; there ${m.affiliations.length === 1 ? 'is 1 affiliation' : `are ${m.affiliations.length} affiliations`}`);
    }
  }
  if (m.link !== undefined && m.link !== '') {
    if (!/^https?:\/\//i.test(m.link) || !safeUrl(m.link)) errors.push(`"link" is "${String(m.link).slice(0, 60)}"; use a full web address that starts with https://`);
    else if (new TextEncoder().encode(m.link).length > MAX_LINK_BYTES) errors.push(`"link" is too long for the QR code (limit ${MAX_LINK_BYTES} bytes); use a shorter address`);
  }
  if (!doc.sections.some((s) => s.blocks.length)) errors.push('no content: add sections with "## Abstract", "## Methods", "## Results" and text under each');
  for (const s of doc.sections) {
    for (const b of s.blocks) {
      if (b.type === 'chart') errors.push(...chartProblems(b));
      if (b.type === 'figure' && !b.caption) warnings.push(`figure "${b.src}" has no caption; write ![Fig. 1. What it shows](${b.src})`);
      if (b.type === 'table') {
        b.rows.forEach((r, i) => {
          if (r.length !== b.header.length) errors.push(`table in "${s.title || 'the opening'}": row ${i + 1} has ${r.length} cells; the header has ${b.header.length}`);
        });
      }
    }
  }
  if (!errors.length) {
    const sizeId = size || m.size || DEFAULT_SIZE;
    const words = posterWords(doc);
    const cut = (fill) => Math.ceil((words * (1 - 1 / fill)) / 10) * 10;
    const fill = estimateFill(doc, SIZES[sizeId], columns || cols);
    if (fill > 1) {
      warnings.push(`too long for ${SIZES[sizeId].label}: the content needs about ${Math.round(fill * 100)}% of the space at the smallest body text (${BODY_PT.min} pt at A0). Cut about ${cut(fill)} words, drop a figure, or pick a larger size`);
    } else if (words > LONG_WORDS) {
      warnings.push(`${words} words; a poster reads best under ${LONG_WORDS}. Readers stand a metre away`);
    }
    if (handout) {
      const hf = estimateFill(doc, HANDOUT, HANDOUT_COLUMNS, HANDOUT_PT.min);
      if (hf > 1) warnings.push(`too long for the ${HANDOUT.label}: the content needs about ${Math.round(hf * 100)}% of the page at ${HANDOUT_PT.min} pt. Cut about ${cut(hf)} words or drop a figure`);
    }
    if (!m.authors.length) warnings.push('no authors: add an "authors:" list to the front matter');
    if (!m.link) warnings.push('no "link": the poster and the handout print without a QR code');
  }
  return { errors, warnings };
}
