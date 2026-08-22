/**
 * Session types.
 *
 * These deliberately mirror the shape that `@auth0/nextjs-auth0` v4 returns from
 * `auth0.getSession()`, so that swapping the mock provider for the real Auth0
 * provider is a configuration change rather than a refactor. Nothing downstream
 * of these types should need to know which provider produced the session.
 *
 * Auth0 requires custom claims to be namespaced with a URI, otherwise they are
 * silently dropped from the token. Roles and organization metadata therefore
 * live under CLAIM_NAMESPACE rather than at the top level.
 */

export const CLAIM_NAMESPACE = "https://gatehouse.dev";

export const ROLES_CLAIM = `${CLAIM_NAMESPACE}/roles` as const;
export const ORG_CLAIM = `${CLAIM_NAMESPACE}/org` as const;

/** Roles a member can hold within a single organization. */
export const ROLES = ["owner", "admin", "member", "viewer"] as const;
export type Role = (typeof ROLES)[number];

/**
 * Fine-grained permissions. Roles are bundles of these; gates are always
 * written against permissions, never role names, so that adding a role later
 * does not mean hunting down every `role === "admin"` check.
 */
export const PERMISSIONS = [
  "org:read",
  "org:write",
  "members:read",
  "members:invite",
  "members:remove",
  "billing:read",
  "billing:write",
  "audit:read",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = {
  owner: [
    "org:read",
    "org:write",
    "members:read",
    "members:invite",
    "members:remove",
    "billing:read",
    "billing:write",
    "audit:read",
  ],
  admin: [
    "org:read",
    "org:write",
    "members:read",
    "members:invite",
    "members:remove",
    "audit:read",
  ],
  member: ["org:read", "members:read"],
  viewer: ["org:read"],
} as const;

/** An Auth0 Organization. `id` matches Auth0's `org_xxx` identifier format. */
export interface Organization {
  id: string;
  slug: string;
  name: string;
  /** Short label used for the avatar chip when no logo is present. */
  initials: string;
  plan: "starter" | "growth" | "enterprise";
}

/**
 * The authenticated user. Standard OIDC claims sit at the top level; anything
 * custom is namespaced, exactly as Auth0 delivers it.
 */
export interface AuthUser {
  sub: string;
  name: string;
  email: string;
  emailVerified: boolean;
  picture?: string;
  /** Present when the session is scoped to an organization. */
  org_id?: string;
  [ROLES_CLAIM]?: readonly Role[];
}

export interface Session {
  user: AuthUser;
  /** The organization this session is currently scoped to, if any. */
  organization: Organization | null;
  /** Roles held by this user *within* `organization`. */
  roles: readonly Role[];
  /** Flattened from `roles` for convenience at call sites. */
  permissions: readonly Permission[];
  expiresAt: number;
}

export interface LoginOptions {
  returnTo?: string;
  /** Auth0 passes this to /authorize and validates it against the org_id claim. */
  organization?: string;
  screenHint?: "signup";
}

export interface LogoutOptions {
  returnTo?: string;
}

/** Resolve the permission set implied by a collection of roles. */
export function permissionsForRoles(roles: readonly Role[]): Permission[] {
  const granted = new Set<Permission>();
  for (const role of roles) {
    for (const permission of ROLE_PERMISSIONS[role]) {
      granted.add(permission);
    }
  }
  return [...granted];
}

export function hasPermission(
  session: Session | null,
  permission: Permission,
): boolean {
  return session?.permissions.includes(permission) ?? false;
}
