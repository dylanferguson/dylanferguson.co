import { expect, test } from "@playwright/test";

const PQC_TRACE = [
  "fl=21f123",
  "h=dylanferguson.co",
  "colo=SYD",
  "http=http/3",
  "tls=TLSv1.3",
  "sni=encrypted",
  "kex=X25519MLKEM768",
].join("\n");

test("shows quantum-secured seal and opens verification popover", async ({
  page,
}) => {
  await page.route("**/cdn-cgi/trace", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/plain",
      body: PQC_TRACE,
    });
  });

  await page.goto("/");

  const badge = page.locator("[data-pqc-badge]");
  const toggle = page.locator("[data-pqc-toggle]");
  const popover = page.locator("[data-pqc-popover]");
  const primary = page.locator("[data-pqc-primary]");
  const secondary = page.locator("[data-pqc-secondary]");

  await expect(badge).toBeVisible();
  await expect(popover).toBeHidden();
  await expect(primary).toHaveText("Quantum");
  await expect(secondary).toHaveText("SECURED");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(popover).toBeVisible();
  await expect(page.locator("[data-pqc-kex]")).toHaveText("X25519MLKEM768");
  await expect(page.locator("[data-pqc-protocol]")).toHaveText(
    "TLSv1.3 · http/3",
  );
  await expect(page.locator("[data-pqc-edge]")).toHaveText("SYD · ECH");

  await page.keyboard.press("Escape");
  await expect(popover).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toBeFocused();
});

test("adapts seal copy when switching themes", async ({ page }) => {
  await page.route("**/cdn-cgi/trace", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/plain",
      body: PQC_TRACE,
    });
  });

  await page.goto("/");
  await expect(
    page.locator("astro-island:has(#command-palette)"),
  ).not.toHaveAttribute("ssr");

  const primary = page.locator("[data-pqc-primary]");
  const secondary = page.locator("[data-pqc-secondary]");
  await expect(primary).toHaveText("Quantum");
  await expect(secondary).toHaveText("SECURED");

  const openPalette = page.getByRole("button", {
    name: "Open command palette",
  });
  await openPalette.click();
  await page
    .getByRole("option", { name: "Theme: CS Professor Website" })
    .click();
  await expect(primary).toHaveText("ML-KEM-768");
  await expect(secondary).toHaveText("FIPS 203");

  await openPalette.click();
  await page.getByRole("option", { name: "Theme: Geocities" }).click();
  await expect(primary).toHaveText("Quantum");
  await expect(secondary).toHaveText("SECURED!!");
});

test("keeps seal hidden for classical key exchange", async ({ page }) => {
  await page.route("**/cdn-cgi/trace", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "text/plain",
      body: ["h=dylanferguson.co", "tls=TLSv1.3", "kex=X25519"].join("\n"),
    });
  });

  await page.goto("/");
  await page.waitForLoadState("networkidle");

  await expect(page.locator("[data-pqc-badge]")).toBeHidden();
});

test("fails quietly when /cdn-cgi/trace is unavailable", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));

  await page.route("**/cdn-cgi/trace", async (route) => {
    await route.fulfill({ status: 404, body: "Not Found" });
  });

  await page.goto("/");
  await page.waitForLoadState("networkidle");

  await expect(page.locator("[data-pqc-badge]")).toBeHidden();
  expect(errors).toEqual([]);
});
