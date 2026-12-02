import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { satteri } from '@astrojs/markdown-satteri';
import internalLinkSlash from './src/lib/markdown/internal-link-slash.mjs';
import { blogPostLastmods } from './src/lib/sitemap-lastmod.mjs';
import { fileURLToPath } from 'node:url';

const SITE = 'https://www.authgear.com';
// <lastmod> for blog posts, from each post's updatedAt/publishedAt front matter.
const postLastmods = blogPostLastmods(fileURLToPath(new URL('./src/content/blog-posts', import.meta.url)), SITE);

export default defineConfig({
  site: SITE,
  output: 'server',
  // The Netlify Image CDN only resolves on the Netlify runtime, so
  // disable it under `astro dev` (otherwise every <Image> 404s) and
  // keep it on for production builds where we get edge caching, AVIF
  // negotiation, and on-the-fly resizing.
  adapter: netlify({
    imageCDN: process.env.NODE_ENV === 'production',
    devFeatures: { environmentVariables: false, images: true },
  }),
  integrations: [
    react(),
    sitemap({
      // Drop /en/* internal routes (canonical English paths are unprefixed).
      // All legacy redirects now live in public/_redirects, so they aren't
      // prerendered and will never appear in the sitemap to begin with.
      // /help-desk/ is an orphan page linked only from the portal — it is
      // served `noindex`, so keep it out of the sitemap too. Same for
      // /once/license/, a legal page linked from the Authgear Once product.
      filter: (page) =>
        !page.includes('/en/') && !page.includes('/help-desk/') && !page.includes('/once/license/'),
      // Only blog posts get a date; see src/lib/sitemap-lastmod.mjs.
      serialize(item) {
        const lastmod = postLastmods.get(item.url);
        if (lastmod) item.lastmod = lastmod;
        return item;
      },
    }),
  ],
  vite: { plugins: [tailwindcss()] },
  trailingSlash: 'always',
  build: { format: 'directory' },
  markdown: {
    processor: satteri({ hastPlugins: [internalLinkSlash] }),
    shikiConfig: {
      theme: 'github-light',
      wrap: false,
    },
  },
});
