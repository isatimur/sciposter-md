// Poster geometry without a browser: how tall each section is, and which
// sections go in which column. The page repeats both steps with real
// measurements (the fit script in render.mjs embeds partition() as text).

import { BODY_PT, scaleOf, defaultColumns } from './papers.mjs';
import { charCount, plain } from './text.mjs';

const PT = 0.3528; // one point in millimetres

/**
 * Split a row of section heights into n columns, in order, as evenly as it can.
 * Returns the index where each column starts, plus the end: [0, 2, 3, 5].
 * `extra` is a block fixed to the foot of the last column (the QR card).
 * Plain ES5 on purpose: the page runs the same source.
 */
export function partition(h, n, gap, extra) {
  var m = h.length, INF = 1e30, dp = [], cut = [], i, j, p, q, s, v;
  for (j = 0; j <= n; j++) {
    dp.push([]); cut.push([]);
    for (i = 0; i <= m; i++) { dp[j].push(INF); cut[j].push(0); }
  }
  dp[0][0] = 0;
  for (j = 1; j <= n; j++) {
    for (i = 0; i <= m; i++) {
      for (p = 0; p <= i; p++) {
        if (dp[j - 1][p] >= INF) continue;
        s = 0;
        for (q = p; q < i; q++) s += h[q] + (q > p ? gap : 0);
        if (j === n && extra) s += extra + (i > p ? gap : 0);
        // The fourth power punishes the tallest column and still evens the rest.
        v = dp[j - 1][p] + s * s * s * s;
        if (v < dp[j][i]) { dp[j][i] = v; cut[j][i] = p; }
      }
    }
  }
  var starts = [m];
  for (j = n, i = m; j >= 1; j--) { i = cut[j][i]; starts.unshift(i); }
  return starts;
}

/** The inner width of one column in millimetres. */
export function columnWidth(paper, n) {
  const k = scaleOf(paper);
  return (paper.w - 68 * k - 22 * k * (n - 1)) / n;
}

/** Estimated height of every section, in millimetres, at a body size in points. */
export function sectionHeights(doc, colW, bodyPt) {
  const f = bodyPt * PT;
  const lh = 1.4 * f;
  const lines = (text, width, size = 1) => Math.max(1, Math.ceil((charCount(plain(text)) * 0.5 * f * size) / width));
  return doc.sections.map((s) => {
    let total = s.title ? 2.6 * f : 0;
    for (const b of s.blocks) {
      if (b.type === 'p') total += lines(b.text, colW) * lh + 0.6 * f;
      else if (b.type === 'h3') total += 2 * f;
      else if (b.type === 'ul') total += b.items.reduce((h, it) => h + lines(it, colW - 1.4 * f) * lh + 0.3 * f, 0) + 0.6 * f;
      else if (b.type === 'ol') total += b.items.reduce((h, it) => h + lines(it, colW - 2.6 * f) * lh + 0.5 * f, 0) + 0.6 * f;
      else if (b.type === 'callout') total += lines(b.text, colW - 3 * f, 1.15) * lh * 1.15 + 2.4 * f;
      else if (b.type === 'table') total += (b.rows.length + 1) * 2.2 * f + 0.8 * f;
      else if (b.type === 'code') total += b.text.split('\n').length * 1.25 * f + 1.8 * f;
      else if (b.type === 'figure') {
        const aspect = b.w && b.h ? b.h / b.w : 0.62;
        total += Math.min(colW * aspect, 16 * f) + lines(b.caption, colW, 0.82) * lh * 0.82 + 1.4 * f;
      } else if (b.type === 'chart') {
        total += Math.min(colW, 26 * f) * 0.672 + (b.title ? 1.8 * f : 0) + lines(b.caption, colW, 0.82) * lh * 0.82 + 1.4 * f;
      }
    }
    return total;
  });
}

/** Estimated height of the header, summary and footer, in millimetres. */
function chromeHeight(doc, paper) {
  const k = scaleOf(paper);
  const m = doc.meta;
  const titleLen = charCount(m.title);
  const titleMm = (titleLen <= 60 ? 3.7 : titleLen <= 110 ? 3 : 2.4) * 30 * PT * k;
  const titleLines = Math.max(1, Math.ceil((titleLen * titleMm * 0.5) / (paper.w - 68 * k)));
  let h = 60 * k + titleLines * titleMm * 1.08;
  if (m.subtitle) h += 20 * k;
  if (m.authors.length) h += 18 * k;
  h += m.affiliations.length * 12 * k;
  if (m.summary) h += 60 * k;
  if (m.venue || m.note) h += 22 * k;
  return h + 52 * k;
}

/**
 * How much of the page the content fills at a body size. 1.0 means full.
 * This is an estimate: the fit script and print-check give the exact answer.
 */
export function estimateFill(doc, paper, columns, bodyPt) {
  const n = columns || defaultColumns(paper);
  const pt = bodyPt ?? BODY_PT.min * scaleOf(paper);
  const f = pt * PT;
  const heights = sectionHeights(doc, columnWidth(paper, n), pt);
  let total = heights.reduce((a, b) => a + b + 1.3 * f, 0);
  if (doc.meta.link) total += 9 * f;
  const bodyH = paper.h - chromeHeight(doc, paper);
  return total / (n * bodyH * 0.94);
}

/** A starting body size in points, before the page measures itself. */
export function startBodyPt(doc, paper, columns, range) {
  const fill = estimateFill(doc, paper, columns, range.min);
  return Math.round(Math.min(range.max, Math.max(range.min, range.min / Math.sqrt(Math.max(fill, 0.01)))) * 10) / 10;
}

/**
 * Put the sections into n columns. A "<!-- column -->" line in the source ends
 * a column by hand; without one the columns are balanced by estimated height.
 * Returns { columns: [[section, ...], ...], manual }.
 */
export function assignColumns(doc, paper, n, bodyPt) {
  const sections = doc.sections.filter((s) => s.title || s.blocks.some((b) => b.type !== 'break'));
  const manual = sections.some((s, i) => i < sections.length - 1 && s.blocks.at(-1)?.type === 'break');
  const columns = Array.from({ length: n }, () => []);
  if (manual) {
    let c = 0;
    for (const s of sections) {
      columns[c].push(s);
      if (s.blocks.at(-1)?.type === 'break' && c < n - 1) c++;
    }
    return { columns, manual };
  }
  const f = bodyPt * PT;
  const heights = sectionHeights({ sections }, columnWidth(paper, n), bodyPt);
  const starts = partition(heights, n, 1.3 * f, doc.meta.link ? 9 * f : 0);
  starts.slice(0, -1).forEach((from, c) => { columns[c] = sections.slice(from, starts[c + 1]); });
  return { columns, manual };
}
