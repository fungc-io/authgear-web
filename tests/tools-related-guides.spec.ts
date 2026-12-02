import { test, expect } from '@playwright/test';

// "Related guides" on tool pages: src/lib/tools/related-guides.ts.

const block = '[data-testid="tool-related-guides"]';

test.describe('tool pages: related guides', () => {
  test('base64 links its three guides in the server-rendered HTML', async ({ request }) => {
    // Fetch the raw HTML, not the hydrated page, so this proves crawlers see the links.
    const html = await (await request.get('/tools/base64-decode-encode/')).text();
    for (const href of [
      '/post/top-10-sso-providers-in-2026-secure-convenient-and-scalable/',
      '/post/best-open-source-identity-providers/',
      '/post/top-open-source-auth0-alternatives/',
    ]) {
      expect(html).toContain(`href="${href}"`);
    }
  });

  test('the JWT debugger shows the block above More Developer Tools', async ({ page }) => {
    await page.goto('/tools/jwt-jwe-debugger/');
    const links = page.locator(`${block} a`);
    await expect(links).toHaveCount(3);
    await expect(links.first()).toHaveAttribute('href', '/post/top-open-source-auth0-alternatives/');
    const isAbove = await page.evaluate(() => {
      const guides = document.querySelector('[data-testid="tool-related-guides"]');
      const more = document.querySelector('.more-dev-tool');
      return !!(guides && more && guides.compareDocumentPosition(more) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(isAbove, 'the guides block precedes More Developer Tools in the DOM').toBe(true);
  });

  test('zh-Hant tool pages link to the /zh-hant/ posts', async ({ page }) => {
    await page.goto('/zh-hant/tools/jwt-jwe-debugger/');
    await expect(page.locator(`${block} a`).first()).toHaveAttribute(
      'href',
      '/zh-hant/post/top-open-source-auth0-alternatives/',
    );
  });

  test('zh-Hant pages skip guides that only exist in English', async ({ page }) => {
    // keycloakAlternatives points at /compare/keycloak-alternative, which has
    // no zh-Hant route, so the zh-Hant OIDC page shows two guides, not three.
    await page.goto('/zh-hant/tools/oidc-discovery-endpoint/');
    const hrefs = await page.locator(`${block} a`).evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(hrefs).toEqual([
      '/zh-hant/post/top-10-sso-providers-in-2026-secure-convenient-and-scalable/',
      '/zh-hant/post/best-open-source-identity-providers/',
    ]);
  });

  test('other locales and unrelated tools show no block', async ({ page }) => {
    await page.goto('/ja/tools/jwt-jwe-debugger/');
    await expect(page.locator(block)).toHaveCount(0);
    await page.goto('/tools/ssl-checker/');
    await expect(page.locator(block)).toHaveCount(0);
  });
});
