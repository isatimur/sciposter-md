// Load the user's image files and embed them, so the poster is one HTML file.
// Only image types are read. SVG goes into <img> as data, where scripts cannot run.

import fs from 'node:fs';
import path from 'node:path';

const TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
export const IMAGE_EXTS = Object.keys(TYPES);
const MAX_BYTES = 12 * 1024 * 1024;

/** Pixel size of a PNG, JPEG, GIF or SVG buffer. Null when unknown. */
export function imageSize(buf, ext) {
  try {
    if (ext === '.png' && buf.length > 24) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
    if (ext === '.gif' && buf.length > 10) return { w: buf.readUInt16LE(6), h: buf.readUInt16LE(8) };
    if (ext === '.jpg' || ext === '.jpeg') {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) { i++; continue; }
        const marker = buf[i + 1];
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
        i += 2 + buf.readUInt16BE(i + 2);
      }
    }
    if (ext === '.svg') {
      const head = buf.toString('utf8', 0, 4000);
      const vb = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(head);
      if (vb) return { w: Number(vb[1]), h: Number(vb[2]) };
      const w = /<svg[^>]*\swidth\s*=\s*["']([\d.]+)/.exec(head);
      const h = /<svg[^>]*\sheight\s*=\s*["']([\d.]+)/.exec(head);
      if (w && h) return { w: Number(w[1]), h: Number(h[1]) };
    }
  } catch {
    /* unknown size */
  }
  return null;
}

/** Read one image. Returns { data, w, h } or { error }. */
export function loadImage(src, baseDir) {
  if (/^https:\/\//i.test(src)) return { error: `"${src}" is a web address; download the image and give the file path, so the poster prints offline` };
  if (/^[a-z][a-z0-9+.-]*:/i.test(src)) return { error: `"${src.slice(0, 40)}" is not a file path` };
  const ext = path.extname(src).toLowerCase();
  if (!TYPES[ext]) return { error: `"${src}" is not an image file (use ${IMAGE_EXTS.join(', ')})` };
  const file = path.resolve(baseDir, src);
  let buf;
  try {
    buf = fs.readFileSync(file);
  } catch {
    return { error: `image "${src}" not found (looked in ${path.dirname(file)})` };
  }
  if (buf.length > MAX_BYTES) return { error: `image "${src}" is ${(buf.length / 1048576).toFixed(1)} MB; the limit is 12 MB. Export a smaller file` };
  const size = imageSize(buf, ext) || {};
  return { data: `data:${TYPES[ext]};base64,${buf.toString('base64')}`, w: size.w, h: size.h };
}

/** Attach image data to every figure and to the logo. Problems go to doc.problems. */
export function loadAssets(doc, baseDir) {
  const figures = doc.sections.flatMap((s) => s.blocks.filter((b) => b.type === 'figure'));
  for (const fig of figures) {
    const r = loadImage(fig.src, baseDir);
    if (r.error) doc.problems.push(r.error);
    else Object.assign(fig, r);
  }
  if (doc.meta.logo) {
    const r = loadImage(doc.meta.logo, baseDir);
    if (r.error) doc.problems.push(`logo: ${r.error}`);
    else doc.meta.logoImage = r;
  }
  return doc;
}
