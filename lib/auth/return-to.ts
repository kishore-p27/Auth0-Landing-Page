/**
 * Validates a `returnTo` value before it is used in a redirect.
 *
 * Reflecting a caller-supplied URL into a Location header without checking it
 * is an open redirect — an attacker sends `/auth/login?returnTo=https://evil`,
 * the victim sees a legitimate domain in the link, logs in, and is bounced to
 * the attacker's page still trusting it. Only same-site absolute *paths* are
 * accepted here.
 */

// Control characters can be used to smuggle content into headers.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\x00-\x1f\x7f]/;

export function safeReturnTo(
  value: string | null | undefined,
  fallback = "/console",
): string {
  if (!value) return fallback;

  // Must be a root-relative path.
  if (!value.startsWith("/")) return fallback;

  // `//evil.com` and `/\evil.com` are protocol-relative URLs, not local paths.
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;

  if (CONTROL_CHARS.test(value)) return fallback;

  return value;
}
