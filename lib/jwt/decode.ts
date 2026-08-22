/**
 * Client-safe JWT decoding for the token inspector.
 *
 * Decoding is not verification. This module deliberately does no signature
 * checking: it exists to *display* a token, and the UI says so explicitly.
 * Every authorization decision in this app is made on the server by
 * `verifySessionToken`, never here.
 */

export interface DecodedJwt {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signature: string;
  raw: { header: string; payload: string; signature: string };
}

function base64UrlDecode(segment: string): string {
  const padded = segment.replace(/-/g, "+").replace(/_/g, "/");
  const withPadding = padded.padEnd(
    padded.length + ((4 - (padded.length % 4)) % 4),
    "=",
  );
  const binary = atob(withPadding);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function decodeJwt(token: string): DecodedJwt | null {
  const parts = token.trim().split(".");
  if (parts.length !== 3) return null;

  const [headerSegment, payloadSegment, signatureSegment] = parts;
  if (!headerSegment || !payloadSegment || signatureSegment === undefined) {
    return null;
  }

  try {
    const header: unknown = JSON.parse(base64UrlDecode(headerSegment));
    const payload: unknown = JSON.parse(base64UrlDecode(payloadSegment));

    if (
      typeof header !== "object" ||
      header === null ||
      typeof payload !== "object" ||
      payload === null
    ) {
      return null;
    }

    return {
      header: header as Record<string, unknown>,
      payload: payload as Record<string, unknown>,
      signature: signatureSegment,
      raw: {
        header: headerSegment,
        payload: payloadSegment,
        signature: signatureSegment,
      },
    };
  } catch {
    return null;
  }
}

/** Plain-English explanations shown beside each claim in the inspector. */
export const CLAIM_DESCRIPTIONS: Readonly<Record<string, string>> = {
  iss: "Issuer — the authorization server that minted this token. Always verify it matches your tenant.",
  sub: "Subject — the stable, unique ID of the user. Use this as your foreign key, never the email.",
  aud: "Audience — who this token is for. Reject the token if your API is not listed here.",
  exp: "Expiry — a Unix timestamp. After this moment the token must be rejected.",
  iat: "Issued at — when the token was created.",
  nbf: "Not before — the token is invalid until this moment.",
  sid: "Session ID — identifies the login session, useful for correlating logout across apps.",
  nonce:
    "Nonce — binds the token to your original request, preventing replay attacks.",
  name: "The user's display name.",
  email: "The user's email address.",
  email_verified:
    "Whether the email was actually confirmed. Never grant access on an unverified email.",
  picture: "URL of the user's avatar.",
  org_id:
    "Auth0 Organization the session is scoped to — the foundation of B2B tenant isolation.",
  azp: "Authorized party — the client ID this token was issued to.",
  scope: "The scopes granted to the access token.",
};

export function describeClaim(claim: string): string {
  const known = CLAIM_DESCRIPTIONS[claim];
  if (known) return known;
  if (claim.startsWith("http://") || claim.startsWith("https://")) {
    return "A namespaced custom claim. Auth0 requires this URI prefix — unnamespaced custom claims are silently dropped from the token.";
  }
  return "A custom claim added by this application.";
}

/** Claims whose values are Unix timestamps and should render as dates. */
export const TIMESTAMP_CLAIMS = new Set(["exp", "iat", "nbf", "auth_time"]);
