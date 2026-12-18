import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { test, expect } from "./fixtures/services";

const toggle = (page: Page) => page.getByRole("button", { name: "Dark mode" });

async function expectTheme(page: Page, theme: "light" | "dark") {
  await expect(toggle(page)).toHaveAttribute(
    "aria-pressed",
    String(theme === "dark"),
  );
  await expect(page.locator("html")).toHaveCSS(
    "background-color",
    theme === "dark" ? "rgb(4, 35, 46)" : "rgb(240, 244, 245)",
  );
}

test("switches with the keyboard and restores the theme across workspace routes", async ({
  page,
  services,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto(services.url);
  await expectTheme(page, "light");
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Pipeline" })
    .focus();
  await page.keyboard.press("Tab");
  await expect(toggle(page)).toBeFocused();
  await expect(toggle(page)).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Space");
  await expect(page).toHaveURL(services.url + "/");
  await expectTheme(page, "dark");

  const nav = page.getByRole("navigation");
  await nav.getByRole("link", { name: "Pipeline" }).click();
  await expect(
    page.getByRole("region", { name: "New", exact: true }),
  ).toBeVisible();
  await expectTheme(page, "dark");
  await nav.getByRole("link", { name: "Organizations" }).click();
  await expectTheme(page, "dark");
  const detail = await page
    .getByRole("link", { name: "Northstar Studio", exact: true })
    .getAttribute("href");
  await page.goto(services.url + detail);
  await expect(
    page.getByRole("heading", { name: "Northstar Studio" }),
  ).toBeVisible();
  await expectTheme(page, "dark");
  await page.reload();
  await expectTheme(page, "dark");

  await page.goto(services.url + "/feasibility");
  await expect(
    page.getByRole("heading", { name: "Pipeline interactions" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveCSS(
    "background-color",
    "rgb(240, 244, 245)",
  );
  await expect(toggle(page)).toHaveCount(0);
  await nav.getByRole("link", { name: "Dashboard" }).click();
  await expectTheme(page, "dark");
  await toggle(page).press("Enter");
  await expectTheme(page, "light");
  await page.reload();
  await expectTheme(page, "light");
});

test("restores dark mode after Chrome reopens the same profile", async ({
  playwright,
  services,
}) => {
  const profile = await mkdtemp(join(tmpdir(), "accountable-chrome-"));
  try {
    for (const theme of ["light", "dark"] as const) {
      const context = await playwright.chromium.launchPersistentContext(
        profile,
        {
          channel: "chrome",
          headless: true,
        },
      );
      try {
        const page = await context.newPage();
        await page.goto(services.url);
        await expectTheme(page, theme);
        if (theme === "light") {
          await toggle(page).click();
          await expectTheme(page, "dark");
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    await rm(profile, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 100,
    });
  }
});
