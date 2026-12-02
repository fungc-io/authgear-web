---
name: plausible-event-tracking
description: Use when adding, updating, or auditing Plausible analytics events in the authgear-web frontend — tagging CTAs, buttons, links, form submissions, or any user interaction for tracking.
---

# Plausible Event Tracking

## Overview

`BaseLayout.astro` loads `https://plausible.io/js/script.tagged-events.js`.
There is no next-plausible, no provider, no `PlausibleLink`/`PlausibleButton`
components — those belonged to the retired Next.js stack. Two mechanisms
exist. **Always update `docs/plausible-tagging-plan.md` after adding events.**

## Which mechanism to use?

| Interaction | Use |
|---|---|
| Click on an `<a>` or `<button>` — **always for a same-tab navigation link** | Tagged-events classes |
| Non-click island events (view/impression, form submit, toggle, slider) | `trackEvent()` from `@/lib/plausible` |

**Never use `trackEvent` in the `onClick` of a same-tab navigation link.** The
browser can abort the in-flight request when it navigates, silently losing a
fraction of clicks. The tagged-events script holds navigation until the event
is sent. (`target="_blank"` links keep the page alive, so either works; prefer
classes anyway for consistency.)

## Mechanisms

### Tagged-events classes — static or island `<a>`/`<button>`

```tsx
<a
  href="/sovereignty-self-check/"
  className="plausible-event-name--tool-promo-click plausible-event-slot--card plausible-event-tool--base64-decode-encode"
>
```

- `plausible-event-name--<event>` sets the event name; each
  `plausible-event-<prop>--<value>` adds a prop.
- Values go into class names, so they must be class-safe (slugs, locales,
  enum-ish strings — no spaces).
- For dynamic values build the string in JSX; see `promoClasses()` in
  `src/components/tools/campaign/toolCampaign.ts` for the pattern.

### trackEvent() — non-click events inside islands

```tsx
import { trackEvent } from '@/lib/plausible';

useEffect(() => {
  if (visible) trackEvent('tool-promo-view', { group, tool, locale });
}, [visible]);
```

Safe wrapper around `window.plausible`; no-ops when the script isn't loaded.

## Naming Convention

- **Format:** `lowercase-kebab-case` — no underscores, no camelCase
- **No page prefix** — `faq-expand` not `pricing-faq-expand`
- **Describe the action** — `signup`, `faq-expand`, `pricing-toggle`
- Use props to distinguish variants (`location`, `slot`, `tool`, `locale`)
  instead of new event names.

## Workflow

1. Check `docs/plausible-tagging-plan.md` — reuse an existing name if one fits.
2. Pick the mechanism from the table above.
3. Implement.
4. Update `docs/plausible-tagging-plan.md`: add the event to the inventory
   table under the correct category (Conversion or Engagement), with component,
   trigger, and destination/props. Note "Not yet registered in Plausible" until
   the goal is registered in the dashboard.

## Testing

Playwright: assert the classes on the element (the contract the Plausible
script reads) — see `tests/tools-campaign.spec.ts`. A `window.plausible` stub
only observes `trackEvent` calls, not tagged-events clicks.

## Common Mistakes

| Mistake | Correct approach |
|---------|-----------------|
| `trackEvent` in `onClick` of a same-tab link | Tagged-events classes |
| `snake_case` names (`pricing_toggle_switch`) | `kebab-case`: `pricing-toggle` |
| Page-prefixed names (`pricing-faq-expand`) | Drop the prefix: `faq-expand` |
| Prop values with spaces in class names | Slug-like values only |
| Forgetting the tagging plan | Always update `docs/plausible-tagging-plan.md` |
