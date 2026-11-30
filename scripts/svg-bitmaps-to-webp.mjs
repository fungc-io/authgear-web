#!/usr/bin/env node
/**
 * One-shot conversion (kept as an audit trail; not run on build): rasterizes
 * the Figma-exported illustrations in `public/images/` that were SVG wrappers
 * around base64 PNG/JPEG bitmaps into WebP.
 *
 *   node scripts/svg-bitmaps-to-webp.mjs [name.svg ...]
 *
 *   CHROME_PATH=/path/to/chrome  optional; defaults to Playwright's Chromium.
 *
 * Why: these SVGs weighed 65–866 KB each (≈7.9 MB across 28 files) because
 * each embedded several base64 photos (avatars, screenshots), plus thousands
 * of path nodes for text outlines. The image CDN can't resize them, and
 * base64 compresses poorly. A WebP of the same artwork is 1.7–13× smaller
 * (5.9 MB → 1.0 MB across the 21 converted files).
 *
 * How:
 * - Rendered in headless Chromium as an `<img>` (the same way the site shows
 *   them), not with sharp/librsvg: several files use `<foreignObject>` with
 *   CSS `backdrop-filter` (Figma background blur), masks and filter chains,
 *   which librsvg drops or renders differently.
 * - Rendered at the SVG's intrinsic `width`/`height` × 2 (they are 2x art,
 *   shown at ≤ ~560 CSS px on desktop and full-width on mobile). The embedded
 *   bitmaps are small photos placed inside a vector composition, so the 2x
 *   size is driven by the vector text/UI, never by upscaling a single bitmap.
 * - Transparent background preserved (`omitBackground`). If every pixel ends
 *   up opaque the alpha channel is dropped before encoding.
 * - WebP quality 82, effort 6. Files with transparency use alphaQuality 75:
 *   most of their alpha is a soft glow/shadow halo, and lossless alpha made
 *   those files 10–20% bigger; measured error in the halo stays below one
 *   8-bit level.
 *
 * Only SVGs that are referenced from `src/` were converted; the references
 * were updated by hand in the same commit and the SVGs deleted, so to re-run
 * this, check the SVGs out from the parent of that commit first. Unreferenced
 * bitmap SVGs (everything_tools2x, features-securitythreat-defend-botdetection,
 * features-securitythreat-identityMFA-passwordstrength,
 * home_built-faster-with-authgear_user-trust) were left alone.
 *
 * Kept as SVG because the WebP came out *larger* (their weight is mostly
 * vector with a large soft-alpha glow, which WebP encodes poorly):
 *   features-mfa-options-magiclink.svg     125 KB → 191 KB WebP at 2x
 *   features-mfa-options-password.svg       83 KB → 179 KB WebP at 2x
 *   features-sociallogin-unolck-datacollection.svg 65 KB → 123 KB WebP at 2x
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const IMAGES_DIR = path.resolve(import.meta.dirname, '../public/images');
const SCALE = 2;
const QUALITY = 82;
const ALPHA_QUALITY = 75;

const DEFAULT_FILES = [
  'b2b_saas_granular-control-captcha.svg',
  'features-attackprotection-features-01-square.svg',
  'features-attackprotection-features-02-square.svg',
  'features-attackprotection-features-07-square.svg',
  'features-authentication-features-03-magiclinks.svg',
  'features-authentication-features-07-reauth.svg',
  'features-authentication-features-08-bot.svg',
  'features-authorization-content-audit.svg',
  'features-biometric-flow-authentication.svg',
  'features-mfa-whatis-mfa.svg',
  'features-passkeys-howtocreate-01-01.svg',
  'features-passkeys-howtocreate-03-01.svg',
  'features-passkeys-howtocreate-04-01.svg',
  'features-selfserve-setting-account.svg',
  'features-selfserve-setting-profile.svg',
  'features-selfserve-setting-sessions.svg',
  'features-sociallogin-unolck-trust.svg',
  'features-sso-why-authgear.svg',
  'features-usermanagement-features-account-recovery.svg',
  'features-usermanagement-features-userdirectory.svg',
  'solutions-wiam-discory-customer-stories.svg',
];

const files = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT_FILES;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});

for (const name of files) {
  const svgPath = path.join(IMAGES_DIR, name);
  const svg = fs.readFileSync(svgPath, 'utf8');
  const root = svg.match(/<svg[^>]*>/)[0];
  const width = Math.round(parseFloat(root.match(/\bwidth="([\d.]+)/)[1]));
  const height = Math.round(parseFloat(root.match(/\bheight="([\d.]+)/)[1]));

  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: SCALE });
  const page = await ctx.newPage();
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}img{display:block}</style>` +
      `<img src="${src}" width="${width}" height="${height}">`,
  );
  await page.waitForFunction(() => document.images[0].complete && document.images[0].naturalWidth > 0);
  await page.waitForTimeout(200);
  const png = await page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width, height } });
  await ctx.close();

  const { isOpaque } = await sharp(png).stats();
  let img = sharp(png);
  if (isOpaque) img = img.removeAlpha();
  const out = svgPath.replace(/\.svg$/, '.webp');
  await img.webp({ quality: QUALITY, alphaQuality: ALPHA_QUALITY, effort: 6 }).toFile(out);

  const before = fs.statSync(svgPath).size;
  const after = fs.statSync(out).size;
  console.log(
    `${name}\t${width}x${height} → ${width * SCALE}x${height * SCALE}\t${isOpaque ? 'opaque' : 'alpha'}\t` +
      `${(before / 1024).toFixed(0)} KB → ${(after / 1024).toFixed(0)} KB`,
  );
}

await browser.close();
