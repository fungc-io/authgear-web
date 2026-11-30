# Images: format, size and markup

How to add an image to the site without making pages heavier than they need
to be. This covers every image. Images inside content collections
(`src/content/`) also follow [`content-images.md`](content-images.md), which
has the per-collection size limits and the `zh-Hant` symlink rule.

## Two ways an image reaches the browser

| Where the file lives | How it's served | What you get for free |
|---|---|---|
| `src/content/**` (blog covers, figures, customer stories, login gallery, what's new) via `image()` / Markdown / `astro:assets` | Netlify Image CDN in production (`imageCDN` in `astro.config.mjs`) | Resizing, AVIF/WebP negotiation, `srcset` |
| `public/images/**` referenced by a plain `<img src="/images/…">` or CSS `url()` | Sent as-is, cached for a year as `immutable` (`netlify.toml`) | Nothing: the bytes you commit are the bytes every visitor downloads |

Most marketing-page art lives in `public/images/`, so **the file you commit is
what every visitor downloads**. Encode it properly before committing.

## Choosing a format

| What the image is | Use | Notes |
|---|---|---|
| Photo, screenshot, illustration with gradients or soft shadows | **WebP**, lossy, quality 80–85 | Keep transparency if it has any (`alphaQuality` 75–90). Commonly 3–10× smaller than PNG/JPG. |
| Logo, icon, diagram made of flat shapes and text | **SVG** | Must be real vector. Keep it small (most icons are < 5 KB). |
| An "SVG" exported from Figma that contains `data:image/png` or `data:image/jpeg` | **Not SVG.** Rasterize to WebP. | Base64 bitmaps make these 100–850 KB and the CDN can't resize them. Check with `grep -l 'data:image/' file.svg`. Use `scripts/svg-bitmaps-to-webp.mjs`. |
| Social share / OG image (`og:image`, `twitter:image`) | **PNG or JPG**, 1200×630 | Some crawlers handle WebP poorly. Keep these < 300 KB. |
| Favicon / web clip | PNG | Leave as-is. |
| Animation | Short MP4/WebM, or a static image | Lottie JSON plus the `lottie-web` player is heavy; only use it when the animation is the point. |
| Background texture or grain | WebP at low quality, or a CSS gradient | Film-grain JPGs encode badly (a 2.2 MB JPG became 16 KB as WebP). Ask whether the grain is needed at all. |

Don't add new PNG/JPG files for on-page images. The old ones in `public/images/`
have WebP siblings; reference the `.webp`.

## Choosing a pixel size

Size for the **largest CSS width the image is shown at × 2** (retina), not for
the desktop layout alone. Check the layout at 390, 768, 1023 and 1440 px wide:
the two-column feature/solution rows (`ds-split-row`) go **full width below
1024 px**, so a 624 px desktop image is shown up to ~975 CSS px on a tablet.

| Typical slot | CSS width (max) | Largest file |
|---|---|---|
| Split-row / feature illustration | 624 desktop, ~975 tablet | 1440 px |
| Hero key visual | ~624 | 1248–1440 px |
| Customer logo strip | ~160 | 320–400 px |
| Full-bleed background | viewport | 1920 px desktop, separate ~800 px mobile file |

A larger file costs every visitor. If phones don't need it, add smaller
variants and a `srcset` (next section) instead of one big file.

## Responsive markup (`srcset` + `sizes`)

For any image wider than ~800 px, ship width variants and let the browser
pick one. Name them with the Webflow convention already used across the repo:
`name-p-800.webp`, `name-p-1080.webp`, alongside the full `name.webp`.

```html
<img
  src="/images/feature-x.webp"
  srcset="/images/feature-x-p-800.webp 800w, /images/feature-x-p-1080.webp 1080w, /images/feature-x.webp 1440w"
  sizes="(max-width: 1023px) 100vw, 624px"
  width="624" height="624"
  loading="lazy" decoding="async"
  alt="…"
/>
```

- **`sizes` must describe the real rendered width at every breakpoint.**
  Overestimating wastes a few KB; underestimating makes the browser choose a
  file that's too small, and the image looks blurry. A `sizes` of
  `min(100vw, 500px)` on an image that renders 850 px wide on tablets
  produced a visibly soft hero. When unsure, use `100vw` below the breakpoint
  where the layout stacks.
- Use `-p-` variants that exist. Generate them with sharp; don't hand-type
  widths that don't match the file.

## Markup rules

- **Always set `width` and `height`** (the CSS display size, not the file's
  pixel size, for 2x files). This reserves space and prevents layout shift. If
  the only CSS rule is `max-width: 100%`, add `height: auto` too, or the
  image will stretch.
- **`loading="lazy"`** for everything below the fold, plus `decoding="async"`.
- **`loading="eager"`** only for the above-the-fold hero. Consider
  `fetchpriority="high"` on that single image.
- **Images inside hidden menus, tabs or modals** must be `loading="lazy"`.
  An eager image in the nav mega-menu was downloaded on every page view
  (71 KB) even though nobody saw it.
- **CSS backgrounds** (`background-image: url(...)`) load whenever the rule
  matches and can't be lazy or responsive. Keep them small. Use a `@media`
  rule to give mobile its own file.

## Don't overwrite a published file in place

`/images/*`, `/css/*` and `/fonts/*` are served with
`Cache-Control: max-age=31536000, immutable`. Browsers that already have a file
will keep their copy for a year. When the content of a file changes, **give
it a new name** (or a `?v=N` query on the reference, as done for the Webflow
CSS in `BaseLayout.astro`). Re-encoding an image to a visually identical but
smaller file in place is harmless. Returning visitors just don't get the
saving until their cache expires.

## Encoding recipes (sharp, already a dependency)

```js
import sharp from 'sharp';
// Photo / screenshot
await sharp('in.png').resize({ width: 1440, withoutEnlargement: true })
  .webp({ quality: 82, effort: 6 }).toFile('out.webp');
// With transparency
await sharp('in.png').webp({ quality: 85, alphaQuality: 80, effort: 6 }).toFile('out.webp');
// Width variants
for (const w of [800, 1080]) {
  await sharp('out.webp').resize({ width: w }).webp({ quality: 82, effort: 6 }).toFile(`out-p-${w}.webp`);
}
```

Existing scripts (each has a header comment explaining how to rerun it):

| Script | Use it for |
|---|---|
| `npm run optimize-images` | Content-collection images (`src/content/`), see [`content-images.md`](content-images.md) |
| `scripts/convert-public-images-to-webp.mjs` | WebP siblings for PNG/JPG in `public/images/` referenced from `src/` |
| `scripts/svg-bitmaps-to-webp.mjs` | Rasterizing bitmap-wrapping SVGs to WebP at ≥ 1440 px plus `-p-800`/`-p-1080` variants |

## Checklist before committing an image

1. Right format for the content (table above). No new PNG/JPG for on-page art.
2. Pixel width = largest CSS width × 2, checked at 390 / 768 / 1023 / 1440.
3. File size: aim for < 150 KB per image, < 300 KB for a hero. If it's
   bigger, check the quality setting, then add `srcset` variants.
4. `width`/`height`, `loading`, `decoding` and `alt` set. `srcset` + `sizes`
   for anything over ~800 px wide.
5. Looked at it on a 2x screen at tablet width. That's where too-small
   images show up as blur.
6. New name if it replaces a file that's already live.
