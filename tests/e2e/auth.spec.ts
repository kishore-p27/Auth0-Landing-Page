import { expect, test } from "@playwright/test";

/**
 * The authentication journey, asserted against real server behaviour rather
 * than against the UI's own claims about itself.
 */

test.describe("unauthenticated visitor", () => {
  test("is redirected away from the console", async ({ page, context }) => {
    await page.goto("/console");
    // The guard runs server-side, so we never reach console markup.
    await expect(page).toHaveURL(/\/auth\/signin/);
    // And the redirect preserves where they were trying to go.
    expect(page.url()).toContain("returnTo=%2Fconsole");

    // Crucially, being bounced to the sign-in page grants nothing.
    const cookie = (await context.cookies()).find(
      (c) => c.name === "gh_session",
    );
    expect(
      cookie,
      "no session may be issued by the gate itself",
    ).toBeUndefined();
  });

  test("sees a sign-in affordance on the landing page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /sign in/i })).toBeVisible();
  });

  test("is refused by the protected API", async ({ request }) => {
    const response = await request.get("/api/members");
    expect(response.status()).toBe(401);
    expect(await response.json()).toMatchObject({
      error: "unauthenticated",
    });
  });
});

test.describe("signing in", () => {
  test("lands in the console and sets an httpOnly cookie", async ({
    page,
    context,
  }) => {
    await page.goto("/auth/login?returnTo=/console");
    await expect(page).toHaveURL("/console");

    const cookie = (await context.cookies()).find(
      (c) => c.name === "gh_session",
    );
    expect(cookie, "session cookie should exist").toBeDefined();
    expect(cookie?.httpOnly, "cookie must be httpOnly").toBe(true);
    expect(cookie?.sameSite).toBe("Lax");

    // The whole point of httpOnly: script cannot read it.
    const visible = await page.evaluate(() => document.cookie);
    expect(visible).not.toContain("gh_session");
  });

  test("refuses an off-site returnTo (open redirect)", async ({ page }) => {
    await page.goto("/auth/login?returnTo=https://example.com/evil");
    // Must fall back to the safe default rather than honouring the URL.
    await expect(page).toHaveURL("/console");
  });

  test("refuses a protocol-relative returnTo", async ({ page }) => {
    await page.goto("/auth/login?returnTo=//example.com");
    await expect(page).toHaveURL("/console");
  });
});

test.describe("signing out", () => {
  test("clears the session and re-protects the console", async ({ page }) => {
    await page.goto("/auth/login?returnTo=/console");
    await expect(page).toHaveURL("/console");

    await page.goto("/auth/logout?returnTo=/");
    await expect(page).toHaveURL("/");

    await page.goto("/console");
    await expect(page).toHaveURL(/\/auth\/signin/);
  });
});

test.describe("the sign-in interstitial", () => {
  test("sanitises a hostile returnTo before rendering it", async ({ page }) => {
    await page.goto("/auth/signin?returnTo=https://example.com/evil");
    // The page must not offer to send anyone off-site.
    const target = await page
      .getByRole("link", { name: /continue/i })
      .getAttribute("href");
    expect(target).not.toContain("example.com");
    expect(target).toContain("returnTo=%2Fconsole");
  });

  test("completes the round trip back to the original destination", async ({
    page,
  }) => {
    await page.goto("/console/members");
    await expect(page).toHaveURL(/\/auth\/signin/);

    await page.getByRole("link", { name: /continue/i }).click();
    await expect(page).toHaveURL("/console/members");
  });
});
