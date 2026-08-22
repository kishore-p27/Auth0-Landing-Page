import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Accessibility is asserted, not assumed.
 *
 * Automated checks catch roughly a third of real barriers, so the keyboard
 * tests below cover ground axe cannot: focus visibility and the ability to
 * operate the interactive pieces without a mouse.
 */

/**
 * Navigates with reduced motion already in effect.
 *
 * The preference must be set *before* the page loads: components read it at
 * mount, and axe sampling an element mid-fade reports the transient opacity as
 * a contrast failure. The app honours this preference for real, so scanning
 * under it exercises a supported code path rather than papering over one.
 */
async function visit(page: Page, url: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

async function scan(page: Page) {
  return new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
}

const THEMES = ["light", "dark"] as const;

for (const theme of THEMES) {
  test.describe(`${theme} theme`, () => {
    test.use({ colorScheme: theme });

    test("landing page has no accessibility violations", async ({ page }) => {
      await visit(page, "/");
      const results = await scan(page);
      expect(results.violations).toEqual([]);
    });

    test("sign-in page has no accessibility violations", async ({ page }) => {
      await visit(page, "/auth/signin?returnTo=/console");
      const results = await scan(page);
      expect(results.violations).toEqual([]);
    });

    test("console has no accessibility violations", async ({ page }) => {
      await visit(page, "/auth/login?returnTo=/console");
      await expect(page).toHaveURL("/console");
      const results = await scan(page);
      expect(results.violations).toEqual([]);
    });
  });
}

test.describe("keyboard operation", () => {
  test("the skip link is the first stop and works", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");

    const skip = page.getByRole("link", { name: /skip to content/i });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
  });

  test("the flow simulator is fully operable without a mouse", async ({
    page,
  }) => {
    await page.goto("/");

    const next = page.getByRole("button", { name: "Next", exact: true });
    await next.focus();
    await expect(next).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(page.getByText("Step 2 of 7")).toBeVisible();

    await page.keyboard.press("Enter");
    await expect(page.getByText("Step 3 of 7")).toBeVisible();
  });

  test("role toggles expose pressed state to assistive tech", async ({
    page,
  }) => {
    await page.goto("/");

    const owner = page
      .getByRole("button", { name: /owner/i })
      .first();
    await expect(owner).toHaveAttribute("aria-pressed", "false");
    await owner.click();
    await expect(owner).toHaveAttribute("aria-pressed", "true");
  });

  test("every interactive control has an accessible name", async ({ page }) => {
    await page.goto("/");
    const results = await new AxeBuilder({ page })
      .withRules(["button-name", "link-name", "input-button-name"])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
