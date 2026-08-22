/**
 * PKCE (RFC 7636) helpers.
 *
 * These are real: the verifier is cryptographically random and the challenge is
 * an actual SHA-256 digest computed by Web Crypto. The flow simulator shows the
 * values it genuinely produced, which is the whole point — a viewer can copy the
 * verifier, hash it themselves, and get the challenge shown on screen.
 */

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** A high-entropy random string, 43–128 chars per the spec. */
export function generateCodeVerifier(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

/** S256 challenge: BASE64URL(SHA256(ASCII(verifier))). */
export async function generateCodeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(verifier),
  );
  return base64UrlEncode(new Uint8Array(digest));
}

/** Opaque value binding the callback to the request that started it (CSRF defence). */
export function generateState(): string {
  return generateCodeVerifier(16);
}

export interface PkcePair {
  verifier: string;
  challenge: string;
  state: string;
  method: "S256";
}

export async function createPkcePair(): Promise<PkcePair> {
  const verifier = generateCodeVerifier();
  const challenge = await generateCodeChallenge(verifier);
  return { verifier, challenge, state: generateState(), method: "S256" };
}
