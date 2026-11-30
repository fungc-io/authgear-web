# Architecture (Astro)

Source of truth for how the Authgear marketing website is built today.

## Stack

**Frontend**
- Astro 6 — fully prerendered; deployed via `@astrojs/netlify`
- React 19 — used only for interactive islands
- TypeScript
- Tailwind CSS v4 via `@tailwindcss/vite`
- Shiki (bundled by Astro) for markdown code-block syntax highlighting (`github-light` theme)

**Content**
- Astro Content Collections under `src/content/` — markdown (`content` type) for long-form, JSON (`data` type) for taxonomies
- zod schemas in `src/content/config.ts` validate every entry at build time
- `astro:assets` optimises images referenced from frontmatter and markdown

**Infrastructure**
- Netlify — builds from `live`. Every page is prerendered to static HTML; no code runs at request time. Legacy locale paths redirect via forced (`301!`) rules in `public/_redirects`. Contact form submissions go to Netlify Forms.

No external CMS. No rebuild-on-publish webhook. Editing = editing markdown + image files in the repo; changes ship through git.

## Directory layout

```
authgear-web/
├── src/
│   ├── pages/                                 # File-based routing
│   │   ├── index.astro                        # Home (en)
│   │   ├── pricing.astro, about.astro, …      # Static marketing pages (prerender = true)
│   │   ├── terms.astro, policy.astro, …       # Legal pages (shared LegalPageLayout)
│   │   ├── blog/
│   │   │   ├── [...page].astro                # Paginated index (/blog, /blog/2, …)
│   │   │   └── [slug].astro                   # 301 → /post/{slug}
│   │   ├── post/[slug].astro                  # Blog post detail (canonical URL)
│   │   ├── post-category/[slug]/[...page].astro
│   │   ├── customer-stories/
│   │   │   ├── index.astro
│   │   │   └── [slug].astro
│   │   ├── login-gallery/[index|slug].astro
│   │   ├── whats-new/[index|slug].astro
│   │   ├── integrations/[index|slug].astro
│   │   └── zh-hant/                           # Mirrored tree for Traditional Chinese (URL prefix; locale id in code is `zh-Hant`)
│   ├── content/                               # Content collections (markdown + JSON)
│   │   ├── config.ts                          # zod schemas
│   │   ├── blog-posts/{en,zh-Hant}/{slug}/    # index.md + cover + inline figures
│   │   ├── blog-categories/{slug}.json
│   │   ├── customer-stories/{en,zh-Hant}/{slug}/
│   │   ├── login-gallery/{en,zh-Hant}/{slug}/ # main + web 1-4 + mobile 1-4 images
│   │   ├── whats-new/{en,zh-Hant}/{slug}/
│   │   ├── integrations/{en,zh-Hant}/{slug}/  # icon + frontmatter
│   │   └── integration-categories/{slug}.json
│   ├── components/
│   │   ├── nav/                               # SiteNav.astro, SiteFooter.astro
│   │   ├── pages/                             # One .astro per marketing page body
│   │   ├── blog/                              # BlogCard, BlogHero, BlogPostSeo, BlogSidebar, …
│   │   ├── customer-story/                    # CustomerStorySidebar.astro
│   │   ├── login-gallery/                     # LoginGallerySidebar.astro
│   │   ├── legal/                             # LegalPageLayout.astro
│   │   └── islands/                           # React components that need hydration
│   │       ├── ContactForm.tsx
│   │       ├── PricingPageClient.tsx
│   │       ├── sms-calculator/SmsCostCalculator.tsx
│   │       ├── login-gallery/LoginGalleryCarousel.tsx
│   │       └── …
│   ├── layouts/BaseLayout.astro               # <html>, <head>, nav + footer, analytics, `<slot name="head" />`
│   ├── lib/                                   # Shared helpers
│   │   ├── i18n.ts                            # localizedPath, resolveLocale, localeToHtmlLang
│   │   ├── navigation-data.ts
│   │   ├── pricing/, compare/, features/, tools/
│   │   └── plausible.ts                       # Event tagging helpers
│   ├── i18n/{en,zh-Hant,ja,es,de}.json        # Flat message dictionaries, t(locale, key) helper
│   └── styles/
│       ├── global.css                         # Tailwind entry + imports authgear-design-system.css
│       └── authgear-design-system.css
├── public/                                    # Static assets (images, favicons)
├── scripts/                                   # One-shot migration + repair scripts
│   ├── webflow-to-markdown-blog-posts.mjs
│   ├── webflow-to-markdown-customer-stories.mjs
│   ├── webflow-to-markdown-login-gallery.mjs
│   ├── webflow-to-markdown-whats-new.mjs
│   ├── webflow-to-markdown-integrations.mjs
│   └── fix-blog-*.mjs                         # Historical repair scripts
├── astro.config.mjs
├── tsconfig.json
└── package.json
```

## Rendering model

| Category | Route behaviour |
|---|---|
| Static marketing pages (home, features, solutions, pricing, legal, tools) | `export const prerender = true` — fully built at `npm run build` |
| Content-collection routes (blog, customer stories, login gallery, what's new, integrations) | `export const prerender = true` — each detail page built from its markdown entry via `getStaticPaths` |
| Sitemap (`/sitemap-index.xml`, `/sitemap-0.xml`; `/sitemap.xml` 301-aliased) | Generated at build time by the `@astrojs/sitemap` integration |
| Legacy redirects (`/post/{slug}`, `/blog/{slug}`, `/zh/*`, `/zh-TW/*`, `/zh-Hant/*`, `/zh-Hant-TW/*`, `/post-category/*`, etc.) | A mix of prerendered `Astro.redirect(..., 301)` stubs and rules in `public/_redirects` |

Every page is static. Nothing runs at request time — redirects and cache headers are declarative (`public/_redirects`, `netlify.toml`).

## Content collections

All CMS data lives in the repo as local files. Each collection has a zod schema in `src/content/config.ts`.

### `blog-posts` (content, markdown)

- `src/content/blog-posts/{locale}/{slug}/index.md`
- Fields: `title`, `h1?`, `excerpt`, `coverImage`, `category?`, `featured`, `readTime?`, `metaTitle?`, `metaDescription?`, `canonicalUrl?`, `publishedAt`, `updatedAt?`, `publishedAtOverride?`, `draft`, `faq?: [{q,a}]`
- Author fields intentionally dropped.
- FAQ extracted from body markdown at migration time and emitted as FAQPage JSON-LD via `BlogPostSeo.astro`.
- Legacy `/blog/{slug}` URLs emit a 301 to `/post/{slug}` (canonical URL matches live Webflow).

### `blog-categories` (data, JSON)

- `src/content/blog-categories/{slug}.json`
- Fields: `name`, `slug`, `description?`

### `customer-stories` (content, markdown)

- Fields: `title`, `excerpt`, `companyIndustry?`, `companyLocation?`, `companyLogo?`, `coverImage`, `thumbnail`, `loginMethods[]`, `technicalDetails[]`, `metrics[] (max 3)`, `publishedAt`, `order?`
- Pure Astro detail page, pure Astro sidebar (no React).

### `login-gallery` (content, markdown)

- Fields: `title`, `industry`, `mainImage`, `webSlides (max 4)`, `mobileSlides (max 4)`, `loginMethods[]`, `socialLogins[]`, `technicalDetails[]`, `featured`, `draft`, `order?`, `publishedAt`
- Detail page uses `LoginGalleryCarousel` React island (platform switcher + swipe) — `getImage()` converts optimized images into URL strings for the island.

### `whats-new` (content, markdown)

- Fields: `title`, `excerpt`, `coverImage`, `publishedAt`, `canonicalUrl?`, `draft`
- Detail page renders body markdown with inline figure images.

### `integrations` + `integration-categories` (content + data)

- Integration: `name`, `excerpt`, `icon`, `website (url)`, `category?`, `publishedAt?`
- Category (JSON): `name`, `slug`. Used only as the category label on integration pages; there are no category listing pages (`/integration-category/*` redirects to `/integrations/`).
- Detail page has an external CTA button + a "More integrations" related grid.

## Migration scripts

`scripts/webflow-to-markdown-*.mjs` — one-shot converters that bootstrapped each collection from the Webflow CMS (pulled via the Webflow MCP tool). They are **not run at build time**; they sit in the repo as audit trail and to make re-migrations reproducible if the source CMS changes. Each script loads an MCP JSON bundle, downloads referenced images, converts Webflow RichText HTML to markdown (preserving tables as `<div class="ag-table-wrap">` blocks), rewrites absolute `https://www.authgear.com/*` links to site-relative paths, and writes `src/content/{collection}/{locale}/{slug}/index.md` plus its images.

`scripts/fix-blog-*.mjs` — historical one-shot repair scripts kept for reproducibility. The main migration script has since been patched to produce clean output on re-run, so these should not be needed again.

## SEO

- `BaseLayout.astro` exposes `<slot name="head" />` for per-page `<head>` injection.
- `BlogPostSeo.astro` emits per-post:
  - `<title>` (from `metaTitle ?? title`), `<meta name="description">`
  - `<link rel="canonical">` (from `canonicalUrl` or page URL)
  - OG + Twitter card meta
  - Article JSON-LD (`@type: Article`, `headline`, `datePublished`, `dateModified`, author + publisher set to the Authgear organization, `image`, `mainEntityOfPage`)
  - FAQPage JSON-LD when `faq[]` is set
- The `@astrojs/sitemap` integration (configured in `astro.config.mjs`) emits `sitemap-index.xml` + `sitemap-0.xml` at build time; `/sitemap.xml` is 301-aliased to `/sitemap-index.xml` via `public/_redirects`. The integration's `filter` drops internal `/en/*` routes so canonical English paths (unprefixed) are the ones indexed.
- `astro.config.mjs` sets `site: 'https://www.authgear.com'` so canonical + OG URLs render absolute.

## URL preservation

The site's public URLs are stable across the Webflow → Astro transition:

- `/blog` — paginated index (live Webflow shape preserved)
- `/post/{slug}` — canonical blog post detail (live Webflow shape preserved)
- `/blog/{slug}` → 301 to `/post/{slug}`
- `/post-category/{slug}` — category pages
- `/customer-stories`, `/customer-stories/{slug}`
- `/login-gallery`, `/login-gallery/{slug}`
- `/whats-new`, `/whats-new/{slug}`
- `/integrations`, `/integrations/{slug}`
- `/terms`, `/policy`, `/data-privacy`, `/security`, `/sla`, `/terms-of-enterprise-license`
- `/zh-hant/*` mirrors for Traditional Chinese (locale id `zh-Hant` in code)
- `/ja/*`, `/es/*`, `/de/*`, `/fr/*` partial mirrors (home, `/pricing`, `/auth-toolkit`, `/schedule-demo`, `/tools/*`; plus a few `/ja/post/*`, `/de/post/*` and `/fr/post/*`, and `/solutions/data-sovereignty` for es, de, fr) for the market-test locales

Legacy `/zh/*`, `/zh-TW/*`, `/zh-Hant/*`, and `/zh-Hant-TW/*` redirect (301) to `/zh-hant/*` via forced (`301!`) rules in `public/_redirects`.

## i18n

- English: unprefixed URLs (`/blog`, `/pricing`)
- Traditional Chinese: `/zh-hant/*` (locale id `zh-Hant` in code)
- `src/pages/zh-hant/` mirrors the top-level tree. Most route files are thin wrappers that pass `locale="zh-Hant"` into a shared `.astro` component body.
- Messages: flat JSON in `src/i18n/{en,zh-Hant}.json`, accessed via `t(locale, 'Namespace.key')`.
- Legal pages render English content in both locales by user direction.
- Content-collection routes prefer the `zh-Hant/{slug}` entry and fall back to the `en/{slug}` entry when a translation is missing.

### Partial locales (Japanese, Spanish, German, French)

`ja`, `es`, `de` and `fr` are market-test locales with only a handful of translated pages: the home page, `/pricing`, `/auth-toolkit`, `/schedule-demo` and every `/tools/*` page (Japanese, German and French also have a few translated blog posts under `/ja/post/*`, `/de/post/*` and `/fr/post/*`, listed per locale in `PARTIAL_LOCALE_POST_SLUGS`). URL slugs stay English (`/es/pricing`, never `/es/precios`).

- The allowlist lives in `src/lib/i18n.ts` (`PARTIAL_LOCALES`, `isPartialLocalePath`). `localizedPath()` returns the unprefixed English path for anything outside it, so translated pages never link into a non-existent prefixed page.
- `hasLocalizedPage()` / `localesWithPage()` drive the footer language switcher and the `hreflang` set in `BaseLayout.astro`: a partial locale is only advertised on paths where its page really exists, and untranslated pages keep their `en` + `zh-Hant` set. A few pages have no zh-Hant twin (`NO_ZH_HANT_PATHS` in `src/lib/i18n.ts`: `/dpa`, `/sub-processors`, `/compare/keycloak-alternative`); zh-Hant links to and advertises the unprefixed English URL. `PARTIAL_LOCALE_EXTRA_PATHS` lists paths translated for some partial locales only (`/solutions/data-sovereignty` for `es`, `de` and `fr`; `/compare/keycloak-alternative` for `es`, `de` and `fr`; never `ja`).
- **Market-specific pages** (`TRANSLATION_SETS` in `src/lib/i18n.ts`) are the one exception to "one locale-neutral path, many prefixes". A page written for particular markets with no English original — currently the CLOUD Act explainer, in German and French — carries a different slug per language, because each targets its own search terms. The entry lists the full path per locale, so `localeAlternates()` can pair slugs that differ, `hasLocalizedPage()` returns false for every locale outside the set (English included), and `BaseLayout.astro` omits `x-default` because there is no English page to point it at. Everything else keeps sharing one path.
- As a safety net, non-forced `302` rules in `public/_redirects` send any other `/ja/*`, `/es/*`, `/de/*`, `/fr/*` URL to the English page (real files still win over the redirect).
- Messages: `src/i18n/{ja,es,de,fr}.json` carry only the translated namespaces (`Navigation`, `Seo`, `Home`, `Pricing`, `AuthToolkit`, `ScheduleDemo`, and `DataSovereignty` for es/de/fr); `t()` falls back to English for the rest. Tool strings live in `src/lib/tools/messages/{locale}/` and pricing copy in `src/lib/pricing/copy-{locale}.ts`. The nav dropdown and footer label maps in `src/lib/navigation-data.ts` carry `ja`/`es`/`de`/`fr` entries too, so the site chrome is fully localized even where a link lands on an English page.
- The translations were machine-drafted for the market test. The de, es and fr copy shipped up to September 2026 has since been reviewed by a native speaker; the ja copy has not. New copy needs the same review before it ships.

#### Blog-only locale (Dutch)

`nl` has blog posts and nothing else: no home page, `/pricing`, tools or `nl.json` bundle. It is listed in `BLOG_ONLY_LOCALES` in `src/lib/i18n.ts`, not `PARTIAL_LOCALES`, because a partial locale is assumed to have the home page, pricing and tools.

- Posts live in `src/content/blog-posts/nl/`, are served by `src/pages/nl/post/[slug].astro` and are listed in `PARTIAL_LOCALE_POST_SLUGS.nl`. They are written for the Dutch market with Dutch slugs, so each also has its own single-locale `TRANSLATION_SETS` entry: hreflang and the footer switcher offer only that page, with no `x-default`.
- `hasLocalizedPage('nl', …)` is true only for those posts, so `localizedPath()` sends every nav, footer and CTA link to the English URL, and the chrome renders in English (`t()` falls back). `<html lang="nl">` and `og:locale` `nl_NL` still apply.
- `resolveLocale()` never returns `nl`, so Dutch browsers keep getting English, and a non-forced `/nl/* → /:splat 302` rule in `public/_redirects` catches any other `/nl/` URL.
- Like the de/fr market posts, Dutch posts stay out of the English `/blog` and category listings but are in the sitemap.

## Interactivity (islands)

Only these components hydrate. Everything else is zero-JS.

| Island | Directive | Why |
|---|---|---|
| `ContactForm` | `client:load` | intl-tel-input, form submit handling |
| `PricingPageClient` | `client:load` | Monthly/annual toggle + full comparison modal |
| `SmsCostCalculator` | `client:visible` | Interactive calculator |
| `LoginGalleryCarousel` | `client:load` | Platform switcher + swipe |
| `MfaOptionsTabs` | `client:load` | Tab state |
| `LogoMarquee` | `client:idle` | CSS-driven; JS only for pause-on-hover |
| Tools (JWT debugger, SSL checker, UUIDv7, etc.) | `client:load` | Form-driven utilities |
| Plausible event wrappers | `client:load` | Event tagging on click |

Rule: if a component only reads props and renders, it's `.astro`. If it holds state or binds events, it's a `.tsx` island.

## Navigation & footer

`SiteNav.astro` and `SiteFooter.astro` consume `src/lib/navigation-data.ts` and render real Astro markup (no `dangerouslySetInnerHTML`, no hydration for the primary nav). Link labels support multi-locale via `link.label[locale] ?? link.label.en`. Analytics scripts live in `BaseLayout.astro`'s `<head>` / body slots.

## API routes

None. The contact form posts directly to Netlify Forms (build-time form detection via the `public/__forms.html` stub). The sitemap is a pair of static XML files generated by `@astrojs/sitemap` at build time.

## Middleware

None. `src/middleware.ts` was removed when the legacy locale redirects (`/zh-Hant-TW/*`, `/zh-Hant/*`, `/zh-TW/*`, `/zh/*` → `/zh-hant/*`) became forced (`301!`) static rules in `public/_redirects` — nothing runs at request time anymore.

## Caching & revalidation

- Content is prerendered at build time, so "revalidation" = redeploy (which happens on every push to `live`). No rebuild-on-publish webhook because there is no external CMS.
- Assets: long-cache via Astro's content-hashed output (`_astro/*.[hash].{js,css,webp}`).
- All HTML and the sitemap are static; Netlify's CDN serves them directly. Legacy `/zh*` prefixes are handled by forced redirect rules at the CDN edge — no function invocations.

## Authoring

See `docs/blog-authoring.md` for the full blog-post authoring guide (folder layout, frontmatter fields, body conventions, FAQ, SEO).

Other collections follow the same pattern — create a new folder under `src/content/{collection}/{locale}/{slug}/`, add `index.md` with the zod-validated frontmatter, commit, ship.

## Environment variables

None. Contact form notifications are configured in the Netlify dashboard (Site settings → Forms). No `STRAPI_URL`, `STRAPI_API_TOKEN`, `PUBLIC_STRAPI_URL`, or `CONTACT_WEBHOOK_URL`.

## Dev commands

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # → dist/ (static HTML, hashed assets, sitemap, _redirects)
npm run preview
```

## Deployment

Netlify. The site is wired up to build from `live`; the `@astrojs/netlify` adapter emits the prerendered HTML and the sitemap XML. Contact form submissions are handled by Netlify Forms (build-time detection via `public/__forms.html`; configure notifications in the Netlify dashboard). Releases happen by fast-forwarding `live` to a tested commit on `main`. Configuration lives in `netlify.toml`:

```toml
[build]
  command = "npm run build"
  publish = "dist"

[build.environment]
  NODE_VERSION = "20"
```

No build-time secrets are required today. If any are added later, set them via the Netlify UI (Site settings → Environment variables).

## Decisions

1. **Content in the repo over an external CMS.** All CMS collections migrated to local markdown — smaller surface area, typed schemas, no runtime CMS dependency, no revalidation infrastructure.
2. **Webflow remains the authoring mirror for the historical data** (pulled once via the MCP one-shot scripts). Future edits happen in the repo.
3. **URL parity with the live Webflow site was treated as a hard constraint** — every indexed URL still resolves (via canonical routing or 301 redirects) to preserve SEO.
4. **Author metadata dropped** from blog posts per user direction. The Authgear organization is the author + publisher in Article JSON-LD.
5. **Shiki `github-light`** over the default dark theme — matches the live site's code-block styling.

## Open questions

1. **CDN layer**: Netlify's edge serves static HTML and hashed assets globally. If we ever need finer control (custom WAF rules, more aggressive locale-redirect logic at the edge), Cloudflare in front is the natural next step.
2. **Fonts**: IBM Plex Sans, Inter and IBM Plex Mono (WhatsApp OTP pricing page only) are self-hosted under `public/fonts/<family>-<version>/`, with `@font-face` rules in `src/styles/fonts.css` and `src/styles/fonts-ibm-plex-mono.css`. Both are generated by `scripts/fetch-google-fonts.mjs` — edit the family list there and re-run it rather than editing the CSS. `BaseLayout.astro` preloads the latin IBM Plex Sans and Inter files. Noto Sans TC (`zh-Hant`) and Noto Sans JP (`ja`) still load from Google Fonts on those locales only. Astro's Fonts API was not used because it renames the families, and the Webflow CSS refers to them by their literal names.
3. **Re-migration workflow**: if the source Webflow CMS gets edited, re-running the migration script overwrites the whole collection. Incremental sync / diff tooling not built yet — acceptable while authoring primarily happens in the repo.
