#!/usr/bin/env node
/**
 * One-shot: remove dead rules from the Webflow-exported stylesheets.
 *
 *   public/css/authgear-new.webflow.css
 *   public/css/webflow.css
 *
 * Both files are loaded render-blocking on every page (BaseLayout.astro), and
 * most of what Webflow exported targets classes the Astro site no longer uses.
 * This script drops every selector that requires a class that appears nowhere
 * in the site, and keeps everything else untouched.
 *
 * How to rerun (e.g. after removing more Webflow markup):
 *
 *   npm run build                           # analyse the current output
 *   node scripts/purge-webflow-css.mjs      # rewrites the two CSS files in place
 *   node scripts/purge-webflow-css.mjs --dry-run   # report only
 *
 * then rebuild and check the pages visually before committing. Rerunning on
 * an already-purged file is safe (it only removes more if more is unused).
 *
 * What counts as "used" (deliberately over-inclusive):
 *   - every identifier-like token ([A-Za-z0-9_-]+) found in dist/**\/*.html,
 *     dist/**\/*.js (all bundles, including client-only islands), and in
 *     src/** and public/** source files other than CSS (.astro, .ts, .tsx,
 *     .js, .mjs, .md, .mdx, .json, .html ...). A bare word in a string,
 *     comment or prose is enough to keep a class.
 *   - any class starting with a prefix that is built dynamically in source,
 *     e.g. `logo-${variant}` or 'tab-' + i (prefix "logo-", "tab-").
 *   - the SAFELIST below: Webflow runtime state classes, toggled by scripts
 *     rather than written in markup.
 *
 * Rule handling (postcss):
 *   - a style rule is split into its comma-separated selectors; a selector is
 *     dropped only if it contains a class (outside :not()/:is()/:where()/
 *     :has() arguments) that is not used. The rule is removed only when all
 *     of its selectors are dropped.
 *   - element/attribute/universal/:root selectors have no class, so they are
 *     always kept.
 *   - @font-face, @keyframes and every other at-rule except @media/@supports
 *     are kept as-is. @media/@supports blocks are filtered recursively and
 *     removed only when empty.
 *   - declarations (including url(...) values) are never rewritten.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DRY_RUN = process.argv.includes('--dry-run');

const TARGETS = ['public/css/authgear-new.webflow.css', 'public/css/webflow.css'];

// Webflow runtime state classes: added by scripts (ours or Webflow's), so they
// may never appear literally next to the element they style.
const SAFELIST = [
  /^w--/, // w--open, w--current, w--tab-active, w--nav-link-open, w--redirected-checked ...
  /^w-mod-/, // w-mod-js, w-mod-touch, w-mod-ix (set on <html>)
  /active/, // w-active, w-tab-active, is-active, active ...
  /^w-condition-invisible$/,
  /^w-hidden-/, // responsive visibility helpers
  /^w-(nav-overlay|nav-button|nav-menu|nav-link|nav-brand|nav)$/,
  /^w-(dropdown|dropdown-toggle|dropdown-list|dropdown-link|dropdown-btn|dropdown-toggle)$/,
  /^w-(slider|slide|slider-mask|slider-nav|slider-dot|slider-arrow-left|slider-arrow-right)$/,
  /^w-(tab-content|tab-pane|tab-link|tab-menu|tabs)$/,
  /^w-(form-done|form-fail)$/,
  /^w-(lightbox|lightbox-backdrop)/,
];

function walk(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (ent.name === 'node_modules' || ent.name === '.git') continue;
      walk(p, exts, out);
    } else if (exts.some((e) => ent.name.endsWith(e))) {
      out.push(p);
    }
  }
  return out;
}

function collectUsage() {
  const dist = path.join(ROOT, 'dist');
  if (!fs.existsSync(path.join(dist, 'index.html'))) {
    console.error('dist/ is missing — run `npm run build` first.');
    process.exit(1);
  }
  const files = [
    ...walk(dist, ['.html', '.js', '.mjs']),
    ...walk(path.join(ROOT, 'src'), [
      '.astro', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.md', '.mdx', '.json', '.html', '.svg', '.yaml', '.yml',
    ]),
    ...walk(path.join(ROOT, 'public'), ['.html', '.js', '.json', '.svg']),
  ];
  const tokens = new Set();
  const prefixes = new Set();
  const tokenRe = /[A-Za-z0-9_-]+/g;
  // `foo-${x}`  and  'foo-' + x  /  "foo-" + x
  const prefixRes = [/([A-Za-z_][A-Za-z0-9_-]*-)\$\{/g, /['"]([A-Za-z_][A-Za-z0-9_-]*-)['"]\s*\+/g];
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    for (const m of text.matchAll(tokenRe)) tokens.add(m[0]);
    for (const re of prefixRes) for (const m of text.matchAll(re)) prefixes.add(m[1]);
  }
  return { tokens, prefixes: [...prefixes], fileCount: files.length };
}

// Split on top-level commas only (commas inside parens belong to the pseudo).
function splitSelectors(sel) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of sel) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

// Classes a selector *requires* to match. Arguments of functional pseudos
// (:not(.x), :is(.x), ...) are ignored — conservative, never drops on them.
function requiredClasses(sel) {
  let s = sel.replace(/\[[^\]]*\]/g, ''); // attribute selectors
  let prev;
  do {
    prev = s;
    s = s.replace(/\([^()]*\)/g, '');
  } while (s !== prev);
  return [...s.matchAll(/\.(-?[_a-zA-Z][_a-zA-Z0-9-]*)/g)].map((m) => m[1]);
}

function purgeFile(rel, usage) {
  const file = path.join(ROOT, rel);
  const css = fs.readFileSync(file, 'utf8');
  const root = postcss.parse(css, { from: file });
  const isUsed = (cls) =>
    usage.tokens.has(cls) || SAFELIST.some((re) => re.test(cls)) || usage.prefixes.some((p) => cls.startsWith(p));

  const removed = new Set();
  let rulesRemoved = 0;
  let selectorsRemoved = 0;

  root.walkRules((rule) => {
    // Keep keyframe steps (from/to/50%) — parent @keyframes is kept whole.
    if (rule.parent?.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return;
    const sels = splitSelectors(rule.selector);
    const kept = sels.filter((s) => {
      const missing = requiredClasses(s).filter((c) => !isUsed(c));
      missing.forEach((c) => removed.add(c));
      return missing.length === 0;
    });
    if (kept.length === sels.length) return;
    selectorsRemoved += sels.length - kept.length;
    if (kept.length === 0) {
      rule.remove();
      rulesRemoved++;
    } else {
      // Preserve original formatting of each kept selector.
      rule.selector = kept.map((s, i) => (i === 0 ? s.trim() : s.replace(/^\s*/, '\n'))).join(',');
    }
  });

  // Drop @media/@supports blocks emptied above.
  let changed = true;
  while (changed) {
    changed = false;
    root.walkAtRules((at) => {
      if (/^(media|supports)$/i.test(at.name) && (!at.nodes || at.nodes.length === 0)) {
        at.remove();
        changed = true;
      }
    });
  }

  const out = root.toString();
  console.log(
    `${rel}: ${css.length} -> ${out.length} bytes ` +
      `(${rulesRemoved} rules, ${selectorsRemoved} selectors, ${removed.size} unused classes removed)`,
  );
  if (!DRY_RUN) fs.writeFileSync(file, out);
  return [...removed].sort();
}

const usage = collectUsage();
console.log(`scanned ${usage.fileCount} files, ${usage.tokens.size} tokens, dynamic prefixes: ${usage.prefixes.join(' ')}`);
for (const t of TARGETS) {
  const removed = purgeFile(t, usage);
  if (process.argv.includes('--verbose')) console.log(removed.join('\n'));
}
