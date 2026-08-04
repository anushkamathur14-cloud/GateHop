import { test, expect } from "@playwright/test";

async function dismissPrivacy(page: import("@playwright/test").Page) {
  const dialog = page.getByRole("dialog", { name: /Location, simply explained/i });
  await dialog.waitFor({ state: "visible", timeout: 5_000 }).catch(() => undefined);
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(dialog).toBeHidden({ timeout: 5_000 });
  }
}

test.describe("GateHop traveler smoke", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.clear();
    });
  });

  test("home shows brand and airports", async ({ page }) => {
    await page.goto("/");
    await dismissPrivacy(page);
    await expect(page.getByRole("heading", { name: "GateHop", level: 1 })).toBeVisible();
    await expect(
      page.getByText("Know where to go, what is open, and what is worth the detour."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "SEA" }).first()).toBeVisible();
  });

  test("continue without flight reaches trip dashboard", async ({ page }) => {
    await page.goto("/");
    await dismissPrivacy(page);
    await page.getByRole("button", { name: "SEA" }).first().click();
    await page.getByRole("button", { name: "Continue without a flight" }).click();
    await expect(page.getByRole("button", { name: "See my trip" })).toBeVisible();
    const gate = page.locator("#gate");
    if (await gate.count()) {
      await gate.fill("A1");
    }
    await page.getByRole("button", { name: "See my trip" }).click();
    await expect(page.getByRole("heading", { name: "Trip dashboard" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole("link", { name: "Start navigation" })).toBeVisible();
  });

  test("trip map renders schematic", async ({ page }) => {
    await page.goto("/");
    await dismissPrivacy(page);
    await page.getByRole("button", { name: "Continue without a flight" }).click();
    await expect(page.getByRole("button", { name: "See my trip" })).toBeVisible();
    const gate = page.locator("#gate");
    if (await gate.count()) {
      await gate.fill("B2");
    }
    await page.getByRole("button", { name: "See my trip" }).click();
    await page.getByRole("link", { name: "Start navigation" }).click();
    await expect(page.getByRole("heading", { name: "Airport map" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole("img", { name: /Schematic airport map/i })).toBeVisible();
  });
});
