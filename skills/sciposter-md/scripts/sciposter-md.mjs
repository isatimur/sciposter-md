#!/usr/bin/env node
// sciposter-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePoster } from './lib/parse.mjs';
import { loadAssets } from './lib/assets.mjs';
import { validate } from './lib/validate.mjs';
import { renderPoster, renderHandout, renderPreview, resolve } from './lib/render.mjs';
import { SIZES, SIZE_IDS, DEFAULT_SIZE, COLUMNS, HANDOUT } from './lib/papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `sciposter-md ${VERSION}: a paper in Markdown to a print-ready conference poster

Usage:
  sciposter-md validate <poster.md> [--size <id>] [--columns 2|3|4]
  sciposter-md render   <poster.md> [--theme <id>] [--size <id>] [--columns 2|3|4] [--out poster.html]
  sciposter-md handout  <poster.md> [--theme <id>] [--out poster-handout.html]
  sciposter-md preview  <poster.md> [--themes a,b,c|all] [--size <id>] [--out poster-previews.html]
  sciposter-md pdf      <poster.html> [--out poster.pdf]      (needs Playwright)
  sciposter-md themes   [--json]
  sciposter-md help | --version

Themes:  ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Sizes:   ${SIZE_IDS.join(', ')} (default ${DEFAULT_SIZE})
Columns: 2, 3 or 4 (default 3 on portrait, 4 on landscape)
Handout: one A4 page in two columns, from the same file.
Options:
  --no-webfonts   Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

/** Read and parse the Markdown file, and embed its images. */
export function loadPoster(file) {
  if (!file) throw new UsageError('Missing the poster Markdown file.');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  return loadAssets(parsePoster(text), path.dirname(path.resolve(file)));
}

/** Validate and print warnings; throw with every error listed. */
function checked(file, opts) {
  const doc = loadPoster(file);
  const { errors, warnings } = validate(doc, opts);
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return doc;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: poster.md -> poster.html. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.(md|markdown|txt)$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(String(value))) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return String(value);
}

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  const theme = () => option(args.theme, THEME_IDS, 'theme');
  const size = () => option(args.size, SIZE_IDS, 'size');
  const columns = () => {
    const c = option(args.columns, COLUMNS.map(String), 'columns');
    return c === undefined ? undefined : Number(c);
  };
  switch (cmd) {
    case 'validate': {
      const opts = { size: size(), columns: columns(), handout: true };
      checked(file, opts);
      process.stdout.write(`ok: ${file} is valid\n`);
      return;
    }
    case 'render': {
      const opts = { theme: theme(), size: size(), columns: columns() };
      const doc = checked(file, opts);
      const r = resolve(doc, opts);
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '.html');
      write(out, renderPoster(doc, { ...opts, webfonts }));
      process.stdout.write(`wrote ${out}: theme ${r.theme.id}, ${SIZES[r.sizeId].label}, ${r.columns} columns\n`);
      return;
    }
    case 'handout': {
      const opts = { theme: theme() };
      const doc = checked(file, { handout: true });
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-handout.html');
      write(out, renderHandout(doc, { ...opts, webfonts }));
      process.stdout.write(`wrote ${out}: theme ${resolve(doc, opts).theme.id}, ${HANDOUT.label}\n`);
      return;
    }
    case 'preview': {
      const opts = { size: size(), columns: columns() };
      const doc = checked(file, opts);
      let themes;
      if (args.themes === 'all') themes = THEME_IDS;
      else if (typeof args.themes === 'string') themes = args.themes.split(',').map((s) => s.trim()).filter(Boolean);
      else if (args.themes === true) throw new UsageError(`--themes needs a list such as ${THEME_IDS.slice(0, 3).join(',')}, or "all"`);
      else {
        // Three themes side by side: the poster's own theme first.
        const own = doc.meta.theme || DEFAULT_THEME;
        themes = [own, ...THEME_IDS.filter((t) => t !== own)].slice(0, 3);
      }
      for (const t of themes) option(t, THEME_IDS, 'themes');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      write(out, renderPreview(doc, { ...opts, themes, webfonts }));
      process.stdout.write(`wrote ${out}: ${themes.length} theme preview${themes.length === 1 ? '' : 's'} (${themes.join(', ')})\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${pages} page${pages === 1 ? '' : 's'}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(10)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
