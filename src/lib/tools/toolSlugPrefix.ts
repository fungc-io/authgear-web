/** Maps URL slug (app segment) to nested key prefix under namespace `Tools`. */
export const TOOL_SLUG_PREFIX = {
  'base64-decode-encode': 'base64',
  'hmac-signature-generator-verifier': 'hmac',
  'jwk-generator': 'jwk',
  'jwt-jwe-debugger': 'jwtJwe',
  'oidc-discovery-endpoint': 'oidc',
  'password-hash-generator': 'passwordHash',
  'ssl-checker': 'ssl',
  'totp-authenticator': 'totp',
  'uuidv7-generator': 'uuidV7',
  'passkey-demo': 'passkeyDemo',
  'sms-cost-calculator': 'smsCost',
} as const satisfies Record<string, string>;

/** The tool slugs, as a union, so a renamed slug breaks every map keyed on it. */
export type ToolSlug = keyof typeof TOOL_SLUG_PREFIX;

/** Prefix lookup for runtime input (URL segments): undefined for unknown slugs. */
export function toolSlugPrefix(slug: string): string | undefined {
  return Object.hasOwn(TOOL_SLUG_PREFIX, slug) ? TOOL_SLUG_PREFIX[slug as ToolSlug] : undefined;
}
