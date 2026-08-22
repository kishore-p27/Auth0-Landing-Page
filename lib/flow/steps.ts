import type { PkcePair } from "@/lib/jwt/pkce";

/** The three participants in the sequence diagram. */
export const ACTORS = ["Browser", "Gatehouse", "Auth0"] as const;
export type ActorIndex = 0 | 1 | 2;

export interface FlowStep {
  id: string;
  from: ActorIndex;
  to: ActorIndex;
  label: string;
  title: string;
  detail: string;
  /** Wire format for this hop, with live PKCE values substituted in. */
  wire: (pkce: PkcePair) => string;
  /** Why this step exists from a security standpoint. */
  security?: string;
}

const short = (value: string) => `${value.slice(0, 24)}...`;

export const FLOW_STEPS: readonly FlowStep[] = [
  {
    id: "initiate",
    from: 0,
    to: 1,
    label: "GET /auth/login",
    title: "The app starts the flow",
    detail:
      "Nothing secret has happened yet. The application generates a random code_verifier, hashes it to produce a code_challenge, and creates a state value. The verifier never leaves the server.",
    wire: (pkce) =>
      `GET /auth/login?returnTo=/console

# Generated server-side, held in a short-lived cookie:
code_verifier  = ${pkce.verifier}
code_challenge = ${pkce.challenge}
method         = ${pkce.method}
state          = ${pkce.state}`,
    security:
      "The verifier is the secret. The challenge is a one-way hash of it, so it is safe to send through the browser.",
  },
  {
    id: "redirect-authorize",
    from: 1,
    to: 0,
    label: "302 → /authorize",
    title: "Redirect to the authorization server",
    detail:
      "The app responds with a redirect carrying the challenge — not the verifier. Even an attacker who reads this entire URL cannot reverse the hash to recover the verifier.",
    wire: (pkce) =>
      `HTTP/1.1 302 Found
Location: https://your-tenant.auth0.com/authorize
  ?response_type=code
  &client_id=YOUR_CLIENT_ID
  &redirect_uri=http://localhost:3000/auth/callback
  &scope=openid%20profile%20email
  &code_challenge=${short(pkce.challenge)}
  &code_challenge_method=S256
  &state=${short(pkce.state)}`,
    security:
      "response_type=code means tokens never travel through the browser URL, unlike the deprecated implicit flow.",
  },
  {
    id: "universal-login",
    from: 0,
    to: 2,
    label: "GET /authorize",
    title: "The user authenticates",
    detail:
      "The browser lands on Auth0's Universal Login. Credentials are entered on Auth0's domain, not the application's — the app never sees a password, which is precisely the point.",
    wire: () =>
      `GET /authorize?... HTTP/1.1
Host: your-tenant.auth0.com

# The user signs in here. Optionally MFA, passkeys,
# or an enterprise SSO connection for a B2B org.`,
    security:
      "Because the app never handles the password, a breach of the app cannot leak credentials.",
  },
  {
    id: "callback",
    from: 2,
    to: 0,
    label: "302 → /auth/callback",
    title: "Auth0 returns a one-time code",
    detail:
      "Not a token — a short-lived authorization code, useless on its own. It must be exchanged from the server, and only by whoever holds the matching verifier.",
    wire: (pkce) =>
      `HTTP/1.1 302 Found
Location: http://localhost:3000/auth/callback
  ?code=SplxlOBeZQQYbYS6WxSbIA
  &state=${short(pkce.state)}`,
    security:
      "The state returned here must equal the state sent in step 2. If it does not, the request is a CSRF attempt and is rejected.",
  },
  {
    id: "exchange",
    from: 1,
    to: 2,
    label: "POST /oauth/token",
    title: "The server exchanges the code",
    detail:
      "Now the verifier is revealed — server to server, over TLS, never through the browser. Auth0 hashes it and compares against the challenge from step 2.",
    wire: (pkce) =>
      `POST /oauth/token HTTP/1.1
Host: your-tenant.auth0.com
Content-Type: application/json

{
  "grant_type": "authorization_code",
  "client_id": "YOUR_CLIENT_ID",
  "client_secret": "***",
  "code": "SplxlOBeZQQYbYS6WxSbIA",
  "code_verifier": "${pkce.verifier}",
  "redirect_uri": "http://localhost:3000/auth/callback"
}`,
    security:
      "This is what defeats code interception. An attacker who steals the code cannot exchange it, because they cannot produce the verifier.",
  },
  {
    id: "tokens",
    from: 2,
    to: 1,
    label: "200 tokens",
    title: "Tokens are issued",
    detail:
      "SHA-256 of the verifier matched the challenge, so Auth0 issues the tokens. The ID token describes who the user is; the access token authorizes calls to your API.",
    wire: () =>
      `HTTP/1.1 200 OK
Content-Type: application/json

{
  "access_token": "eyJhbGciOiJSUzI1NiIs...",
  "id_token": "eyJhbGciOiJSUzI1NiIs...",
  "expires_in": 86400,
  "token_type": "Bearer"
}`,
    security:
      "The ID token is for your app to identify the user. Never send it to an API as a credential — that is what the access token is for.",
  },
  {
    id: "session",
    from: 1,
    to: 0,
    label: "302 + Set-Cookie",
    title: "The session cookie is set",
    detail:
      "The tokens stay on the server. What reaches the browser is an encrypted session cookie marked HttpOnly, so no script on the page can read it.",
    wire: () =>
      `HTTP/1.1 302 Found
Location: /console
Set-Cookie: gh_session=eyJhbGci...;
  HttpOnly; SameSite=Lax; Secure; Path=/; Max-Age=3600`,
    security:
      "HttpOnly means an XSS payload cannot exfiltrate the session. This is why tokens do not belong in localStorage.",
  },
] as const;
