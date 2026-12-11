// Charts from a small data table, drawn as inline SVG: bar, line, scatter.
// Colours come from the theme through CSS classes (s1..s4, axis, grid).
// The drawing fills its column. The caller picks its width in units (400 to
// 760) so that the 24-unit labels print near the size of the body text.

import { esc, plain } from './text.mjs';

export const CHART_KINDS = ['bar', 'line', 'scatter'];
export const MAX_ROWS = 24;
export const MAX_SERIES = 4;

const CH = 12.6; // mean width of one label character

/** A plain number: "0.72", "-3", "1e3". Null when the cell is not one. */
export function num(cell) {
  const s = String(cell ?? '').trim();
  return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? Number(s) : null;
}

/** Problems in a chart block, as text for validate(). */
export function chartProblems(chart) {
  const out = [];
  const where = `chart${chart.title ? ` "${chart.title.slice(0, 30)}"` : ''}`;
  if (!CHART_KINDS.includes(chart.kind)) out.push(`${where}: type is "${chart.kind || 'missing'}"; write \`\`\`chart bar, line or scatter`);
  if (chart.header.length < 2) return out.concat(`${where}: the table needs a label column and at least one number column`);
  if (chart.header.length - 1 > MAX_SERIES) out.push(`${where}: ${chart.header.length - 1} number columns; the limit is ${MAX_SERIES}`);
  if (!chart.rows.length) out.push(`${where}: the table has no data rows`);
  if (chart.rows.length > MAX_ROWS) out.push(`${where}: ${chart.rows.length} rows; the limit is ${MAX_ROWS}. A poster chart shows a few points`);
  chart.rows.forEach((row, r) => {
    if (row.length !== chart.header.length) return void out.push(`${where}: row ${r + 1} has ${row.length} cells; the header has ${chart.header.length}`);
    row.forEach((cell, c) => {
      const needsNumber = c > 0 || chart.kind === 'scatter';
      if (needsNumber && num(cell) === null) out.push(`${where}: row ${r + 1}, column "${chart.header[c]}": "${cell}" is not a number`);
    });
  });
  return out;
}

/** Round tick steps: 1, 2 or 5 times a power of ten. */
export function niceTicks(lo, hi, count = 5) {
  if (!(hi > lo)) hi = lo + 1;
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const start = Math.floor(lo / step) * step;
  const end = Math.ceil(hi / step) * step;
  const ticks = [];
  for (let v = start; v <= end + step / 2; v += step) ticks.push(Number(v.toPrecision(12)));
  return ticks;
}

const fmt = (v) => {
  const a = Math.abs(v);
  if (a >= 10000) return `${Number((v / 1000).toPrecision(3))}k`;
  return String(Number(v.toPrecision(a < 1 ? 2 : 4)));
};

const cut = (s, max) => ([...s].length > max ? `${[...s].slice(0, max - 1).join('')}…` : s);

/** Break a label into at most two lines of about `max` characters. */
function wrap(label, max) {
  const words = String(label).split(/\s+/).filter(Boolean);
  if (label.length <= max || words.length < 2) return [cut(label, max + 2)];
  let best = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const diff = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
    if (diff < bestDiff) { best = i; bestDiff = diff; }
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')].map((l) => cut(l, max + 2));
}

const text = (x, y, s, cls, extra = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${cls}"${extra}>${esc(s)}</text>`;

/** Render a chart block as an SVG string. Call chartProblems() first. */
export function chartSvg(chart, { width = 640 } = {}) {
  const W = Math.round(Math.min(760, Math.max(400, Number(width) || 640)));
  const H = Math.round(Math.min(450, Math.max(340, W * 0.7)));
  const kind = CHART_KINDS.includes(chart.kind) ? chart.kind : 'bar';
  const series = chart.header.slice(1, 1 + MAX_SERIES);
  const rows = chart.rows.slice(0, MAX_ROWS);
  const ys = rows.flatMap((r) => series.map((_, s) => num(r[s + 1]) ?? 0));
  const numericX = kind === 'scatter' || (kind === 'line' && rows.every((r) => num(r[0]) !== null));
  const legend = series.length > 1;

  let yMin = Math.min(0, ...ys);
  let yMax = Math.max(0, ...ys);
  if (kind !== 'bar' && ys.length && Math.min(...ys) > 0 && Math.min(...ys) > (Math.max(...ys) - Math.min(...ys)) * 2) yMin = Math.min(...ys);
  const yt = niceTicks(yMin, yMax === yMin ? yMin + 1 : yMax);
  const y0 = yt[0];
  const y1 = yt.at(-1);

  const tickW = Math.max(...yt.map((t) => fmt(t).length)) * CH;
  const m = { l: (chart.y ? 44 : 8) + tickW + 16, r: 16, t: legend ? 64 : 34, b: chart.x ? 106 : 70 };
  const pw = W - m.l - m.r;
  const ph = H - m.t - m.b;
  const Y = (v) => m.t + ph - ((v - y0) / (y1 - y0)) * ph;

  const out = [];
  for (const t of yt) {
    out.push(`<line x1="${m.l}" x2="${W - m.r}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" class="${t === 0 || t === y0 ? 'axis' : 'grid'}"/>`);
    out.push(text(m.l - 12, Y(t) + 8, fmt(t), 'tick', ' text-anchor="end"'));
  }
  out.push(`<line x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${m.t + ph}" class="axis"/>`);
  if (chart.y) out.push(`<text transform="translate(24 ${(m.t + ph / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" class="label">${esc(cut(chart.y, 26))}</text>`);
  if (chart.x) out.push(text(m.l + pw / 2, H - 14, cut(chart.x, 44), 'label', ' text-anchor="middle"'));

  const xLabel = (cx, label, max) => wrap(label, max).forEach((ln, i) => out.push(text(cx, m.t + ph + 32 + i * 26, ln, 'tick', ' text-anchor="middle"')));

  if (numericX) {
    const xs = rows.map((r) => num(r[0]) ?? 0);
    const xt = niceTicks(Math.min(...xs), Math.max(...xs));
    const X = (v) => m.l + ((v - xt[0]) / (xt.at(-1) - xt[0])) * pw;
    const every = xt.length > 7 ? 2 : 1;
    xt.forEach((t, i) => {
      out.push(`<line x1="${X(t).toFixed(1)}" x2="${X(t).toFixed(1)}" y1="${m.t + ph}" y2="${m.t + ph + 8}" class="axis"/>`);
      if (i % every === 0) out.push(text(X(t), m.t + ph + 34, fmt(t), 'tick', ' text-anchor="middle"'));
    });
    series.forEach((_, s) => {
      const pts = rows.map((r) => [X(num(r[0]) ?? 0), Y(num(r[s + 1]) ?? 0)]);
      if (kind === 'line') out.push(`<polyline points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" class="ln s${s + 1}"/>`);
      for (const [x, y] of pts) out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${kind === 'line' ? 7 : 9}" class="pt s${s + 1}"/>`);
    });
  } else {
    const band = pw / rows.length;
    const maxChars = Math.max(4, Math.floor(band / CH));
    rows.forEach((r, i) => xLabel(m.l + band * (i + 0.5), r[0], maxChars));
    if (kind === 'bar') {
      const group = band * 0.7;
      const bw = group / series.length;
      const showValues = rows.length * series.length <= 8;
      rows.forEach((r, i) => series.forEach((_, s) => {
        const v = num(r[s + 1]) ?? 0;
        const x = m.l + band * i + (band - group) / 2 + bw * s;
        const top = Math.min(Y(v), Y(0));
        out.push(`<rect x="${(x + (series.length > 1 ? 1.5 : 0)).toFixed(1)}" y="${top.toFixed(1)}" width="${(bw - (series.length > 1 ? 3 : 0)).toFixed(1)}" height="${Math.abs(Y(v) - Y(0)).toFixed(1)}" class="bar s${s + 1}"/>`);
        if (showValues) out.push(text(x + bw / 2, v >= 0 ? top - 9 : Y(v) + 27, fmt(v), 'value', ' text-anchor="middle"'));
      }));
    } else {
      series.forEach((_, s) => {
        const pts = rows.map((r, i) => [m.l + band * (i + 0.5), Y(num(r[s + 1]) ?? 0)]);
        out.push(`<polyline points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" class="ln s${s + 1}"/>`);
        for (const [x, y] of pts) out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" class="pt s${s + 1}"/>`);
      });
    }
  }
  if (legend) {
    const room = (W - m.l - m.r) / series.length;
    const maxChars = Math.max(4, Math.floor((room - 44) / CH));
    let x = m.l;
    series.forEach((name, s) => {
      const label = cut(name, maxChars);
      out.push(`<rect x="${x.toFixed(1)}" y="10" width="22" height="22" class="bar s${s + 1}"/>`);
      out.push(text(x + 30, 29, label, 'tick'));
      x += 30 + [...label].length * CH + 26;
    });
  }
  const title = plain(chart.title || chart.caption) || `${kind} chart`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" direction="ltr"><title>${esc(title)}</title>${out.join('')}</svg>`;
}
