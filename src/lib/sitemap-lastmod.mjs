// Build-time lookup of <lastmod> dates for blog post URLs in the sitemap.
//
// A post's date is `updatedAt`, falling back to `publishedAt`, the same rule
// BlogPostSeo.astro uses for the Article JSON-LD `dateModified`. Front matter
// is the source, not git history: site-wide edits (link fixes, formatting)
// would otherwise bump every page at once, and Google ignores lastmod on
// sites where it is not trustworthy.
//
// Pages with no entry here (tools, compare pages, the home page) get no
// <lastmod>, which is valid and better than a guessed date.
//
// Plain .mjs so astro.config.mjs can import it without a build step.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** URL prefix for each content locale folder under src/content/blog-posts/. */
export const LOCALE_PREFIX = {
  en: '',
  'zh-Hant': '/zh-hant',
  ja: '/ja',
  de: '/de',
  fr: '/fr',
  es: '/es',
  nl: '/nl',
};

/**
 * Read `updatedAt` (or else `publishedAt`) from a markdown file's front matter.
 * Returns an ISO string, or undefined when neither field holds a valid date.
 */
export function frontMatterLastmod(markdown) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown);
  if (!match) return undefined;
  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = /^(updatedAt|publishedAt):\s*['"]?([^'"#\s]+)['"]?\s*$/.exec(line);
    if (field) fields[field[1]] = field[2];
  }
  const raw = fields.updatedAt ?? fields.publishedAt;
  if (!raw) return undefined;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function postDates(localeDir) {
  const dates = new Map();
  if (!existsSync(localeDir)) return dates;
  for (const slug of readdirSync(localeDir)) {
    const file = join(localeDir, slug, 'index.md');
    if (!existsSync(file)) continue;
    const lastmod = frontMatterLastmod(readFileSync(file, 'utf8'));
    if (lastmod) dates.set(slug, lastmod);
  }
  return dates;
}

/**
 * Map every blog post URL to its lastmod date.
 *
 * zh-Hant falls back to the English entry when a post has no translation
 * (see "Routing / i18n" in CLAUDE.md), so /zh-hant/post/<slug>/ takes the
 * English date in that case. Other locales only serve posts they have files
 * for, so they get no fallback.
 *
 * @param {string} contentDir path to src/content/blog-posts
 * @param {string} site origin without a trailing slash, e.g. https://www.authgear.com
 * @returns {Map<string, string>} absolute URL (with trailing slash) -> ISO date
 */
export function blogPostLastmods(contentDir, site) {
  const urls = new Map();
  const english = postDates(join(contentDir, 'en'));

  for (const [locale, prefix] of Object.entries(LOCALE_PREFIX)) {
    const dates = locale === 'en' ? english : postDates(join(contentDir, locale));
    for (const [slug, lastmod] of dates) {
      urls.set(`${site}${prefix}/post/${slug}/`, lastmod);
    }
  }

  for (const [slug, lastmod] of english) {
    const url = `${site}${LOCALE_PREFIX['zh-Hant']}/post/${slug}/`;
    if (!urls.has(url)) urls.set(url, lastmod);
  }

  return urls;
}
