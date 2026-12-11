// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/sciposter-md/scripts/sciposter-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'sciposter-md.mjs');
const ENGINE = path.join(root, 'skills', 'sciposter-md', 'scripts', 'sciposter-md.mjs');
const example = path.join(root, 'examples', 'moss-walls.md');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sciposter-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, value);
  return p;
};
const GOOD = '---\nauthors:\n  - Ada Example\nlink: https://example.com\n---\n# T\n\n## Abstract\nText.\n';

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  for (const cmd of ['validate', 'render', 'handout', 'preview', 'pdf', 'themes']) assert.match(r.stdout, new RegExp(`sciposter-md ${cmd}`));
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', example]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid/);
  assert.equal(ok.stderr, '');
  const bad = run(['validate', write('bad.md', '---\ntheme: neon\nsize: a9\n---\n## Results\n![x](missing.png)\n')]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /4 problems/);
  assert.match(bad.stderr, /image "missing\.png" not found/);
  assert.match(run(['validate', 'missing.md']).stderr, /no such file/);
  const bom = run(['validate', write('bom.md', String.fromCharCode(0xfeff) + GOOD)]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('validate warns on stderr when the poster is too long, and still exits 0', () => {
  const long = GOOD + Array.from({ length: 14 }, (_, i) => `\n## Section ${i}\n${'Many words fill this poster to the brim. '.repeat(40)}\n`).join('');
  const r = run(['validate', write('long.md', long)]);
  assert.equal(r.status, 0);
  assert.match(r.stderr, /warning: too long for A0 portrait/);
  assert.doesNotMatch(run(['validate', write('long2.md', long), '--size', 'a0', '--columns', '4']).stderr, /A1/);
});

test('render writes the HTML file; theme, size and columns flags apply', () => {
  const out = path.join(tmp, 'out', 'poster.html');
  const r = run(['render', example, '--theme', 'press', '--size', '48x36', '--columns', '4', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /theme press, 48 x 36 in landscape, 4 columns/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="poster theme-press cols-4 landscape"/);
  assert.match(html, /@page\{size:1219.2mm 914.4mm/);
  // The figure travels inside the file.
  assert.match(html, /<img src="data:image\/svg\+xml;base64,/);
});

test('render defaults the output next to the input file', () => {
  const input = write('note.md', GOOD);
  const r = run(['render', input]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /theme cobalt, A0 portrait, 3 columns/);
  assert.ok(fs.existsSync(path.join(tmp, 'note.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
});

test('handout writes an A4 page', () => {
  const out = path.join(tmp, 'handout.html');
  const r = run(['handout', example, '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /A4 handout/);
  assert.match(fs.readFileSync(out, 'utf8'), /@page\{size:210mm 297mm/);
});

test('preview renders three themes by default, the chosen ones, or all', () => {
  const out = path.join(tmp, 'prev.html');
  const count = () => (fs.readFileSync(out, 'utf8').match(/<figure class="pv"/g) || []).length;
  assert.equal(run(['preview', example, '--out', out]).status, 0);
  assert.equal(count(), 3);
  assert.equal(run(['preview', example, '--themes', 'journal,field', '--out', out]).status, 0);
  assert.equal(count(), 2);
  assert.equal(run(['preview', example, '--themes', 'all', '--out', out]).status, 0);
  assert.equal(count(), 5);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--size']).status, 2);
  assert.equal(run(['render', example, '--columns', '5']).status, 2);
  assert.equal(run(['preview', example, '--themes', 'neon']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
