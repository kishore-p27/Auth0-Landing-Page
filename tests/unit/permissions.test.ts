import { describe, expect, it } from "vitest";

import {
  hasPermission,
  permissionsForRoles,
  ROLE_PERMISSIONS,
  ROLES,
  type Session,
} from "@/lib/auth/types";

function sessionWith(permissions: string[]): Session {
  return {
    user: {
      sub: "demo|test",
      name: "Test",
      email: "test@example.com",
      emailVerified: true,
    },
    organization: null,
    roles: [],
    permissions: permissions as Session["permissions"],
    expiresAt: Date.now() + 60_000,
  };
}

describe("permissionsForRoles", () => {
  it("returns nothing for no roles", () => {
    expect(permissionsForRoles([])).toEqual([]);
  });

  it("expands a single role to its permission set", () => {
    expect(permissionsForRoles(["viewer"])).toEqual(["org:read"]);
  });

  it("unions permissions across several roles without duplicates", () => {
    const result = permissionsForRoles(["viewer", "member"]);
    expect(result).toContain("org:read");
    expect(result).toContain("members:read");
    expect(new Set(result).size).toBe(result.length);
  });

  it("gives owner strictly more than admin", () => {
    const owner = permissionsForRoles(["owner"]);
    const admin = permissionsForRoles(["admin"]);
    for (const permission of admin) {
      expect(owner).toContain(permission);
    }
    expect(owner.length).toBeGreaterThan(admin.length);
  });

  it("withholds billing from every role except owner", () => {
    for (const role of ROLES) {
      const granted = permissionsForRoles([role]);
      if (role === "owner") {
        expect(granted).toContain("billing:write");
      } else {
        expect(granted).not.toContain("billing:write");
      }
    }
  });

  it("keeps every role's declared permissions reachable", () => {
    for (const role of ROLES) {
      expect(permissionsForRoles([role]).sort()).toEqual(
        [...ROLE_PERMISSIONS[role]].sort(),
      );
    }
  });
});

describe("hasPermission", () => {
  it("is false for a null session", () => {
    expect(hasPermission(null, "org:read")).toBe(false);
  });

  it("reflects the session's permission list", () => {
    const session = sessionWith(["org:read"]);
    expect(hasPermission(session, "org:read")).toBe(true);
    expect(hasPermission(session, "billing:read")).toBe(false);
  });
});
