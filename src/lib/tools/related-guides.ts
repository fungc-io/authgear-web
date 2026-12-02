// "Related guides" links shown on tool pages (RelatedGuides.tsx).
//
// Each tool links to 2–3 posts on the same subject, so a developer using the
// tool has somewhere useful to go next, and the guides gain internal links
// from the tool pages, which hold most of the site's backlinks (the base64
// tool above all).
//
// The guides are English posts, so the block only renders on English and
// zh-Hant tool pages (zh-Hant serves these posts at /zh-hant/post/...). Labels
// live here rather than in messages/<locale>/common.ts for that reason.

import type { ToolSlug } from './toolSlugPrefix';

export type GuideId =
  | 'ssoProviders'
  | 'openSourceIdps'
  | 'auth0Alternatives'
  | 'keycloakVsAuth0'
  | 'managedKeycloak'
  | 'keycloakMfa'
  | 'keycloakAlternatives';

type Label = { en: string; 'zh-Hant': string };

export const RELATED_GUIDES_LOCALES = ['en', 'zh-Hant'] as const;

export const RELATED_GUIDES_HEADING: Label = { en: 'Related Guides', 'zh-Hant': '相關指南' };

export const GUIDES: Record<GuideId, { path: string; label: Label; enOnly?: true }> = {
  ssoProviders: {
    path: '/post/top-10-sso-providers-in-2026-secure-convenient-and-scalable',
    label: { en: 'Best SSO providers compared', 'zh-Hant': '最佳 SSO 供應商比較' },
  },
  openSourceIdps: {
    path: '/post/best-open-source-identity-providers',
    label: { en: 'Open source identity providers for SSO', 'zh-Hant': '支援 SSO 的開源身分提供者' },
  },
  auth0Alternatives: {
    path: '/post/top-open-source-auth0-alternatives',
    label: { en: 'Open-source Auth0 alternatives', 'zh-Hant': '開源 Auth0 替代方案' },
  },
  keycloakVsAuth0: {
    path: '/post/keycloak-vs-auth0',
    label: { en: 'Keycloak vs Auth0', 'zh-Hant': 'Keycloak vs Auth0' },
  },
  managedKeycloak: {
    path: '/post/managed-keycloak-vs-private-cloud',
    label: { en: 'Managed Keycloak hosting compared', 'zh-Hant': '託管式 Keycloak 方案比較' },
  },
  keycloakMfa: {
    path: '/post/keycloak-mfa',
    label: { en: 'Keycloak MFA setup guide', 'zh-Hant': 'Keycloak MFA 設定指南' },
  },
  keycloakAlternatives: {
    // The compare page has no zh-Hant route (NO_ZH_HANT_PATHS), so a Chinese
    // label would land on the English page; enOnly keeps it off zh-Hant.
    path: '/compare/keycloak-alternative',
    label: { en: 'Keycloak alternatives', 'zh-Hant': 'Keycloak 替代方案' },
    enOnly: true,
  },
};

/** Guides for a tool slug (runtime input, e.g. a URL segment); [] when none. */
export function relatedGuidesFor(slug: string): readonly GuideId[] {
  return Object.hasOwn(RELATED_GUIDES, slug) ? (RELATED_GUIDES[slug as ToolSlug] ?? []) : [];
}

/** Which guides each tool shows. Tools not listed show none. */
export const RELATED_GUIDES: Partial<Record<ToolSlug, readonly GuideId[]>> = {
  // Base64 encodes SAML assertions, JWTs and Basic auth headers.
  'base64-decode-encode': ['ssoProviders', 'openSourceIdps', 'auth0Alternatives'],
  'jwt-jwe-debugger': ['auth0Alternatives', 'keycloakVsAuth0', 'ssoProviders'],
  'oidc-discovery-endpoint': ['ssoProviders', 'keycloakAlternatives', 'openSourceIdps'],
  'jwk-generator': ['ssoProviders', 'openSourceIdps'],
  // Both guides cover moving users with their password hashes.
  'password-hash-generator': ['keycloakVsAuth0', 'managedKeycloak'],
  'totp-authenticator': ['keycloakMfa', 'openSourceIdps'],
  'passkey-demo': ['openSourceIdps', 'keycloakAlternatives'],
  'hmac-signature-generator-verifier': ['auth0Alternatives', 'ssoProviders'],
};
