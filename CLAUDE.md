# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Architecture Overview

The **Authgear marketing website**, built with **Astro 6**. All content — blog posts, customer stories, login gallery, what's new, integrations — lives in the repo as markdown + JSON under `src/content/`. No external CMS.

```
authgear-web/
├── src/         # Astro 6 / React 19 islands / TypeScript site
├── public/      # Static assets served as-is
├── scripts/     # One-shot content-import scripts (audit trail)
├── tests/       # Playwright + Vitest suites
├── docs/        # Architecture and authoring docs
├── design/      # Design assets
└── skills/      # Repo-scoped Claude skills
```

### Page Model

1. **Static marketing pages** — Astro components under `src/pages/` and `src/components/pages/`.
2. **Content-collection pages** — blog posts, customer stories, login gallery, what's new items, and integrations live under `src/content/{collection}/` as markdown + JSON, validated with zod schemas in `src/content.config.ts`.
3. **Runtime code** — every page is prerendered; there is no request-time middleware. Legacy `/zh*` paths redirect via forced (`301!`) rules in `public/_redirects`. The sitemap is generated at build time by `@astrojs/sitemap` (`/sitemap-index.xml` + `/sitemap-0.xml`; `/sitemap.xml` is 301-aliased via `public/_redirects`). Contact form submissions go to Netlify Forms.

### Routing / i18n

- English is the default locale — served at unprefixed URLs (`/blog`, `/pricing`).
- Traditional Chinese uses `/zh-hant/...` prefix (URL is lowercase). Internal locale id is `zh-Hant` (BCP-47 mixed case) — that's what `src/content/{collection}/zh-Hant/`, `src/i18n/zh-Hant.json`, and the `locale` prop all use.
- Locale helpers live in `src/i18n/`; `localizedPath()` builds locale-aware URLs.
- For content collections, the `zh-Hant` entry falls back to the English entry by slug when a translation is missing.
- `ja`, `es`, `de`, `fr` are partial market-test locales: only the home page, `/pricing`, `/auth-toolkit`, `/schedule-demo` and `/tools/*` are translated (page-route slugs stay English: `/es/pricing`, never `/es/precios`), plus `/solutions/data-sovereignty` for `es`, `de` and `fr` only. The allowlist is `PARTIAL_LOCALES` / `isPartialLocalePath` / `PARTIAL_LOCALE_EXTRA_PATHS` in `src/lib/i18n.ts`; everything else links to and redirects (302, non-forced, `public/_redirects`) to the English page. A few blog posts are translated for `ja`, `de` and `fr` (`src/content/blog-posts/{ja,de,fr}/`, listed in `PARTIAL_LOCALE_POST_SLUGS`). **Blog slug rule:** a translation of an English post keeps the English slug, so hreflang pairs by swapping the prefix; a post written for one market with no English original takes a slug in its own language, because each targets that market's own search terms, and needs an entry in `TRANSLATION_SETS`. See "Partial locales" in `docs/ARCHITECTURE-ASTRO.md`.
- `nl` is a **blog-only** locale (`BLOG_ONLY_LOCALES` in `src/lib/i18n.ts`): it serves only `/nl/post/<slug>/` for the slugs in `PARTIAL_LOCALE_POST_SLUGS.nl`, with no home page, pricing or tools. Every other link from its pages goes to the English URL, the chrome stays English, `resolveLocale()` never picks it, and `/nl/*` falls back to English via the same 302 rule as the partial locales. Its posts are written for the Dutch market, so each also gets a single-locale `TRANSLATION_SETS` entry.

### URL preservation

- Blog posts: `/post/{slug}` is canonical. `/blog/{slug}` 301-redirects to `/post/{slug}`.
- Legacy `/zh/...`, `/zh-TW/...`, `/zh-Hant/...`, and `/zh-Hant-TW/...` paths redirect (301) to `/zh-hant/...` via forced rules in `public/_redirects`.

## Development Commands

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # → dist/ (static HTML, hashed assets, sitemap, _redirects)
npm run preview
```

## Environment Variables

None required for the contact form — submissions are handled by Netlify Forms (build-time detection via `public/__forms.html` stub; configure notifications in the Netlify dashboard).

## Authoring content

- **Blog posts**: `src/content/blog-posts/{locale}/{slug}/index.md`. See [`docs/blog-authoring.md`](docs/blog-authoring.md) for the full frontmatter reference, body conventions, FAQ handling, and SEO fields.
- **Set `updatedAt` whenever you change what a post says.** Any edit to a post's title, `metaTitle`, `metaDescription`, `h1`, body or FAQs sets `updatedAt` in its front matter to today's date (`YYYY-MM-DD`), in the same commit. That date is the page's JSON-LD `dateModified` and its `<lastmod>` in the sitemap (`src/lib/sitemap-lastmod.mjs`), which Google uses to decide what to recrawl.
  - Each locale's file has its own `updatedAt`: edit the date of the file you changed, not its translations.
  - Don't bump it for mechanical, site-wide edits (fixing link URLs or redirects, formatting, image renames, reordering front matter). Google stops trusting `<lastmod>` on sites whose dates move without real changes.
- **Customer stories**, **login gallery**, **what's new**, **integrations**: same pattern under `src/content/{collection}/`. Schemas in `src/content.config.ts`.
- **Images**: follow [`docs/images.md`](docs/images.md) for every image you add. Files in `public/images/` are sent to visitors byte for byte (no CDN resizing) and cached for a year, so:
  - WebP for photos, screenshots and soft-shadow art. Real-vector SVG for logos and icons. Never an SVG that wraps a base64 bitmap. PNG/JPG only for OG/social images and favicons.
  - Size the file to the largest CSS width it renders at × 2, checking tablet widths, where split rows go full width. Add `-p-800`/`-p-1080` variants with `srcset` + an accurate `sizes` for anything wider than ~800 px.
  - Always set `width`/`height`. Use `loading="lazy"` below the fold and inside hidden menus/tabs.
  - Give a changed file a new name rather than overwriting it.
- Initial data for each collection was pulled from the live Webflow CMS via `scripts/webflow-to-markdown-*.mjs` one-shot scripts. Those scripts remain as an audit trail; they are not run on every build.

## Docs

| Doc | Purpose |
|---|---|
| [`docs/ARCHITECTURE-ASTRO.md`](docs/ARCHITECTURE-ASTRO.md) | Full architecture overview — routing, rendering, SEO, i18n, deployment. Start here. |
| [`docs/blog-authoring.md`](docs/blog-authoring.md) | Authoring a new blog post — frontmatter schema, body conventions, FAQ handling, SEO fields. |
| [`docs/images.md`](docs/images.md) | Adding images — format per situation (WebP / SVG / PNG for OG), pixel sizing, `srcset` + `sizes`, lazy loading, cache-safe naming, encoding scripts. |
| [`docs/content-images.md`](docs/content-images.md) | Per-collection size limits for `src/content/` images and the `zh-Hant` symlink rule. |
| [`docs/tool-pages.md`](docs/tool-pages.md) | Adding or migrating a `/tools/<slug>` page — iframe-embedded vs self-hosted React island, CSS prefix-scoping script, Webflow collision resets, crypto-library guidance. |
| [`docs/plausible-tagging-plan.md`](docs/plausible-tagging-plan.md) | Inventory of custom Plausible events and the naming convention they follow. |
| [`docs/superpowers/specs/`](docs/superpowers/specs/) | Design specs for each Astro-migration slice (historical, useful when revisiting a migrated subsystem). |

## Deployment

Netlify (builds from `live`; every route is static — redirects live in `public/_redirects`). See the "Deployment" section in `docs/ARCHITECTURE-ASTRO.md`.

## Stale references

Treat any reference to Next.js, Strapi, `cms/`, `frontend/`, or `frontend-astro/` in docs or scripts as stale — these belonged to a retired stack. Update or remove them when you encounter them.
