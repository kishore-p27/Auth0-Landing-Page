import { expect, test, type Page } from "@playwright/test";

/**
 * Authorization behaviour. These assert what the *server* returns, because
 * that is the only thing that constitutes access control — the UI hiding a
 * button proves nothing.
 */

async function signIn(page: Page) {
  await page.goto("/auth/login?returnTo=/console");
  await expect(page).toHaveURL("/console");
}

async function setRoles(page: Page, roles: string[]) {
  const response = await page.request.post("/api/session", {
    data: { roles },
  });
  expect(response.ok()).toBe(true);
}

test.describe("permission enforcement", () => {
  test("admin may read members but not billing", async ({ page }) => {
    await signIn(page);
    await setRoles(page, ["admin"]);

    const members = await page.request.get("/api/members");
    expect(members.status()).toBe(200);

    const billing = await page.request.get("/api/billing");
    expect(billing.status()).toBe(403);
    expect(await billing.json()).toMatchObject({
      error: "forbidden",
      required: "billing:read",
    });
  });

  test("owner may read billing", async ({ page }) => {
    await signIn(page);
    await setRoles(page, ["owner"]);

    const billing = await page.request.get("/api/billing");
    expect(billing.status()).toBe(200);
  });

  test("viewer is refused everything except org:read", async ({ page }) => {
    await signIn(page);
    await setRoles(page, ["viewer"]);

    expect((await page.request.get("/api/org")).status()).toBe(200);
    expect((await page.request.get("/api/members")).status()).toBe(403);
    expect((await page.request.get("/api/audit")).status()).toBe(403);
  });

  test("a session with no roles is authenticated but unauthorized", async ({
    page,
  }) => {
    await signIn(page);
    await setRoles(page, []);

    const org = await page.request.get("/api/org");
    expect(org.status()).toBe(403);
    // Authenticated, so this is 403 and not 401 — a meaningful distinction.
    expect(await org.json()).toMatchObject({ error: "forbidden" });
  });

  test("the console hides restricted panels but the API is the real gate", async ({
    page,
  }) => {
    await signIn(page);
    await setRoles(page, ["viewer"]);
    await page.goto("/console");

    await expect(page.getByText(/Audit log is restricted/i)).toBeVisible();

    // And calling it directly is still refused.
    expect((await page.request.get("/api/audit")).status()).toBe(403);
  });
});

test.describe("tenant isolation", () => {
  test("switching organization changes the data returned", async ({ page }) => {
    await signIn(page);
    await setRoles(page, ["owner"]);

    await page.request.post("/api/session", {
      data: { organization: "org_northwind" },
    });
    const northwind = await (await page.request.get("/api/members")).json();

    await page.request.post("/api/session", {
      data: { organization: "org_lumen" },
    });
    const lumen = await (await page.request.get("/api/members")).json();

    expect(northwind.members.length).toBeGreaterThan(lumen.members.length);

    // No record may leak across the tenant boundary.
    const northwindIds = new Set(
      northwind.members.map((m: { id: string }) => m.id),
    );
    for (const member of lumen.members) {
      expect(northwindIds.has(member.id)).toBe(false);
    }
  });

  test("members are always scoped to the session's org", async ({ page }) => {
    await signIn(page);
    await setRoles(page, ["owner"]);
    await page.request.post("/api/session", {
      data: { organization: "org_lumen" },
    });

    const body = await (await page.request.get("/api/members")).json();
    for (const member of body.members) {
      expect(member.orgId).toBe("org_lumen");
    }
  });
});
