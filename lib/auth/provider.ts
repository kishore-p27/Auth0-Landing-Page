import type { LoginOptions, LogoutOptions, Session } from "./types";

/**
 * The single seam between the application and whatever is actually performing
 * authentication.
 *
 * The app never imports `@auth0/nextjs-auth0` directly — it depends only on
 * this interface. `MockAuthProvider` satisfies it today with no tenant; the
 * Auth0 provider will satisfy it later by delegating to `Auth0Client`.
 *
 * `loginUrl` already accepts `organization` because Auth0 forwards that value
 * to `/authorize` and validates it against the `org_id` ID-token claim. Getting
 * the signature right now means the B2B path costs an implementation, not a
 * redesign.
 */
export interface AuthProvider {
  readonly mode: "mock" | "auth0";
  getSession(): Promise<Session | null>;
  loginUrl(options?: LoginOptions): string;
  logoutUrl(options?: LogoutOptions): string;
}
