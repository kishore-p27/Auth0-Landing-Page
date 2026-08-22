/**
 * Screenshot utility for docs and visual checks.
 *
 *   node scripts/shot.mjs <url> <outfile> '<json options>'
 *
 * Options: { w, h, scheme: "dark"|"light", full, selector, wait, cookie }
 * Requires the dev server to already be running.
 */
import { chromium } from "@playwright/test";

const [, , url, out, rawOptions] = process.argv;

if (!url || !out) {
  console.error("usage: node scripts/shot.mjs <url> <out.png> '<json>'");
  process.exit(1);
}

const options = rawOptions ? JSON.parse(rawOptions) : {};

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: options.w ?? 1280, height: options.h ?? 900 },
  colorScheme: options.scheme ?? "dark",
  deviceScaleFactor: options.scale ?? 2,
});

if (options.cookie) {
  await context.addCookies([
    {
      name: options.cookie.name,
      value: options.cookie.value,
      url: new URL(url).origin,
    },
  ]);
}

const page = await context.newPage();

const errors = [];
page.on("pageerror", (error) => errors.push(String(error)));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});

await page.goto(url, { waitUntil: "networkidle" });

if (options.wait) await page.waitForTimeout(options.wait);

if (options.selector) {
  await page.locator(options.selector).scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
}

await page.screenshot({ path: out, fullPage: options.full ?? false });

console.log(
  `shot: ${out} — ${errors.length ? `ERRORS: ${errors.join("; ")}` : "no page errors"}`,
);

await browser.close();
