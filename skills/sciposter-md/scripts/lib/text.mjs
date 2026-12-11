// Text helpers: HTML escaping, text direction, and inline Markdown.
// Every piece of user text goes through esc() before it reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML text and attribute positions. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when there is none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(String(lang ?? '').toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}

/** A link target the page may carry: http, https or mailto only. */
export function safeUrl(url) {
  return /^(https?:\/\/|mailto:)[^\s<>"'`]+$/i.test(String(url ?? ''));
}

// Emphasis runs on text that is already escaped, so it can only add its own tags.
function emphasis(escaped) {
  return escaped
    .replace(/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\s](?:[^*]*[^*\s])?)\*(?![*\w])/g, '$1<em>$2</em>')
    .replace(/\^([^\s^]{1,12})\^/g, '<sup>$1</sup>')
    .replace(/~([^\s~]{1,12})~/g, '<sub>$1</sub>');
}

/**
 * Inline Markdown to safe HTML: **bold**, *italic*, `code`, [text](https://…),
 * ^superscript^ and ~subscript~. Anything else, HTML included, shows as text.
 */
export function inline(text) {
  const src = String(text ?? '');
  let out = '';
  let rest = src;
  const token = /`([^`]+)`|\[([^\]\n]+)\]\(([^)\s]+)\)/;
  while (rest) {
    const m = token.exec(rest);
    if (!m) break;
    out += emphasis(esc(rest.slice(0, m.index)));
    if (m[1] !== undefined) out += `<code>${esc(m[1])}</code>`;
    else if (safeUrl(m[3])) out += `<a href="${esc(m[3])}">${emphasis(esc(m[2]))}</a>`;
    else out += emphasis(esc(m[0]));
    rest = rest.slice(m.index + m[0].length);
  }
  return out + emphasis(esc(rest));
}

/** The text without Markdown marks, for counting and for alt text. */
export function plain(text) {
  return String(text ?? '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, '$1')
    .replace(/\*\*|[*^~]/g, '');
}

/** Length in characters (code points). */
export function charCount(text) {
  return [...String(text ?? '')].length;
}

export function wordCount(text) {
  return (plain(text).match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu) || []).length;
}
