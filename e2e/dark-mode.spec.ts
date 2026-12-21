import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { test, expect, signInAs } from "./fixtures/services";

const menu = (page: Page) => page.getByRole("button", { name: "User menu" });

async function chooseTheme(page: Page, name: "Light" | "Dark" | "System") {
  await menu(page).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function expectTheme(page: Page, theme: "light" | "dark") {
  await expect(page.locator("html")).toHaveCSS(
    "background-color",
    theme === "dark" ? "rgb(4, 35, 46)" : "rgb(240, 244, 245)",
  );
}

test("theme choices persist, and System follows device changes", async ({ page, services }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(services.url);
  await expectTheme(page, "light");
  await menu(page).focus();
  await menu(page).press("ArrowDown");
  const light = page.getByRole("menuitemradio", { name: "Light" });
  await expect(light).toBeFocused();
  await expect(light).toHaveAttribute("aria-checked", "true");
  await light.press("ArrowDown");
  const dark = page.getByRole("menuitemradio", { name: "Dark" });
  await expect(dark).toBeFocused();
  await dark.press("Enter");
  await expect(menu(page)).toBeFocused();
  await expectTheme(page, "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expectTheme(page, "dark");
  await page.getByRole("navigation").getByRole("link", { name: "Organizations" }).click();
  await page.getByRole("link", { name: "Northstar Studio", exact: true }).click();
  await expectTheme(page, "dark");
  await page.reload();
  await expectTheme(page, "dark");

  await chooseTheme(page, "System");
  await expectTheme(page, "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expectTheme(page, "dark");
  await menu(page).click();
  await expect(page.getByRole("menuitemradio", { name: "System" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expectTheme(page, "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expectTheme(page, "light");
});

test("restores dark mode after Chrome reopens the same profile", async ({ playwright, services }) => {
  const profile = await mkdtemp(join(tmpdir(), "accountable-chrome-"));
  try {
    for (const theme of ["light", "dark"] as const) {
      const context = await playwright.chromium.launchPersistentContext(profile, {
        channel: "chrome", headless: true,
      });
      try {
        const page = await context.newPage();
        await page.goto(services.url);
        if (theme === "light") {
          await signInAs(page);
          await chooseTheme(page, "Dark");
        } else {
          await expect(menu(page)).toBeVisible();
        }
        await expectTheme(page, "dark");
      } finally {
        await context.close();
      }
    }
  } finally {
    await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  }
});
