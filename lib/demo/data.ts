import type { Organization, Role } from "@/lib/auth/types";

/**
 * Seed data for the demo. Every record carries an `orgId` and is only ever
 * reached through the org-scoped accessors at the bottom of this file — the
 * same discipline a real multi-tenant backend needs. When this is swapped for
 * a database, the query layer changes but the isolation boundary does not.
 */

export const DEMO_ORGS: readonly Organization[] = [
  {
    id: "org_northwind",
    slug: "northwind",
    name: "Northwind Logistics",
    initials: "NL",
    plan: "enterprise",
  },
  {
    id: "org_meridian",
    slug: "meridian",
    name: "Meridian Health",
    initials: "MH",
    plan: "growth",
  },
  {
    id: "org_lumen",
    slug: "lumen",
    name: "Lumen Studio",
    initials: "LS",
    plan: "starter",
  },
] as const;

export interface Member {
  id: string;
  orgId: string;
  name: string;
  email: string;
  roles: readonly Role[];
  status: "active" | "invited" | "suspended";
  lastSeen: string;
}

export const DEMO_MEMBERS: readonly Member[] = [
  {
    id: "usr_ada",
    orgId: "org_northwind",
    name: "Ada Okonkwo",
    email: "ada@northwind.example",
    roles: ["owner"],
    status: "active",
    lastSeen: "2 minutes ago",
  },
  {
    id: "usr_rafa",
    orgId: "org_northwind",
    name: "Rafael Ortiz",
    email: "rafael@northwind.example",
    roles: ["admin"],
    status: "active",
    lastSeen: "1 hour ago",
  },
  {
    id: "usr_jun",
    orgId: "org_northwind",
    name: "Jun Watanabe",
    email: "jun@northwind.example",
    roles: ["member"],
    status: "active",
    lastSeen: "Yesterday",
  },
  {
    id: "usr_priya",
    orgId: "org_northwind",
    name: "Priya Raman",
    email: "priya@northwind.example",
    roles: ["viewer"],
    status: "invited",
    lastSeen: "Never",
  },
  {
    id: "usr_sam",
    orgId: "org_meridian",
    name: "Sam Delacroix",
    email: "sam@meridian.example",
    roles: ["owner"],
    status: "active",
    lastSeen: "10 minutes ago",
  },
  {
    id: "usr_nina",
    orgId: "org_meridian",
    name: "Nina Halvorsen",
    email: "nina@meridian.example",
    roles: ["member"],
    status: "active",
    lastSeen: "3 hours ago",
  },
  {
    id: "usr_theo",
    orgId: "org_lumen",
    name: "Theo Marsh",
    email: "theo@lumen.example",
    roles: ["owner"],
    status: "active",
    lastSeen: "Just now",
  },
] as const;

export interface AuditEvent {
  id: string;
  orgId: string;
  actor: string;
  action: string;
  target: string;
  at: string;
  outcome: "success" | "denied";
}

export const DEMO_AUDIT: readonly AuditEvent[] = [
  {
    id: "evt_1",
    orgId: "org_northwind",
    actor: "ada@northwind.example",
    action: "member.invited",
    target: "priya@northwind.example",
    at: "09:41",
    outcome: "success",
  },
  {
    id: "evt_2",
    orgId: "org_northwind",
    actor: "jun@northwind.example",
    action: "billing.viewed",
    target: "invoice_0294",
    at: "09:12",
    outcome: "denied",
  },
  {
    id: "evt_3",
    orgId: "org_northwind",
    actor: "rafael@northwind.example",
    action: "role.changed",
    target: "jun@northwind.example",
    at: "08:55",
    outcome: "success",
  },
  {
    id: "evt_4",
    orgId: "org_meridian",
    actor: "sam@meridian.example",
    action: "sso.connection.updated",
    target: "okta-saml",
    at: "11:20",
    outcome: "success",
  },
  {
    id: "evt_5",
    orgId: "org_meridian",
    actor: "nina@meridian.example",
    action: "member.removed",
    target: "contractor@meridian.example",
    at: "10:02",
    outcome: "denied",
  },
  {
    id: "evt_6",
    orgId: "org_lumen",
    actor: "theo@lumen.example",
    action: "org.created",
    target: "org_lumen",
    at: "Yesterday",
    outcome: "success",
  },
] as const;

export interface UsageStat {
  orgId: string;
  activeUsers: number;
  loginsToday: number;
  mfaAdoption: number;
  failedLogins: number;
}

export const DEMO_USAGE: readonly UsageStat[] = [
  {
    orgId: "org_northwind",
    activeUsers: 1248,
    loginsToday: 3907,
    mfaAdoption: 94,
    failedLogins: 12,
  },
  {
    orgId: "org_meridian",
    activeUsers: 312,
    loginsToday: 864,
    mfaAdoption: 78,
    failedLogins: 4,
  },
  {
    orgId: "org_lumen",
    activeUsers: 27,
    loginsToday: 41,
    mfaAdoption: 41,
    failedLogins: 0,
  },
] as const;

/**
 * The identity handed out by the demo login. In `auth0` mode this is replaced
 * wholesale by the real user from the tenant.
 */
export const DEMO_USER = {
  sub: "demo|kishore",
  name: "Kishore Pappala",
  email: "demo@gatehouse.dev",
} as const;

/** Which org the demo session lands in before the viewer switches tenants. */
export const DEFAULT_ORG_ID = "org_northwind";

/** Roles the demo session starts with. The RBAC sandbox mutates these live. */
export const DEFAULT_ROLES: readonly Role[] = ["admin"];

/* ------------------------------------------------------------------ *
 * Org-scoped accessors — the only sanctioned way to read demo data.
 * ------------------------------------------------------------------ */

export function findOrg(orgId: string): Organization | null {
  return DEMO_ORGS.find((org) => org.id === orgId) ?? null;
}

export function findOrgBySlug(slug: string): Organization | null {
  return DEMO_ORGS.find((org) => org.slug === slug) ?? null;
}

export function membersForOrg(orgId: string): Member[] {
  return DEMO_MEMBERS.filter((member) => member.orgId === orgId);
}

export function auditForOrg(orgId: string): AuditEvent[] {
  return DEMO_AUDIT.filter((event) => event.orgId === orgId);
}

export function usageForOrg(orgId: string): UsageStat | null {
  return DEMO_USAGE.find((stat) => stat.orgId === orgId) ?? null;
}
