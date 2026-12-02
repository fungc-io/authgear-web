# Authoring a Blog Post

Blog posts live in `src/content/blog-posts/{locale}/{slug}/`. Each post is a folder with an `index.md` plus any images it references.

## 1. Create the folder

```
src/content/blog-posts/en/my-post-slug/
├── index.md
├── cover.webp
└── figure-1.webp
```

- `{locale}` is `en` or `zh-Hant`. A handful of posts are also translated for the partial locales under `ja/`, `de/` and `fr/`, normally using the **same slug** as the English post; register each slug in `PARTIAL_LOCALE_POST_SLUGS` (`src/lib/i18n.ts`) so hreflang and the footer language switcher pick it up, and symlink `cover.webp` to the English one.

  A post written for specific markets with **no English original** (and therefore a different slug per language, one per market's search terms) also needs an entry in `TRANSLATION_SETS` in the same file, listing the full path per locale. That entry is what pairs the two slugs in hreflang and keeps English and Traditional Chinese from being advertised at URLs that would 404. Point one language's `cover.webp` at the other's with a symlink.
- `{slug}` is the URL slug — lowercase, hyphen-separated, no spaces or special characters. It determines the canonical URL: `/post/{slug}` (en) or `/zh-hant/post/{slug}` (zh-Hant). The on-disk locale folder uses the BCP-47 form `zh-Hant`; the URL prefix is lowercase `/zh-hant/`. (Legacy `/blog/{slug}` URLs 301-redirect to `/post/{slug}`.)
- Keep images alongside `index.md` so references are relative (`./cover.webp`).
- Before committing, run `npm run optimize-images` on new raster assets so they stay under the size limits in [`docs/content-images.md`](content-images.md). For `zh-Hant` posts that share the same images as `en`, use symlinks (see that doc) instead of duplicating files.

## 2. Write the frontmatter

Every field listed below is validated by zod on build. See `src/content/config.ts` for the authoritative schema.

```yaml
---
# Required
title: "Post Title — keep under 70 characters"
excerpt: "One-paragraph preview shown on /blog listings and in meta description fallbacks."
coverImage: ./cover.webp
publishedAt: 2026-04-22

# Recommended
metaTitle: "SEO title (≤60 chars). Falls back to `title` if omitted."
metaDescription: "SEO description (≤160 chars). Falls back to `excerpt`."
category: engineering           # must match a slug in src/content/blog-categories/
readTime: 8                     # minutes (integer, optional)
updatedAt: 2026-04-22           # last meaningful edit. Defaults to publishedAt. See "Updating a post" below.

# Optional
h1: "On-page H1 (if different from `title`)"
canonicalUrl: https://www.authgear.com/post/my-post-slug
featured: false
publishedAtOverride: 2025-11-01  # for backdated posts; listing order uses this first
draft: false                     # drafts do not build and are not in the sitemap

# Structured FAQ — emitted as FAQPage JSON-LD in addition to being in the body
faq:
  - q: "Is Authgear open source?"
    a: "Yes. The server is Apache 2.0 on GitHub."
  - q: "Can I self-host?"
    a: "Yes — see the deployment docs."
---
```

### Updating a post

When you change what a published post says (its title, `metaTitle`, `metaDescription`, `h1`, body or FAQs), set `updatedAt` to today's date in the same commit. It becomes the page's JSON-LD `dateModified` and its `<lastmod>` in the sitemap, which tells Google the page changed and should be recrawled.

- Change only the date of the file you edited. A translation keeps its own `updatedAt`.
- Leave it alone for mechanical edits across many posts: fixing link URLs, formatting, image renames. Google ignores `<lastmod>` on sites whose dates change without real content changes.

## 3. Write the body

Body is standard Markdown. A few conventions:

### Headings

- Start at `##`. The page title renders as `<h1>` — using `#` in the body creates a duplicate h1.
- Nest normally: `##` → section, `###` → subsection.

### Images

Use Markdown syntax; Astro's image pipeline optimizes (WebP + responsive srcsets) automatically:

```md
![alt text](./figure-1.webp)
```

### Code blocks

Use fenced code with a language hint. These render with the site's syntax styling:

````md
```typescript
import { createClient } from "@supabase/ssr";
```
````

### Tables

Markdown tables work. For the wider styled table seen in migrated posts, use the raw HTML wrapper — the design system already styles `.ag-table-wrap` / `.ag-table`:

```html
<div class="ag-table-wrap">
  <table class="ag-table">
    <thead>
      <tr><th>Feature</th><th>Option A</th><th>Option B</th></tr>
    </thead>
    <tbody>
      <tr><td>Passkeys</td><td>✓</td><td>—</td></tr>
    </tbody>
  </table>
</div>
```

### Internal links

Link to other posts using the canonical `/post/{slug}` path. Legacy `/blog/*` URLs 301-redirect to `/post/*`, so they work, but linking directly to the canonical URL avoids a hop.

Example:

```md
See our [JWT guide](/post/nextjs-jwt-authentication) for context.
```

### Calls to action

Don't add new inline signup CTAs (`plausible-event-location--post-inline`) to posts. Measured in September 2026, they fired once across the whole site, while the tool widget and popup produced almost all signup clicks. The existing ones can stay. End a post with a related-reading line instead, which also helps the linked posts rank.

### FAQ section

If you want an on-page FAQ:

```md
## Frequently Asked Questions

### Is Authgear open source?

Yes — the server is Apache 2.0 on GitHub.

### Can I self-host?

Yes, see the deployment docs.
```

The corresponding `faq: [{q, a}, …]` frontmatter drives the FAQPage JSON-LD. Keep them in sync (or omit the in-body section and let the JSON-LD alone handle it).

## 4. Translations

Traditional Chinese posts go in `src/content/blog-posts/zh-Hant/{slug}/` using the **same slug** as the en post. Copy the frontmatter + body and translate. Missing zh-Hant posts fall back to the en version automatically.

## 5. Preview + ship

```bash
npm run dev
```

Open <http://localhost:4321/blog>. The post appears on:

- `/blog` (paginated listing)
- `/post/{slug}` (canonical detail page with SEO tags + JSON-LD; `/blog/{slug}` 301-redirects here)
- `/post-category/{category-slug}` if the category is set
- `/sitemap.xml`

Commit the folder (markdown + images) in one PR. Image optimization happens at build, so raw sources live in the repo.

## 6. Categories

Categories live as JSON in `src/content/blog-categories/{slug}.json`:

```json
{
  "name": "Engineering",
  "slug": "engineering",
  "description": "Deep-dives on auth architecture, SDKs, and protocols."
}
```

To add a new category: create the JSON file first, then reference its `slug` in post frontmatter.

## 7. SEO cheat sheet

The `BlogPostSeo.astro` component on every detail page emits:

- `<title>` and `<meta name="description">`
- `<link rel="canonical">` (uses `canonicalUrl` or falls back to the page URL)
- OpenGraph: `og:type=article`, title, description, image, url, site name, `article:published_time`, `article:modified_time`, `article:section`
- Twitter: `summary_large_image` card
- JSON-LD `Article` schema with `datePublished`, `dateModified`, author + publisher (Authgear)
- JSON-LD `FAQPage` schema when `faq` is set

To verify locally: build, view page source, confirm the `<script type="application/ld+json">` blocks render your expected data.
