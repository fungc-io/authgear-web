import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { blogPostLastmods, frontMatterLastmod } from './sitemap-lastmod.mjs';

const md = (front: string, body = 'Body text.\npublishedAt: 1999-01-01') => `---\n${front}\n---\n\n${body}\n`;

describe('frontMatterLastmod', () => {
  it('prefers updatedAt over publishedAt', () => {
    expect(frontMatterLastmod(md('publishedAt: 2026-10-23\nupdatedAt: 2026-12-01'))).toBe('2026-12-01T00:00:00.000Z');
  });

  it('falls back to publishedAt', () => {
    expect(frontMatterLastmod(md('title: "X"\npublishedAt: 2026-10-23'))).toBe('2026-10-23T00:00:00.000Z');
  });

  it('reads full timestamps and quoted values', () => {
    expect(frontMatterLastmod(md("updatedAt: '2026-02-12T02:33:17.663Z'"))).toBe('2026-02-12T02:33:17.663Z');
  });

  it('ignores dates in the body and returns undefined without front matter dates', () => {
    expect(frontMatterLastmod(md('title: "No dates"'))).toBeUndefined();
    expect(frontMatterLastmod('No front matter at all')).toBeUndefined();
  });

  it('returns undefined for an invalid date', () => {
    expect(frontMatterLastmod(md('publishedAt: not-a-date'))).toBeUndefined();
  });
});

describe('blogPostLastmods', () => {
  let dir: string;
  const write = (locale: string, slug: string, front: string) => {
    mkdirSync(join(dir, locale, slug), { recursive: true });
    writeFileSync(join(dir, locale, slug, 'index.md'), md(front));
  };

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'sitemap-lastmod-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('maps English, translated and market-only posts to their own dates', () => {
    write('en', 'keycloak-vs-okta', 'publishedAt: 2026-10-23\nupdatedAt: 2026-12-01');
    write('zh-Hant', 'keycloak-vs-okta', 'publishedAt: 2026-10-23\nupdatedAt: 2026-11-01');
    write('nl', 'digitale-soevereiniteit-inloggen', 'publishedAt: 2026-10-23');
    const urls = blogPostLastmods(dir, 'https://www.authgear.com');

    expect(urls.get('https://www.authgear.com/post/keycloak-vs-okta/')).toBe('2026-12-01T00:00:00.000Z');
    expect(urls.get('https://www.authgear.com/zh-hant/post/keycloak-vs-okta/')).toBe('2026-11-01T00:00:00.000Z');
    expect(urls.get('https://www.authgear.com/nl/post/digitale-soevereiniteit-inloggen/')).toBe('2026-10-23T00:00:00.000Z');
  });

  it('gives untranslated zh-Hant posts the English date, but not other locales', () => {
    write('en', 'keycloak-pricing', 'publishedAt: 2026-10-23\nupdatedAt: 2026-12-01');
    const urls = blogPostLastmods(dir, 'https://www.authgear.com');

    expect(urls.get('https://www.authgear.com/zh-hant/post/keycloak-pricing/')).toBe('2026-12-01T00:00:00.000Z');
    expect(urls.has('https://www.authgear.com/ja/post/keycloak-pricing/')).toBe(false);
  });
});
