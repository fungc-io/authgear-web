#!/usr/bin/env node
/**
 * Convert the PNG/JPG files under `public/images/` that `src/**` references
 * to WebP, and point those references at the new files.
 *
 * Why: pages reference `/images/...` directly, so these files bypass the
 * Netlify Image CDN and ship as-is. Re-encoding them as WebP is the cheapest
 * cut in the bytes visitors download.
 *
 * What it does:
 *   1. Scans text files in `src/` for `/images/<name>.(png|jpg|jpeg)`.
 *   2. Encodes each referenced file that exists as `<name>.webp` beside it
 *      (lossy q80 for JPG; for PNG the smaller of lossy q85 with lossless
 *      alpha and lossless, preferring lossless when within 10%), keeping
 *      transparency.
 *   3. Keeps a conversion only when the WebP is at least 10% smaller, then
 *      rewrites every `/images/<name>.<ext>` in `src/` to `.webp`.
 *   4. Also writes WebP siblings for the extra files passed with
 *      `--also <path>` (images only `public/css/*.css` references; the CSS is
 *      updated separately), and re-encodes the already-WebP files passed with
 *      `--reencode <path>` in place when that saves at least 15%.
 *
 * The originals are left in `public/images/`: the Webflow CSS, emails and
 * outside sites may still link to them, and they cost visitors nothing.
 *
 * Skipped on purpose: favicons, the apple-touch icon, and the JSON-LD logo
 * (`authgear-logo.png`), whose consumers expect PNG.
 *
 * Usage:
 *   node scripts/convert-public-images-to-webp.mjs [--dry-run]
 *     [--also public/images/a.jpg ...] [--reencode public/images/b.webp ...]
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const PUBLIC = path.join(ROOT, 'public');

const TEXT_EXT = new Set(['.astro', '.ts', '.tsx', '.js', '.mjs', '.jsx', '.md', '.mdx', '.json', '.css']);
const SKIP = new Set(['favicon.png', 'webclip.png', 'authgear-logo.png']);
const REF_RE = /\/images\/((?:[A-Za-z0-9_.() -]+\/)*[A-Za-z0-9_.() -]+?)\.(png|jpe?g)\b/gi;
const MIN_SAVING = 0.1;
const MIN_REENCODE_SAVING = 0.15;

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
function listArg(flag) {
  const out = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] !== flag) continue;
    for (let j = i + 1; j < args.length && !args[j].startsWith('--'); j++) out.push(args[j]);
  }
  return out;
}
const also = listArg('--also');
const reencode = listArg('--reencode');

async function walk(dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(p)));
    else if (TEXT_EXT.has(path.extname(entry.name))) out.push(p);
  }
  return out;
}

async function encode(file) {
  const input = await fs.readFile(file);
  const ext = path.extname(file).toLowerCase();
  if (ext === '.png') {
    const [lossy, lossless] = await Promise.all([
      sharp(input).webp({ quality: 85, alphaQuality: 100, effort: 6, smartSubsample: true }).toBuffer(),
      sharp(input).webp({ lossless: true, effort: 6 }).toBuffer(),
    ]);
    return lossless.length <= lossy.length * 1.1 ? lossless : lossy;
  }
  if (ext === '.webp') {
    return sharp(input).webp({ quality: 80, alphaQuality: 100, effort: 6, smartSubsample: true }).toBuffer();
  }
  return sharp(input).webp({ quality: 80, effort: 6, smartSubsample: true }).toBuffer();
}

function kb(n) {
  return `${(n / 1024).toFixed(1)} KB`;
}

const results = [];

async function convert(publicPath) {
  const file = path.join(PUBLIC, publicPath);
  const oldSize = (await fs.stat(file)).size;
  const buf = await encode(file);
  const ok = buf.length <= oldSize * (1 - MIN_SAVING);
  const out = file.replace(/\.(png|jpe?g)$/i, '.webp');
  if (ok && !dryRun) await fs.writeFile(out, buf);
  results.push({ file: publicPath, oldSize, newSize: buf.length, ok });
  return ok;
}

// 1. Collect references from src/.
const textFiles = await walk(SRC);
const refs = new Set();
for (const f of textFiles) {
  const text = await fs.readFile(f, 'utf8');
  for (const m of text.matchAll(REF_RE)) refs.add(`/images/${m[1]}.${m[2]}`);
}

// 2. Convert.
const converted = new Set();
for (const ref of [...refs].sort()) {
  if (SKIP.has(path.basename(ref))) continue;
  try {
    await fs.access(path.join(PUBLIC, ref));
  } catch {
    continue; // test fixtures and stale references
  }
  if (await convert(ref)) converted.add(ref);
}

// 3. Rewrite references.
const changedFiles = [];
for (const f of textFiles) {
  const text = await fs.readFile(f, 'utf8');
  const next = text.replace(REF_RE, (match, base, ext) => {
    const ref = `/images/${base}.${ext}`;
    return converted.has(ref) ? `/images/${base}.webp` : match;
  });
  if (next !== text) {
    changedFiles.push(path.relative(ROOT, f));
    if (!dryRun) await fs.writeFile(f, next);
  }
}

// 4. Extra files referenced only from places this script must not edit.
for (const p of also) await convert(path.relative(PUBLIC, path.resolve(ROOT, p)));

// 5. Re-encode oversized WebP files in place.
for (const p of reencode) {
  const file = path.resolve(ROOT, p);
  const oldSize = (await fs.stat(file)).size;
  const buf = await encode(file);
  const ok = buf.length <= oldSize * (1 - MIN_REENCODE_SAVING);
  if (ok && !dryRun) await fs.writeFile(file, buf);
  results.push({ file: path.relative(PUBLIC, file), oldSize, newSize: buf.length, ok, reencode: true });
}

let saved = 0;
for (const r of results.sort((a, b) => b.oldSize - a.oldSize)) {
  if (r.ok) saved += r.oldSize - r.newSize;
  console.log(
    `${r.ok ? 'OK  ' : 'SKIP'} ${r.reencode ? '(re-encode) ' : ''}${r.file}: ${kb(r.oldSize)} -> ${kb(r.newSize)}`,
  );
}
console.log(`\nSaved ${kb(saved)} across ${results.filter((r) => r.ok).length} files.`);
console.log(`Rewrote references in ${changedFiles.length} files:\n  ${changedFiles.join('\n  ')}`);
if (dryRun) console.log('\n(dry run: nothing written)');
