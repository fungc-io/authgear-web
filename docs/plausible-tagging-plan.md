# Plausible Analytics Tagging Plan

> Audit of all custom events tracked on the Authgear marketing website.
> Events are fired via Plausible's `script.tagged-events.js` (loaded in
> `BaseLayout.astro`): static elements carry `plausible-event-name--<event>`
> classes (see `src/components/nav/Button.astro`), with event properties as
> `plausible-event-<prop>--<value>` classes; React islands call
> `window.plausible()` directly.

---

## Naming Convention

| Pattern | Meaning |
|---------|---------|
| `signup` | User clicks a sign-up / get-started CTA (goes to the portal) |
| `login` | User clicks a link to sign in to an existing account (goes to the portal) |
| `contact-form-submit` | User submits the contact / get-demo form |
| `get-demo` | User clicks a get-a-demo CTA (goes to `/schedule-demo`) |
| `*-click` | Explicit click tracking on a UI element (engagement only) |
| `calculator-*` | Interaction with the SMS cost calculator |

**Casing:** lowercase kebab-case throughout. No spaces, no camelCase.

**Conversion events carry a `location` property, not a location-specific
name.** As of Aug 2026 every signup/get-demo CTA fires one of the canonical
goals above with `props.location` identifying the exact button, so the goals
aggregate site-wide and split by location filter. The retired
location-in-name goals (`signup-hero`, `signup-calculator`,
`tool-popup-signup-click`, `tool-demo-click`) keep their history in
Plausible but receive no new events.

### Two seams in the goal history

Read these before drawing a trend line across either goal.

**`signup` absorbed `signup-login` (Sep 2026).** The blue nav CTA was
relabelled from "Signup/Login" to "Sign up" when the top bar took over the
login link, and its event was renamed to match. Clicks between Aug 2026 and
that deploy live under `signup-login`; clicks from the top-bar deploy onward
join the site-wide `signup` goal with `props.location = 'nav-header'`.
`signup-login` receives no new events and is kept for history.

**`login` changed meaning (Sep 2026).** Up to Aug 2026, `login` was the name
of the blue nav CTA — which was a *signup* button, not a login link. It was
renamed to `signup-login` and left dormant. The top bar revived the name for
what it actually says: the Login links in the top bar and the mobile drawer.
So one goal, two meanings, with a gap between them:

| Period | What a `login` event means |
|---|---|
| up to Aug 2026 | Click on the blue nav CTA (a signup button) |
| Aug–Sep 2026 | No events — goal dormant |
| Sep 2026 onward | Click on a genuine Login link (`props.location` = `top-bar` \| `nav-drawer`) |

Filtering on `props.location` separates them: the pre-Aug events carry none.

---

## Event Inventory

### Conversion events

These indicate the user took a meaningful step toward becoming a customer.

| Event | Component | Trigger | Destination |
|-------|-----------|---------|-------------|
| `signup` | `HomePage` — hero CTA "Get Started for Free" | Click | `portal.authgear.com` (with UTM) — fires with `props.location = 'home-hero'` |
| `signup` | `LoginCustomizationPlayground` — preview hover-mask CTA | Click | `portal.authgear.com` (with UTM) — fires with `props.location = 'playground-preview-hover'` |
| `signup` | `LoginCustomizationPlayground` — mobile top-right chip | Click | `portal.authgear.com` (with UTM) — fires with `props.location = 'playground-mobile-chip'`. Visible only at `< 900px`. |
| `signup` | `PricingPageClient` — plan finder recommended-plan CTA (Free / Developers / Business) | Click | Portal signup / pricing portal links — fires with `props.location = 'plan-finder'`, `props.plan` = `free` \| `developers` \| `business` |
| `get-demo` | `PricingPageClient` — plan finder recommended-plan CTA (Enterprise) | Click | `schedule-demo` — fires with `props.location = 'plan-finder'`, `props.plan = 'enterprise'` |
| `signup` | `SiteNav` — blue "Sign up" button (desktop + mobile header bar) | Click | `portal.authgear.com` — fires with `props.location = 'nav-header'`. Relabelled from "Signup/Login" and renamed from `signup-login` in Sep 2026, when the top bar took the login link |
| `login` | `TopBar` — "Login" link (desktop only; ≥992px) | Click | `portal.authgear.com` — fires with `props.location = 'top-bar'` |
| `login` | `SiteNav` — "Login" link in the mobile drawer's utilities row | Click | `portal.authgear.com` — fires with `props.location = 'nav-drawer'` |
| `get-demo` | `SiteNav` — desktop ghost "Get a Demo" link | Click | `/schedule-demo` — fires with `props.location = 'nav-desktop'` |
| `get-demo` | `SiteNav` — mobile drawer "Get a Demo" button | Click | `/schedule-demo` — fires with `props.location = 'nav-mobile'` |
| `get-demo` | `HomePage` — hero "Get a demo" outline button next to Start Free (replaced the "On your Server / Get in touch" product switch, Oct 2026) | Click | `/schedule-demo` (localized) — fires with `props.location = 'home-hero'`. Home page demo clicks before then are under `location = 'home-product-switch'` |
| `contact-form-submit` | `ContactForm` | Form submit (any page with `ContactForm`) | Internal API `/api/contact` |
| `signup` | `ReduceSmsOtpCostPage` — hero "Get Started Free →" | Click | `portal.authgear.com` (with UTM) — fires with `props.location = 'sms-hero'` |
| `get-demo` | `SmsCostCalculator` — bottom CTA "Start Saving Now — Get a Demo →" | Click | `/schedule-demo` — fires with `props.location = 'sms-calculator'` |
| `signup` | `SmsCostWidget` — "Start Free" CTA | Click | `portal.authgear.com` — fires with `props.location = 'sms-cost-widget'` |
| `signup` | `ToolWidget` — "Building authentication into your app? / Start Building" banner CTA | Click | `portal.authgear.com` — fires with `props.location = 'tool-widget'`. Replaced the `tool-demo-click` "Book a demo" CTA in Aug 2026 |
| `signup` | `ToolPopup` — "Start building for Free" | Click | `portal.authgear.com` — fires with `props.location = 'tool-popup'`. Popup body is per-tool (`Tools.common.popupPitches`), shows after 15s, dismissal persists 7 days |
| `signup` | Blog posts — inline CTA (what-is-jwks, well-known-openid-configuration, login-signup-ux-guide, top-10-sso-providers, authentication-solutions-guide, authentication-as-a-service, oidc-vs-saml, sms-otp-vulnerabilities-and-alternatives; EN + zh-Hant) | Click | `portal.authgear.com` — fires with `props.location = 'post-inline'` |
| `get-demo` | Blog posts — inline demo CTA (top-10-sso-providers, authentication-solutions-guide, authentication-as-a-service, sms-otp-vulnerabilities-and-alternatives; EN + zh-Hant) | Click | `/schedule-demo` — fires with `props.location = 'post-inline'` |
| `contact-form-submit` | `DataSovereigntyPage` — EU region waitlist callout (`#waitlist`) reuses `ContactForm` with a "Get in touch" button | Form submit | Netlify Forms (`contact`). Same event as every other `ContactForm`; split it out in Plausible by filtering on page `/solutions/data-sovereignty/`. Submissions carry `page = /solutions/data-sovereignty/` in the payload |
| `signup` | `DataSovereigntyPage` — "Start free" link in the Self-hosted vs Cloud table | Click | `portal.authgear.com` (with UTM) — fires with `props.location = 'data-sovereignty-table'` |
| `signup` | `KeycloakAlternativePage` — hero "Start for Free" and migration band "Start for Free" | Click | `portal.authgear.com` (with UTM) — fires with `props.location` = `keycloak-alternative-hero` \| `keycloak-alternative-migrate` |
| `signup` | `McpAuthenticationPage` — hero "Start for free" and footer CTA "Start for free" | Click | `portal.authgear.com` (with UTM) — fires with `props.location` = `mcp-hero` \| `mcp-footer` |
| `get-demo` | `KeycloakAlternativePage` — hero and migration band "Book a sovereignty review" (en, de, fr; "Book a 30-min review" on phones in the hero), "Schedule Demo" in es | Click | `/schedule-demo?topic=sovereignty-review` (English page for every campaign locale; es keeps `/es/schedule-demo`) — fires with `props.location` = `keycloak-alternative-hero` \| `keycloak-alternative-migrate` |
| `get-demo` | `DataSovereigntyPage` — "Book a sovereignty review" (Private cloud column and note under the table, FAQ cost answer, closing CTA) and "Plan your migration" (migration callout) in en, de, fr; "Talk to us" in es and zh-Hant | Click | `/schedule-demo?topic=sovereignty-review` (English page for every campaign locale; es and zh-Hant keep their own `/schedule-demo`) — fires with `props.location` = `data-sovereignty-table` \| `data-sovereignty-faq` \| `data-sovereignty-migration` \| `data-sovereignty-footer` |
| `checklist-download` | `SovereignChecklistForm` on `/sovereign-login-checklist` and `/sovereignty-self-check` — gated form (name, work email, company, role, optional marketing consent) | Netlify Forms POST returns OK (not on a honeypot hit) | Netlify Forms (`sovereign-login-checklist`, with `source` = `sovereign-login-checklist` \| `sovereignty-self-check`), then the PDF in a new tab — fires with `props.location` = `checklist-page` \| `self-check`. **Not yet registered in Plausible**; the goal and the LinkedIn/GTM conversion are set up separately |
| `get-demo` | `SovereignChecklistForm` — "Book a 30-minute sovereignty review" link in the confirmation | Click | `/schedule-demo?topic=sovereignty-review` — fires with `props.location` = `checklist-confirmation` (checklist page) \| `self-check-confirmation` (self-check page) |
| `get-demo` | `/sovereignty-self-check` — "Book a 30-minute sovereignty review" in the CTA block | Click | `/schedule-demo?topic=sovereignty-review` — fires with `props.location = 'self-check'` |

### Engagement events

These indicate the user is exploring content or interacting with features.

| Event | Component | Trigger | Notes |
|-------|-----------|---------|-------|
| `self-check-start` | `SovereigntySelfCheck` island on `/sovereignty-self-check` | First answer chosen | No props. Answers never leave the browser. Not yet registered in Plausible |
| `self-check-complete` | `SovereigntySelfCheck` | "See my result" (all ten answered) | `props.score` (0–10), `props.band` = `high` \| `mid` \| `low`. Not yet registered in Plausible |
| `self-check-copy` | `SovereigntySelfCheck` — "Copy results" | Click | No props. Not yet registered in Plausible |
| `checklist-click` | `DataSovereigntyPage` (en only) — "Download the sovereign login checklist" under the FAQ; UK guide post `uk-data-sovereignty-login-identity` — same link after its checklist; CLOUD Act post `sovereign-cloud-cloud-act-login-data` — "download the full checklist" after its checklist | Click | `/sovereign-login-checklist` — fires with `props.location` = `data-sovereignty` \| `uk-guide` \| `cloud-act-guide`. Not yet registered in Plausible |
| `self-check-click` | "Take the 2-minute self-check" links: `/sovereign-login-checklist` (under "What's inside"), `DataSovereigntyPage` (en only, under the FAQ), UK guide and CLOUD Act posts (after their checklists) | Click | `/sovereignty-self-check` — fires with `props.location` = `checklist-page` \| `data-sovereignty` \| `uk-guide` \| `cloud-act-guide`. Not yet registered in Plausible |
| `calculator-preset` | `ReduceSmsOtpCostPage` — preset buttons (10K / 100K / 500K / 1M) | Click | Fires on every preset button; no distinction between which preset was selected |
| `calculator-open` | `ReduceSmsOtpCostPage` — hero "Calculate My Savings" | Click | `#Saving-Calculator` anchor scroll — renamed from `signup-calculator` in Aug 2026 (it never was a signup click) |
| `tool-banner-click` | `ToolWidget` — banner image | Click | Links to `/` (placeholder) |
| `tool-tag-click` | `ToolWidget` — "This tool is crafted by Authgear" tag | Click | Links to `/` (placeholder) |
| `github-star` | `SiteNav` — GitHub star pill in the header bar (shown at ≥1200px) | Click | `github.com/authgear/authgear-server` — fires with `props.location = 'nav-header'` |
| `github-star` | `ToolPopup` — "Star us on GitHub" | Click | `github.com/authgear/authgear-server` — fires with `props.location = 'tool-popup'` (renamed from `tool-github-click` in Sep 2026; earlier clicks live under the old name) |
| `github-star` | `ToolWidget` — GitHub star badge | Click | `github.com/authgear/authgear-server` — fires with `props.location = 'tool-widget'` (renamed from `tool-github-tag-click` in Sep 2026) |
| `popup-close-click` | `ToolPopup` — "Close" button | Click | — |
| `tool-promo-view` | `ToolPopup` — campaign version shown (UK/EU campaign, 26 Nov 2026 – 17 Jan 2027, campaign-country time zones; config in `src/components/tools/campaign/toolCampaign.ts`) | Popup opens | `props.group` (`A`–`D`), `props.tool` (slug), `props.locale`. Not yet registered in Plausible |
| `tool-promo-click` | Campaign slots on the tool pages: banner (under the tool; the side column beside it on screens 1200px and wider), popup second button, "More Developer Tools" card, after-use note, privacy-strip link | Click | Campaign pages (self-check, self-host guide, data sovereignty) — `props.slot` = `banner` \| `rail` \| `popup` \| `card` \| `note` \| `strip`, plus `group`, `tool`, `locale`. Not yet registered in Plausible. During the campaign, campaign-country visitors don't see the GitHub tag/popup button or the image banner, so `github-star` (`tool-widget`, `tool-popup`) and `tool-banner-click` drop for them |
| `tool-related-guide-click` | `RelatedGuides` — "Related Guides" links above "More Developer Tools" on 8 tool pages (EN + zh-Hant; map in `src/lib/tools/related-guides.ts`) | Click | Blog posts and `/compare/keycloak-alternative` — `props.tool` (slug), `props.guide` (guide id, e.g. `ssoProviders`), `props.locale`. Not yet registered in Plausible |
| `pricing-plan-finder-interact` | `PricingPageClient` — plan finder (SMS toggle, log retention, apps/members/MAU sliders) | First interaction per page view | One-shot per page load (`useRef`). Fires with `props.first_action` = `sms` / `log-retention` / `apps` / `members` / `mau`. Refresh starts a new page view and can fire again. |
| `pricing-plan-finder-result` | `PricingPageClient` — plan finder recommended tier changes | SMS / log retention: on change if tier changes. Sliders: on pointer/key release if tier differs from gesture start | Does not fire on initial mount. Not fired on every slider step while dragging. Props: `recommended_plan`, `sms`, `log_retention`, `apps`, `members`, `mau` (`unlimited` when MAU slider locked). |
| `playground-interact` | `LoginCustomizationPlayground` — any meaningful control change | First interaction per page view | One-shot per session. Fires with `props.first_action` = `preset` / `logo` / `background` / `alignment` / `color` / `radius` / `link-decoration` / `accordion` |
| `playground-sheet-open` | `LoginCustomizationPlayground` — mobile "⚙ Customize" pill | First sheet open per page view | One-shot per page view (mobile only, `< 900px`). Pairs with `playground-interact` to measure open-rate vs. interact-rate. |
| `playground-cta` | `LoginCustomizationPlayground` — "Explore Login Gallery" button | Click | Links to `/login-gallery/` — mid-funnel signal |
| `eu-waitlist-click` | `PricingPageClient` — "Join the waitlist" pill in the EU data region notice under the plan cards | Click | `/solutions/data-sovereignty/#waitlist` — fires with `props.location = 'pricing-cards'`. One name for every entry point into the EU waitlist; sign-ups themselves are `contact-form-submit` on the destination page |
| `self-host-guide-click` | `DataSovereigntyPage` — "Self-host guide" / "Deploy with Helm" links (hero, table, closing CTA) | Click | `docs.authgear.com/deployment/helm` — fires with `props.location` = `hero` \| `table` \| `footer`. Self-host intent signal for the data-sovereignty audience |
| `home-sovereignty-click` | `HomePage` — "How data sovereignty works →" link under the "Runs where your data has to live" card, and the "Self-host or private cloud →" trust badge under the hero buttons (en, de, fr) | Click | `/solutions/data-sovereignty` (localized) — fires with `props.location` = `home-card` \| `home-hero` |
| `docs-click` | `McpAuthenticationPage` — hero "Read the guide" and "Full setup guide" under the client badges | Click | `docs.authgear.com/get-started/auth-for-mcp` — fires with `props.location` = `mcp-hero` \| `mcp-works-with`. Developer-intent signal: the reader went to the setup docs rather than the portal |
| `announcement` | `TopBar` — the news lines above the nav (whole line is the link, headline included). The bar rolls between them | Click | Wherever `src/lib/announcement.ts` points — fires with `props.location = 'top-bar'` and `props.headline` naming which line was clicked. One goal for every announcement the bar ever carries; segment by `headline`, or by the destination page |

---

## Event Properties

Properties unlock filtering in Plausible's dashboard and remove the need for separate event names for variants.

| Event | Property | Value example | Rationale |
|-------|----------|---------------|-----------|
| `signup` | `location` | `"nav-header"`, `"home-hero"`, `"playground-preview-hover"`, `"playground-mobile-chip"`, `"plan-finder"`, `"tool-widget"`, `"tool-popup"`, `"sms-hero"`, `"sms-cost-widget"`, `"post-inline"`, `"data-sovereignty-table"`, `"keycloak-alternative-hero"`, `"keycloak-alternative-migrate"`, `"mcp-hero"`, `"mcp-footer"` | Distinguish where signups originate — all implemented. `nav-header` is the blue "Sign up" button, which serves all widths; split desktop vs mobile with the device dimension |
| `signup` | `plan` | `"free"`, `"developers"`, `"business"` | Plan finder recommended tier when CTA is clicked (`location` must be `plan-finder`; the Enterprise tier fires `get-demo` instead) |
| `login` | `location` | `"top-bar"`, `"nav-drawer"` | Implemented — the top bar carries Login at ≥992px, the drawer below that, so the two values also read as desktop vs mobile. Pre-Aug-2026 `login` events carry no `location`; see "Two seams in the goal history" above |
| `announcement` | `location` | `"top-bar"` | Implemented — the only placement today; the property is there so a second announcement surface can be told apart later |
| `announcement` | `headline` | `"data-sovereignty"`, `"mcp"` | Which of the rolling headlines was clicked — the `id` of the entry in `src/lib/announcement.ts`. Without it the lines are indistinguishable, which defeats the point of running two |
| `github-star` | `location` | `"nav-header"`, `"tool-popup"`, `"tool-widget"` | Implemented — every GitHub star click on the site fires this one goal; split by location |
| `get-demo` | `location` | `"nav-desktop"`, `"nav-mobile"`, `"home-hero"`, `"sms-calculator"`, `"plan-finder"`, `"data-sovereignty-table"`, `"data-sovereignty-faq"`, `"data-sovereignty-migration"`, `"data-sovereignty-footer"`, `"keycloak-alternative-hero"`, `"keycloak-alternative-migrate"` | Implemented — leaves room for tagging other get-demo CTAs later |
| `get-demo` | `plan` | `"enterprise"` | Sent only from the plan finder's Enterprise CTA (`location` = `plan-finder`) |
| `calculator-preset` | `preset` | `"10K"`, `"100K"`, `"500K"`, `"1M"` | See which preset is most popular |
| `pricing-plan-finder-interact` | `first_action` | `"sms"`, `"log-retention"`, `"apps"`, `"members"`, `"mau"` | Which control drew the first plan-finder interaction on that page view |
| `pricing-plan-finder-result` | `recommended_plan` | `"free"`, `"developers"`, `"business"`, `"enterprise"` | Recommended cloud tier after a qualifying control change |
| `pricing-plan-finder-result` | `sms` | `"yes"`, `"no"` | SMS/WhatsApp toggle at time of event |
| `pricing-plan-finder-result` | `log_retention` | `"1"`, `"60"`, `"180"` | Log retention days at time of event |
| `pricing-plan-finder-result` | `apps`, `members` | numeric (e.g. `10` for 10+) | Effective app/member counts |
| `pricing-plan-finder-result` | `mau` | numeric or `"unlimited"` | MAU used for recommendation, or unlimited when slider locked |
| `contact-form-submit` | `page` | `"schedule-demo"`, `"pricing"` | Form appears on multiple pages — not yet implemented |
| `eu-waitlist-click` | `location` | `"pricing-cards"`, `"data-sovereignty-table"` | Which page or block sent the visitor to the EU waitlist. Note the zh-Hant data-sovereignty page fires `get-demo` from the same table cell instead: that page targets Taiwan and the anchor lands on a consultation block, not an EU waitlist |
| `self-host-guide-click` | `location` | `"hero"`, `"table"`, `"footer"` | Which self-host link on `/solutions/data-sovereignty` drew the click |
| `docs-click` | `location` | `"mcp-hero"`, `"mcp-works-with"` | Which link on `/features/mcp-authentication` sent the reader to the docs. One goal for every "go read the docs" CTA; more values follow as other pages link out |

To add a property, pass it as the second argument to `plausible()`:
```tsx
plausible('signup', { props: { location: 'nav-mobile' } });
```

---

## Coverage Gaps

| Gap | Recommendation |
|-----|---------------|
| ~~Goal registration~~ (done 2026-08-21) | `get-demo`, `signup-login`, and `calculator-open` are registered as goals in Plausible. The retired goals (`tool-demo-click`, `tool-popup-signup-click`, `signup-hero`, `signup-calculator`) no longer receive events — kept for history |
| ~~`announcement` goal~~ (registered, checked 2026-10-28) | Custom-event goal in Plausible for the top bar |
| `login` and `signup-login` after the top-bar deploy | Sep 2026: `signup-login` stops receiving events (the nav CTA now fires `signup`), and `login` starts receiving them again with a new meaning. Leave `signup-login` registered for its history; confirm `login` is still registered so the new clicks show as a goal. See "Two seams in the goal history" |
| `tool-banner-click` / `tool-tag-click` destination is `/` | These are placeholder `href` values; update to real URLs and confirm event names still apply |
| No page-context on `contact-form-submit` | The form is used on multiple pages (schedule-demo, pricing, etc.) — add a `page` property to distinguish |
| Calculator interaction depth | Only preset clicks are tracked; slider changes are not — consider adding `calculator-result` event when the user sees the output |
| ~~`github-star` goal~~ (registered, checked 2026-10-28) | Sep 2026: all GitHub star clicks (nav pill, tool popup, tool widget) fire `github-star` with a `location` prop. Registered as a custom-event goal in Plausible. The retired `tool-github-click` and `tool-github-tag-click` goals keep their pre-rename history |
| ~~`self-host-guide-click` / `eu-waitlist-click` / `home-sovereignty-click` goals~~ (registered, checked 2026-10-28) | All three are custom-event goals in Plausible. `home-sovereignty-click` counts from the home page link deploy (PR #150) |

---

## GTM dataLayer events and Consent Mode

Plausible is the cookieless baseline for all traffic. Google Tag Manager
(`PUBLIC_GTM_ID`) carries the consent-gated marketing tags (Google Ads
conversions and remarketing, LinkedIn Insight Tag) and reads the events below
from `window.dataLayer`.

### Consent Mode v2

| Step | Where | What |
|------|-------|------|
| Default | `src/layouts/BaseLayout.astro` (inline, before GTM can load) | `gtag('consent', 'default', …)` with `analytics_storage`, `ad_storage`, `ad_user_data`, `ad_personalization` all `denied`, `wait_for_update: 500` |
| Update | `src/components/CookieConsentBanner.astro` — `onConsent` (first consent and every later page load) and `onChange` | `gtag('consent', 'update', …)`: `analytics_storage` from the **analytics** category; `ad_storage`, `ad_user_data`, `ad_personalization` from the **marketing** category |
| GTM load | same | `window.__loadGtm()` runs once **analytics or marketing** is granted. "Reject all" never loads GTM |

In GTM, fire ad tags only when `ad_storage` (and `ad_user_data` for
conversions) is granted, using the built-in consent checks.

### Events

| Event | Component | Trigger | Fields |
|-------|-----------|---------|--------|
| `contact_form_submit` | `ContactForm` (every page that embeds it, incl. `/schedule-demo` and `/solutions/data-sovereignty`) | Netlify Forms POST returns OK | `form_page` — `location.pathname` (no query string); `topic` — `?topic=` query param, or `''` |
| `checklist_download` | `/sovereign-login-checklist`, `/sovereignty-self-check` | Netlify Forms POST returns OK | `form_page` (pathname). No name, email, company or role |

`topic` tags campaign entry points, e.g.
`/schedule-demo?topic=sovereignty-review`. It is also sent to Netlify Forms as
the `topic` field. Never push personal data (name, email, phone, company) to
the dataLayer; `form_page` drops the query string because the form can be
prefilled from `?name=` / `?email=`. Push events through `pushDataLayer()` in
`src/lib/gtm.ts`.

---

## Implementation Reference

| Helper | File | Use case |
|--------|------|---------|
| `Button` (`plausibleEvent` / `plausibleLocation` props) | `src/components/nav/Button.astro` | Nav CTAs — emits `plausible-event-name--*` / `plausible-event-location--*` classes |
| `plausible-event-name--*` class | any static element | Astro components — tagged-events class convention |
| `window.plausible()` via `src/lib/plausible.ts` | React islands | Programmatic calls with props |
| Script tag | `src/layouts/BaseLayout.astro` | Loads `script.tagged-events.js`; domain from `PUBLIC_PLAUSIBLE_DOMAIN` |
| `pushDataLayer()` | `src/lib/gtm.ts` | GTM dataLayer events (see "GTM dataLayer events and Consent Mode") |

---

## Event Count Summary

| Category | Count |
|----------|-------|
| Conversion | 27 event placements (5 distinct names) |
| Engagement | 19 event placements (17 distinct names) |
| **Total** | **46 event placements across 22 distinct event names** |

> Recounted from the tables above in Nov 2026 — the previous figures had
> drifted several placements behind the inventory. Count the rows again
> rather than incrementing these when you add an event.
