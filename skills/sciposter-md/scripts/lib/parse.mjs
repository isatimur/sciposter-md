// Parse a poster Markdown file into a plain document object.
//
//   ---                      front matter: "key: value" lines and "- item" lists
//   theme: cobalt
//   authors:
//     - Mira Okafor [1]
//   ---
//   # Title                  the poster title
//   ## Abstract              each "##" starts a section
//   text, lists, tables, ![caption](figure.png), > key finding, ```chart blocks
//
// The parser never throws on content: problems go into doc.problems, and
// validate() reports them.

export const META_KEYS = [
  'title', 'subtitle', 'authors', 'affiliations', 'theme', 'size', 'columns', 'lang',
  'link', 'link_label', 'contact', 'venue', 'note', 'logo', 'summary',
];
const LIST_KEYS = new Set(['authors', 'affiliations']);
export const CHART_KEYS = ['type', 'title', 'x', 'y', 'caption'];

const unquote = (s) => {
  const t = s.trim();
  return t.length >= 2 && ((t[0] === '"' && t.at(-1) === '"') || (t[0] === "'" && t.at(-1) === "'")) ? t.slice(1, -1) : t;
};

/** "Mira Okafor [1, 2]" -> { name, affs: [1, 2] } */
export function parseAuthor(text) {
  const m = /^(.*?)\s*\[([\d\s,]*)\]\s*$/.exec(text);
  if (!m) return { name: text.trim(), affs: [] };
  return { name: m[1].trim(), affs: m[2].split(',').map((s) => parseInt(s, 10)).filter((n) => Number.isFinite(n)) };
}

function parseFrontMatter(lines, problems) {
  const meta = {};
  let list = null;
  lines.forEach((raw, i) => {
    if (!raw.trim() || /^\s*#/.test(raw)) return;
    const item = /^\s*-\s+(.*)$/.exec(raw);
    if (item && list) return void meta[list].push(unquote(item[1]));
    const kv = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(raw);
    if (!kv) return void problems.push(`front matter line ${i + 2}: "${raw.trim()}" is not "key: value" or "- item"`);
    const key = kv[1].replace(/-/g, '_');
    list = null;
    if (!META_KEYS.includes(key)) return void problems.push(`front matter: unknown key "${kv[1]}" (allowed: ${META_KEYS.join(', ')})`);
    if (LIST_KEYS.has(key)) {
      meta[key] = kv[2].trim() ? kv[2].split(';').map(unquote).filter(Boolean) : [];
      list = key;
    } else meta[key] = unquote(kv[2]);
  });
  return meta;
}

const splitRow = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
const isRow = (line) => /^\s*\|.*\|\s*$/.test(line);
const isSep = (line) => isRow(line) && splitRow(line).every((c) => /^:?-{1,}:?$/.test(c));

function parseTable(rows) {
  const header = splitRow(rows[0]);
  let body = rows.slice(1);
  let align = header.map(() => '');
  if (body.length && isSep(body[0])) {
    align = splitRow(body[0]).map((c) => (c.endsWith(':') ? (c.startsWith(':') ? 'center' : 'end') : ''));
    body = body.slice(1);
  }
  return { header, align, rows: body.map(splitRow) };
}

function parseChart(info, lines, problems) {
  const chart = { type: 'chart', kind: (info.split(/\s+/)[1] || '').toLowerCase(), title: '', x: '', y: '', caption: '', header: [], rows: [] };
  const tableLines = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    if (isRow(line)) { tableLines.push(line); continue; }
    const kv = /^([A-Za-z]+)\s*:\s*(.*)$/.exec(line.trim());
    if (kv && CHART_KEYS.includes(kv[1].toLowerCase())) {
      const key = kv[1].toLowerCase();
      if (key === 'type') chart.kind = kv[2].trim().toLowerCase();
      else chart[key] = unquote(kv[2]);
    } else problems.push(`chart: line "${line.trim().slice(0, 40)}" is not a table row or one of: ${CHART_KEYS.join(', ')}`);
  }
  if (tableLines.length) {
    const t = parseTable(tableLines);
    chart.header = t.header;
    chart.rows = t.rows;
  }
  return chart;
}

/** Parse the body of a section (or the whole document) into blocks. */
function parseBlocks(lines, problems) {
  const blocks = [];
  let i = 0;
  const para = [];
  const flush = () => {
    if (para.length) blocks.push({ type: 'p', text: para.join(' ') });
    para.length = 0;
  };
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) { flush(); i++; continue; }
    const fence = /^(```+|~~~+)\s*(.*)$/.exec(t);
    if (fence) {
      flush();
      const body = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) body.push(lines[i++]);
      i++;
      if (/^chart\b/i.test(fence[2])) blocks.push(parseChart(fence[2], body, problems));
      else blocks.push({ type: 'code', text: body.join('\n') });
      continue;
    }
    if (/^<!--\s*column\s*-->$/i.test(t)) { flush(); blocks.push({ type: 'break' }); i++; continue; }
    const h3 = /^#{3,6}\s+(.*)$/.exec(t);
    if (h3) { flush(); blocks.push({ type: 'h3', text: h3[1].replace(/\s+#+$/, '') }); i++; continue; }
    const fig = /^!\[([^\]]*)\]\(\s*([^)]+?)\s*\)$/.exec(t);
    if (fig) { flush(); blocks.push({ type: 'figure', caption: fig[1].trim(), src: fig[2].trim() }); i++; continue; }
    if (t.startsWith('>')) {
      flush();
      const parts = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) parts.push(lines[i++].trim().replace(/^>\s?/, ''));
      blocks.push({ type: 'callout', text: parts.join(' ').trim() });
      continue;
    }
    if (isRow(t)) {
      flush();
      const rows = [];
      while (i < lines.length && isRow(lines[i])) rows.push(lines[i++]);
      blocks.push({ type: 'table', ...parseTable(rows) });
      continue;
    }
    const bullet = /^[-*•]\s+(.*)$/.exec(t);
    const number = /^\d+[.)]\s+(.*)$/.exec(t);
    if (bullet || number) {
      flush();
      const ordered = !!number;
      const mark = ordered ? /^\d+[.)]\s+(.*)$/ : /^[-*•]\s+(.*)$/;
      const items = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        const m = mark.exec(cur);
        if (m) items.push(m[1]);
        else if (cur && /^\s+/.test(lines[i]) && items.length) items[items.length - 1] += ` ${cur}`;
        else break;
        i++;
      }
      blocks.push({ type: ordered ? 'ol' : 'ul', items });
      continue;
    }
    para.push(t);
    i++;
  }
  flush();
  return blocks;
}

/** Parse poster Markdown. Returns { meta, sections, problems }. */
export function parsePoster(source) {
  const problems = [];
  let text = String(source ?? '').replace(/\r\n?/g, '\n');
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  let lines = text.split('\n');
  let meta = {};
  if (lines[0]?.trim() === '---') {
    const end = lines.findIndex((l, i) => i > 0 && l.trim() === '---');
    if (end === -1) problems.push('front matter: the opening "---" has no closing "---"');
    else {
      meta = parseFrontMatter(lines.slice(1, end), problems);
      lines = lines.slice(end + 1);
    }
  }
  // Split at "# " and "## " headings, but not inside fenced blocks.
  const sections = [];
  let current = null;
  let lead = [];
  let fence = null;
  for (const line of lines) {
    const t = line.trim();
    const f = /^(```+|~~~+)/.exec(t);
    if (f) fence = fence ? (t.startsWith(fence) ? null : fence) : f[1];
    const h1 = !fence && /^#\s+(.*)$/.exec(t);
    const h2 = !fence && /^##\s+(.*)$/.exec(t);
    if (h1) {
      if (meta.title === undefined || meta.title === '') meta.title = h1[1].replace(/\s+#+$/, '');
      else if (meta.titleFromH1) problems.push(`more than one "# " title; use "## " for sections ("${h1[1].slice(0, 40)}")`);
      meta.titleFromH1 = true;
    } else if (h2) {
      current = { title: h2[1].replace(/\s+#+$/, ''), lines: [] };
      sections.push(current);
    } else (current ? current.lines : lead).push(line);
  }
  delete meta.titleFromH1;
  if (lead.some((l) => l.trim())) sections.unshift({ title: '', lines: lead });
  const doc = {
    meta: {
      ...meta,
      authors: (meta.authors || []).map(parseAuthor),
      affiliations: meta.affiliations || [],
    },
    sections: sections.map((s) => ({ title: s.title, blocks: parseBlocks(s.lines, problems) })),
    problems,
  };
  return doc;
}
