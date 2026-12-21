import { test, expect } from "./fixtures/services";

for (const { width, height, themes } of [
  { width: 1280, height: 720, themes: ["light"] },
  { width: 1600, height: 1100, themes: ["light", "dark"] },
]) {
  const viewport = { width, height };
  test(`review dashboard and pipeline at ${width}×${height}`, async ({
    page,
    services,
  }, info) => {
    await page.setViewportSize(viewport);
    await page.goto(services.url);
    const nav = page.getByRole("navigation");
    for (const theme of themes) {
      if (theme === "dark") {
        await nav.getByRole("link", { name: "Dashboard" }).click();
        await page.getByRole("button", { name: "User menu" }).click();
        await page.getByRole("menuitemradio", { name: "Dark" }).click();
      }
      await expect(
        page.getByRole("heading", { name: "Current pipeline" }),
      ).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator(".recharts-line")).toBeVisible();
      const dashboard = info.outputPath(`dashboard-${theme}.png`);
      await page.screenshot({ path: dashboard, fullPage: true });
      await info.attach("dashboard", {
        path: dashboard,
        contentType: "image/png",
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(viewport.width);
      if (theme === "dark") {
        for (const [figureName, series, value] of [
          [/Revenue won by month/, ".recharts-line-dot", /USD/],
          [/Deals won by month/, ".recharts-bar-rectangle", /\d/],
        ] as const) {
          const chart = page.getByRole("figure", { name: figureName });
          await chart.locator(series).last().hover();
          const tooltip = chart.locator(".recharts-default-tooltip");
          await expect(tooltip).toBeVisible();
          await expect(tooltip).toHaveCSS("background-color", "rgb(0, 0, 0)");
          await expect(
            tooltip.locator(".recharts-tooltip-item-value"),
          ).toHaveText(value);
          const path = info.outputPath(`tooltip-${series.slice(1)}.png`);
          await chart.screenshot({ path });
          await info.attach("Chart tooltip", {
            path,
            contentType: "image/png",
          });
        }
      }
      await page
        .getByRole("navigation")
        .getByRole("link", { name: "Pipeline", exact: true })
        .click();
      await expect(
        page.getByRole("region", { name: "New", exact: true }),
      ).toBeVisible();
      expect(
        await page
          .locator(".pipeline-board")
          .evaluate((board) => board.scrollWidth > board.clientWidth),
      ).toBe(viewport.width === 1280);
      const pipeline = info.outputPath(`pipeline-${theme}.png`);
      await page.screenshot({ path: pipeline, fullPage: true });
      await info.attach("pipeline", {
        path: pipeline,
        contentType: "image/png",
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(viewport.width);
    }
    const dark = themes.includes("dark");
    for (const [section, name] of [
      ["Organizations", "Northstar Studio"],
      ["Contacts", "Alex Morgan"],
      ["Deals", "Annual renewal"],
    ]) {
      await page
        .getByRole("navigation")
        .getByRole("link", { name: section, exact: true })
        .click();
      await page.getByRole("link", { name, exact: true }).first().click();
      await expect(
        page.getByRole("heading", { name, exact: true }),
      ).toBeVisible();
      await page
        .getByRole("button", { name: /^Edit (organization|contact|deal)$/ })
        .click();
      await expect(page.getByRole("dialog")).toBeVisible();
      if (dark) {
        await expect(page.getByRole("dialog")).toHaveCSS(
          "background-color",
          "rgb(0, 0, 0)",
        );
      }
      await expect(
        page.getByRole("dialog").getByRole("button", { name: /Save/ }),
      ).toBeInViewport();
      const path = info.outputPath(section.toLowerCase() + "-dialog.png");
      await page.screenshot({ path });
      await info.attach(section + " detail and dialog", {
        path,
        contentType: "image/png",
      });
      await page.keyboard.press("Escape");
    }
    if (dark) {
      await page
        .getByRole("navigation")
        .getByRole("link", { name: "Organizations" })
        .click();
      await page
        .getByLabel("Search organizations")
        .fill("Nothing matches this");
      await expect(
        page.getByRole("heading", { name: "No matching organizations" }),
      ).toBeVisible();
      services.expectedErrors.push({
        path: "/api/dashboard?recent_limit=10",
        status: 503,
      });
      await page.route(/\/api\/dashboard\?/, (route) =>
        route.fulfill({ status: 503, body: "Unavailable" }),
      );
      await page.goto(services.url);
      const error = page.getByRole("alert");
      await expect(error).toContainText("API unavailable");
      await expect(error).toHaveCSS("color", "rgb(255, 150, 175)");
    }
  });
}
