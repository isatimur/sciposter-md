// Render a parsed poster to one self-contained HTML file.
// The page is print-ready: @page matches the poster size, and a small inline
// script balances the columns and sizes the body text so the poster fills its
// page and never spills (data-fit="ok" on <html>).

import { esc, inline, plain, langDir, textDir } from './text.mjs';
import { SIZES, SIZE_IDS, DEFAULT_SIZE, COLUMNS, BODY_PT, HANDOUT, HANDOUT_PT, HANDOUT_COLUMNS, scaleOf, defaultColumns } from './papers.mjs';
import { partition, assignColumns, startBodyPt, columnWidth } from './layout.mjs';
import { chartSvg } from './chart.mjs';
import { qrSvg } from './qr.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';

// Lengths use --u: one millimetre on A0, scaled with the paper. The header is
// set in em of a fixed size; the columns are set in em of the fitted body size.
const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#dfe1e6;min-height:100vh}
.view{max-width:1240px;margin:0 auto;padding:28px 20px 48px}
.stage{--z:.3;width:calc(var(--w)*var(--z));height:calc(var(--h)*var(--z));margin:0 auto;box-shadow:0 1px 3px rgba(10,20,40,.12),0 18px 48px rgba(10,20,40,.2)}
.poster{--u:calc(var(--k)*1mm);position:relative;width:var(--w);height:var(--h);transform:scale(var(--z));transform-origin:0 0;
  display:flex;flex-direction:column;overflow:hidden;background:var(--paper);color:var(--ink);
  font-family:var(--body);font-size:calc(var(--k)*30pt);line-height:1.4;overflow-wrap:break-word;font-kerning:normal;text-rendering:geometricPrecision}
[dir=rtl] .stage .poster{transform-origin:100% 0}
.p-head{flex:none;display:flex;align-items:center;gap:calc(var(--u)*26);padding:calc(var(--u)*30) calc(var(--u)*34) calc(var(--u)*26)}
.p-head-main{flex:1 1 0;min-width:0}
.p-title{font-family:var(--head);font-size:3.7em;line-height:1.04;letter-spacing:-.018em;font-weight:700;text-wrap:balance}
.p-title.t2{font-size:3em}.p-title.t3{font-size:2.4em}
.p-sub{font-size:1.4em;line-height:1.2;margin-top:.45em}
.p-authors{font-size:1.38em;line-height:1.25;margin-top:.7em;font-weight:500}
.p-authors sup,.p-affs sup{font-size:.6em;line-height:0;vertical-align:.7em;margin-inline-start:.08em;font-weight:500}
.p-affs{list-style:none;font-size:.98em;line-height:1.35;margin-top:.55em}
.p-affs sup{margin-inline-end:.3em}
.p-logo{flex:none;height:calc(var(--u)*86);max-width:calc(var(--u)*170);object-fit:contain}
.p-summary{flex:none;font-family:var(--head);font-size:1.75em;line-height:1.18;font-weight:600;padding:.7em calc(var(--u)*34);text-wrap:balance}
.p-cols{flex:1 1 0;min-height:0;display:flex;gap:calc(var(--u)*22);padding:calc(var(--u)*26) calc(var(--u)*34);font-size:calc(var(--fs)*1pt)}
.p-col{flex:1 1 0;min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:space-between;gap:1.3em;overflow:hidden}
.p-col.loose{justify-content:flex-start}
.sec{flex:none;min-width:0}
.sec-title{font-family:var(--head);font-size:1.28em;line-height:1.15;font-weight:700}
.sec-body{margin-top:.7em}
.sec-body>*+*{margin-top:.62em}
.sec-body h3{font-family:var(--head);font-size:1.06em;line-height:1.2;font-weight:700;margin-top:.9em}
.sec-body ul{list-style:none}
.sec-body ul li{position:relative;padding-inline-start:1.15em}
.sec-body ul li::before{content:"";position:absolute;inset-inline-start:.12em;top:.52em;width:.42em;height:.42em;border-radius:50%;background:var(--accent)}
.sec-body li+li{margin-top:.34em}
.steps{list-style:none;counter-reset:step}
.steps li{position:relative;counter-increment:step;padding-inline-start:2.5em;min-height:1.9em}
.steps li+li{margin-top:.62em}
.steps li::before{content:counter(step);position:absolute;inset-inline-start:0;top:-.08em;width:1.72em;height:1.72em;border-radius:50%;
  background:var(--accent);color:var(--on-accent);font-family:var(--head);font-weight:700;font-size:.96em;display:flex;align-items:center;justify-content:center;line-height:1}
.step-name{display:block;font-family:var(--head);font-weight:700;line-height:1.25}
.step-text{display:block;font-size:.9em;line-height:1.36;margin-top:.15em}
.refs{list-style:none;counter-reset:ref;font-size:.8em;line-height:1.34}
.refs li{position:relative;counter-increment:ref;padding-inline-start:2.4em}
.refs li+li{margin-top:.5em}
.refs li::before{content:"[" counter(ref) "]";position:absolute;inset-inline-start:0;top:0;color:var(--muted)}
.sec-body a{color:inherit;text-decoration:underline;text-decoration-thickness:.06em;text-underline-offset:.16em}
.sec-body code,.sec-body pre{font-family:var(--mono,ui-monospace,"SF Mono",Menlo,Consolas,monospace);font-size:.88em}
.sec-body pre{white-space:pre-wrap;padding:.7em .9em;background:var(--tint);border-radius:calc(var(--u)*2);line-height:1.3}
.callout{padding:.75em 1em;background:var(--tint);border-inline-start:.34em solid var(--accent);font-family:var(--head);font-size:1.15em;line-height:1.25;font-weight:600}
table{width:100%;border-collapse:collapse;font-size:.92em;line-height:1.25;font-variant-numeric:tabular-nums}
th,td{padding:.42em .6em;text-align:start;vertical-align:top;border-bottom:calc(var(--u)*.5) solid var(--rule)}
th{font-weight:700;background:var(--tint)}
.num{text-align:end}.ctr{text-align:center}
.fig{display:flex;flex-direction:column;align-items:center}
.fig img{display:block;width:100%;height:auto;max-height:16em;object-fit:contain;background:#fff}
.fig-title{align-self:stretch;font-family:var(--head);font-weight:700;font-size:1.02em;line-height:1.2;margin-bottom:.4em}
.chart-svg{display:block;width:100%;max-width:26em;height:auto;overflow:visible}
.chart-svg text{font-family:var(--body);font-size:24px;fill:var(--ink)}
.chart-svg .label{font-weight:600}
.chart-svg .value{font-size:26px;font-weight:700}
.chart-svg .axis{stroke:var(--ink);stroke-width:2}
.chart-svg .grid{stroke:var(--rule);stroke-width:1.5}
.chart-svg .bar{stroke:none}
.chart-svg .ln{fill:none;stroke-width:4.5;stroke-linejoin:round;stroke-linecap:round}
.chart-svg .s1{fill:var(--c1);stroke:var(--c1)}.chart-svg .s2{fill:var(--c2);stroke:var(--c2)}
.chart-svg .s3{fill:var(--c3);stroke:var(--c3)}.chart-svg .s4{fill:var(--c4);stroke:var(--c4)}
.chart-svg .ln{fill:none}
.chart-svg .pt{stroke:var(--paper);stroke-width:2}
.fig figcaption{align-self:stretch;font-size:.82em;line-height:1.34;margin-top:.6em;color:var(--muted)}
.fig figcaption strong{color:var(--ink)}
.p-link{flex:none;margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:1em;padding-top:.9em;border-top:calc(var(--u)*.7) solid var(--rule)}
.p-link-text{min-width:0;display:flex;flex-direction:column;gap:.2em}
.p-link-label{font-family:var(--head);font-weight:700;font-size:1.12em;line-height:1.15;color:var(--accent);margin-bottom:.15em}
.p-link-url,.p-link-contact{font-size:var(--lf,.66em);line-height:1.3;overflow-wrap:anywhere}
.p-qr{flex:none;width:5.4em;height:5.4em;background:#fff}
.p-qr svg{display:block;width:100%;height:100%}
.p-foot{flex:none;display:flex;justify-content:space-between;gap:2em;font-size:.66em;line-height:1.3;padding:calc(var(--u)*10) calc(var(--u)*34);color:var(--muted);border-top:calc(var(--u)*.5) solid var(--rule)}
.handout{font-size:8.6pt}
.handout .p-title{font-size:2.5em}.handout .p-title.t2{font-size:2.15em}.handout .p-title.t3{font-size:1.8em}
.handout .p-authors{font-size:1.2em}.handout .p-affs{font-size:.86em}.handout .p-summary{font-size:1.4em}.handout .p-foot{font-size:.74em}
.handout .p-logo{height:calc(var(--u)*70)}
.previews{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:28px;max-width:none;align-items:start}
.pv{min-width:0}
.pv figcaption{font:500 15px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1c2230;margin-top:12px;text-align:center}
.pv figcaption span{color:#5a6272;font-weight:400}
@media (max-width:700px){.previews{grid-template-columns:1fr}}
@media print{
  body{background:none;min-height:0}
  .view{max-width:none;padding:0;display:block}
  .stage{width:var(--w);height:var(--h);box-shadow:none;margin:0;break-after:page}
  .stage:last-child,.pv:last-child .stage{break-after:auto}
  .poster{transform:none}
  .pv figcaption{display:none}
}`;

// In the page: balance the sections over the columns with their real heights,
// then find the largest body size at which every column fits. Runs again after
// the web fonts load and before printing. Sets data-fit on <html> for the checks.
const FIT_SCRIPT = `(function(){
${partition.toString()}
function kids(e){return [].slice.call(e.children);}
function fitOne(p){
  var wrap=p.querySelector('.p-cols');if(!wrap)return true;
  var cols=kids(wrap),secs=[].slice.call(p.querySelectorAll('.sec')),link=p.querySelector('.p-link');
  var min=+p.getAttribute('data-min'),max=+p.getAttribute('data-max'),manual=p.hasAttribute('data-manual');
  function lay(fs){
    p.style.setProperty('--fs',String(fs));
    var cs=getComputedStyle(cols[0]),gap=parseFloat(cs.rowGap)||0,ok=true;
    var avail=cols[0].clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);
    if(!manual){
      var h=secs.map(function(s){return s.offsetHeight;});
      var st=partition(h,cols.length,gap,link?link.offsetHeight:0);
      cols.forEach(function(c,i){for(var k=st[i];k<st[i+1];k++){if(link&&link.parentNode===c)c.insertBefore(secs[k],link);else c.appendChild(secs[k]);}});
    }
    cols.forEach(function(c){var t=0;kids(c).forEach(function(e,i){t+=e.offsetHeight+(i?gap:0);});c._t=t;c._a=avail;if(t>avail+1)ok=false;});
    return ok;
  }
  var lo=min,hi=max,ok=lay(min);
  if(ok&&!lay(max)){
    for(var i=0;i<9;i++){var mid=(lo+hi)/2;if(lay(mid))lo=mid;else hi=mid;}
    lo=Math.floor(lo*10)/10;
    while(!lay(lo)&&lo>min)lo=Math.max(min,Math.floor(lo*9.85)/10);
  }else if(ok)lo=max;
  cols.forEach(function(c){c.classList.toggle('loose',(c._a-c._t)>c._a*0.16);});
  p.setAttribute('data-scale',ok?(lo/min).toFixed(2):'0');
  p.setAttribute('data-body-pt',lo.toFixed(1));
  return ok;
}
function zoom(){[].forEach.call(document.querySelectorAll('.stage'),function(s){var b=s.parentNode,cs=getComputedStyle(b);
  var w=b.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
  s.style.setProperty('--z',Math.min(1,w/s.firstElementChild.offsetWidth).toFixed(4));});}
function fit(){var bad=0;[].forEach.call(document.querySelectorAll('.poster'),function(p){if(!fitOne(p))bad++;});
  document.documentElement.setAttribute('data-fit',bad?'overflow':'ok');}
function all(){zoom();fit();}
all();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(all);
addEventListener('load',all);addEventListener('resize',zoom);addEventListener('beforeprint',fit);})();`;

// Web fonts for scripts the theme fonts do not cover.
const SCRIPT_FONTS = {
  ar: ['Noto+Sans+Arabic:wght@400;600;700', '"Noto Sans Arabic"'],
  fa: ['Noto+Sans+Arabic:wght@400;600;700', '"Noto Sans Arabic"'],
  ur: ['Noto+Sans+Arabic:wght@400;600;700', '"Noto Sans Arabic"'],
  he: ['Noto+Sans+Hebrew:wght@400;600;700', '"Noto Sans Hebrew"'],
  ja: ['Noto+Sans+JP:wght@400;700', '"Noto Sans JP"'],
  ko: ['Noto+Sans+KR:wght@400;700', '"Noto Sans KR"'],
  zh: ['Noto+Sans+SC:wght@400;700', '"Noto Sans SC"'],
};
const scriptFont = (lang) => SCRIPT_FONTS[String(lang || '').toLowerCase().split('-')[0]];

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickSize(id) {
  const size = SIZES[id];
  if (!size) throw new Error(`unknown size "${id}"; use one of: ${SIZE_IDS.join(', ')}`);
  return size;
}

function pickColumns(value, paper) {
  if (value === undefined || value === null || value === '' || value === 'auto') return defaultColumns(paper);
  const n = Number(value);
  if (!COLUMNS.includes(n)) throw new Error(`"columns" is "${value}"; use 2, 3, 4 or auto`);
  return n;
}

function fontLink(themes, lang) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []).concat(scriptFont(lang)?.[0] || []))];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

const p = (text, cls = '') => `<p${cls ? ` class="${cls}"` : ''} dir="auto">${inline(text)}</p>`;

function tableHtml(b) {
  const cols = b.header.length;
  // A column of numbers lines up at the end, as in a results table.
  const numeric = b.header.map((_, c) => c > 0 && b.rows.length > 0 && b.rows.every((r) => /^[-+−±~<>≤≥]?\s*[\d.,]+(\s*[±%×x]\s*[\d.,]*)?\s*\S{0,3}$/.test((r[c] || '').trim())));
  const cls = (c) => (b.align[c] === 'center' ? ' class="ctr"' : b.align[c] === 'end' || numeric[c] ? ' class="num"' : '');
  const head = `<tr>${b.header.map((h, c) => `<th${cls(c)} dir="auto">${inline(h)}</th>`).join('')}</tr>`;
  const rows = b.rows.map((r) => `<tr>${Array.from({ length: cols }, (_, c) => `<td${cls(c)} dir="auto">${inline(r[c] ?? '')}</td>`).join('')}</tr>`).join('');
  return `<table><thead>${head}</thead><tbody>${rows}</tbody></table>`;
}

/** A numbered step. "**Name** text" puts the name on its own line. */
function stepHtml(item) {
  const m = /^\*\*([^*]+)\*\*[\s:.–—-]*(.*)$/.exec(item);
  if (!m) return `<li dir="auto">${inline(item)}</li>`;
  return `<li dir="auto"><strong class="step-name">${inline(m[1])}</strong>${m[2] ? `<span class="step-text">${inline(m[2])}</span>` : ''}</li>`;
}

/** One block. Every user string goes through esc() or inline(). */
function blockHtml(b, ctx) {
  switch (b.type) {
    case 'p': return p(b.text);
    case 'h3': return `<h3 dir="auto">${inline(b.text)}</h3>`;
    case 'ul': return `<ul>${b.items.map((it) => `<li dir="auto">${inline(it)}</li>`).join('')}</ul>`;
    case 'ol': return `<ol class="steps">${b.items.map(stepHtml).join('')}</ol>`;
    case 'callout': return `<aside class="callout">${p(b.text)}</aside>`;
    case 'code': return `<pre dir="ltr"><code>${esc(b.text)}</code></pre>`;
    case 'table': return tableHtml(b);
    case 'figure':
      if (!b.data) return b.caption ? `<figure class="fig"><figcaption dir="auto">${inline(b.caption)}</figcaption></figure>` : '';
      return `<figure class="fig"><img src="${esc(b.data)}" alt="${esc(plain(b.caption))}"${b.w && b.h ? ` width="${Number(b.w) || 0}" height="${Number(b.h) || 0}"` : ''}>${b.caption ? `<figcaption dir="auto">${inline(b.caption)}</figcaption>` : ''}</figure>`;
    case 'chart':
      return `<figure class="fig chart">${b.title ? `<p class="fig-title" dir="auto">${inline(b.title)}</p>` : ''}${chartSvg(b, { width: ctx.chartW })}${b.caption ? `<figcaption dir="auto">${inline(b.caption)}</figcaption>` : ''}</figure>`;
    default: return '';
  }
}

// A section with one of these names prints its numbered list as a compact reference list.
const REFS = /^(references?|bibliography|works cited|literature|sources|références|referencias|referências|literatur|quellen|bibliografia|المراجع|المصادر|מקורות|参考文献|참고문헌|литература|источники)(?![\p{L}\p{N}])/iu;

function sectionHtml(s, ctx) {
  const refs = REFS.test(plain(s.title).trim());
  const blocks = s.blocks.map((b) => (refs && b.type === 'ol' ? `<ol class="refs">${b.items.map((it) => `<li dir="auto">${inline(it)}</li>`).join('')}</ol>` : blockHtml(b, ctx)));
  return `<section class="sec">${s.title ? `<h2 class="sec-title" dir="auto"><span>${inline(s.title)}</span></h2>` : ''}<div class="sec-body">${blocks.join('')}</div></section>`;
}

function linkHtml(m, theme, colEm) {
  if (!m.link) return '';
  const shown = m.link.replace(/^https?:\/\//i, '').replace(/\/$/, '');
  // Keep the address and the contact on one line each when the column allows it.
  const longest = Math.max([...shown].length, [...(m.contact || '')].length);
  const size = Math.max(0.44, Math.min(0.66, (colEm - 7.6) / (longest * 0.56)));
  return `<aside class="p-link" style="--lf:${size.toFixed(2)}em"><div class="p-link-text"><span class="p-link-label" dir="auto">${esc(m.link_label || 'Read the paper')}</span><span class="p-link-url" dir="ltr">${esc(shown)}</span>${m.contact ? `<span class="p-link-contact" dir="auto">${esc(m.contact)}</span>` : ''}</div><div class="p-qr">${qrSvg(m.link, { dark: theme.qr || '#111', title: `QR code: ${shown}` })}</div></aside>`;
}

function headHtml(m) {
  const len = [...String(m.title)].length;
  const size = len <= 60 ? '' : len <= 110 ? ' t2' : ' t3';
  const authors = m.authors.map((a) => `<span class="p-author">${esc(a.name)}${a.affs.length ? `<sup>${a.affs.map(Number).join(',')}</sup>` : ''}</span>`).join(', ');
  const affs = m.affiliations.map((a, i) => `<li dir="auto"><sup>${i + 1}</sup>${esc(a)}</li>`).join('');
  return `<header class="p-head"><div class="p-head-main"><h1 class="p-title${size}" dir="auto">${inline(m.title)}</h1>${m.subtitle ? `<p class="p-sub" dir="auto">${inline(m.subtitle)}</p>` : ''}${authors ? `<p class="p-authors" dir="auto">${authors}</p>` : ''}${affs ? `<ol class="p-affs">${affs}</ol>` : ''}</div>${m.logoImage ? `<img class="p-logo" src="${esc(m.logoImage.data)}" alt="Logo">` : ''}</header>`;
}

/** One poster (or the handout) inside its stage. */
function poster(doc, theme, paper, columns, { handout = false } = {}) {
  const m = doc.meta;
  const k = handout ? HANDOUT.w / 841 : scaleOf(paper);
  const range = handout ? HANDOUT_PT : { min: BODY_PT.min * k, max: BODY_PT.max * k };
  const fs = startBodyPt(doc, paper, columns, range);
  const { columns: cols, manual } = assignColumns(doc, paper, columns, fs);
  // A chart fills its column. Its drawing gets fewer units when the body text is
  // large against the column, so the axis labels print near the body size.
  const colEm = columnWidth(paper, columns) / (fs * 0.3528);
  const link = linkHtml(m, theme, colEm);
  const ctx = { chartW: Math.round(Math.min(760, Math.max(400, colEm * 27))) };
  const colsHtml = cols.map((list, i) => `<div class="p-col">${list.map((s) => sectionHtml(s, ctx)).join('')}${i === cols.length - 1 ? link : ''}</div>`).join('');
  const foot = m.venue || m.note ? `<footer class="p-foot"><span dir="auto">${esc(m.venue || '')}</span><span dir="auto">${esc(m.note || '')}</span></footer>` : '';
  const font = scriptFont(m.lang);
  const cls = `poster theme-${theme.id} cols-${columns}${paper.w > paper.h ? ' landscape' : ''}${handout ? ' handout' : ''}`;
  const r = (v) => Math.round(v * 100) / 100;
  return `<div class="stage" style="--w:${r(paper.w)}mm;--h:${r(paper.h)}mm;--k:${k.toFixed(4)}"><article class="${cls}" style="--fs:${fs}${font ? `;--script:${font[1]}` : ''}" data-min="${r(range.min)}" data-max="${r(range.max)}"${manual ? ' data-manual' : ''}>
${headHtml(m)}
${m.summary ? `<p class="p-summary" dir="auto">${inline(m.summary)}</p>` : ''}
<div class="p-cols">${colsHtml}</div>
${foot}
</article></div>`;
}

function page({ doc, themes, paper, body, webfonts, title }) {
  const lang = doc.meta.lang || 'en';
  const dir = doc.meta.lang ? langDir(lang) : textDir(doc.meta.title) === 'rtl' ? 'rtl' : 'ltr';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${dir}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title || plain(doc.meta.title))}</title>
${webfonts ? fontLink(themes, lang) : ''}
<style>
@page{size:${Math.round(paper.w * 100) / 100}mm ${Math.round(paper.h * 100) / 100}mm;margin:0}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

/** What render will use: the options first, then the front matter, then the defaults. */
export function resolve(doc, { theme, size, columns } = {}) {
  const t = pickTheme(theme || doc.meta.theme || DEFAULT_THEME);
  const sizeId = size || doc.meta.size || DEFAULT_SIZE;
  const paper = pickSize(sizeId);
  return { theme: t, sizeId, paper, columns: pickColumns(columns ?? doc.meta.columns, paper) };
}

/** Render one print-ready poster. */
export function renderPoster(doc, { theme, size, columns, webfonts = true } = {}) {
  const r = resolve(doc, { theme, size, columns });
  return page({ doc, themes: [r.theme], paper: r.paper, body: `<main class="view">${poster(doc, r.theme, r.paper, r.columns)}</main>`, webfonts });
}

/** Render the A4 handout: the same poster, in two columns, at reading size. */
export function renderHandout(doc, { theme, webfonts = true } = {}) {
  const t = pickTheme(theme || doc.meta.theme || DEFAULT_THEME);
  return page({ doc, themes: [t], paper: HANDOUT, body: `<main class="view">${poster(doc, t, HANDOUT, HANDOUT_COLUMNS, { handout: true })}</main>`, webfonts, title: `${plain(doc.meta.title)} (handout)` });
}

/** Render the same poster in several themes side by side, for the user to pick one. */
export function renderPreview(doc, { themes, size, columns, webfonts = true } = {}) {
  const list = (themes || THEME_IDS.slice(0, 3)).map(pickTheme);
  const r = resolve(doc, { theme: list[0].id, size, columns });
  const body = list
    .map((t) => `<figure class="pv">${poster(doc, t, r.paper, r.columns)}<figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`)
    .join('\n');
  return page({ doc, themes: list, paper: r.paper, body: `<main class="view previews" style="--n:${list.length}">${body}</main>`, webfonts, title: `${plain(doc.meta.title)} (theme previews)` });
}
