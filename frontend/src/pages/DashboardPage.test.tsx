import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { DashboardPage } from "./DashboardPage";

vi.mock("recharts", () => ({
  ResponsiveContainer: () => null,
  Area: () => null,
  Bar: () => null,
  BarChart: () => null,
  CartesianGrid: () => null,
  Line: () => null,
  ComposedChart: () => null,
  Tooltip: () => null,
  XAxis: () => null,
  YAxis: () => null,
}));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
test("exposes loading, chart summaries and empty work lists", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      Response.json({
        today: "2026-12-10",
        metrics: {
          open_value_cents: 0,
          expected_revenue_cents: 0,
          won_this_month_cents: 0,
          won_this_month_count: 0,
        },
        months: [{ month: "2026-12", won_value_cents: 0, won_count: 0 }],
        pipeline: [],
        follow_ups: [],
        recent_activity: [],
        recent_total: 0,
      }),
    ),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DashboardPage />
    </QueryClientProvider>,
  );
  expect(screen.getByRole("status")).toHaveTextContent("Loading dashboard");
  expect(
    await screen.findByRole("figure", {
      name: /Revenue won by month: December 2026 USD/,
    }),
  ).toBeVisible();
  expect(
    screen.getByRole("figure", { name: /Deals won by month: December 2026 0/ }),
  ).toBeVisible();
  expect(
    screen.getByRole("heading", { name: "Expected revenue" }),
  ).toBeVisible();
  expect(screen.queryByText(/conversion rate/i)).toBeNull();
  expect(screen.getByText("No outstanding follow-ups.")).toBeVisible();
  expect(screen.getByText("No activity yet.")).toBeVisible();
});

test("dashboard retries an unavailable service and loads additional activity", async () => {
  let offline = true;
  const fetch = vi.fn(async (url: string) => {
    if (offline)
      return Response.json({ message: "Unavailable" }, { status: 500 });
    if (!url.includes("/dashboard")) return Response.json({ items: [] });
    const limit = Number(
      new URL(url, "http://localhost").searchParams.get("recent_limit"),
    );
    return Response.json({
      today: "2026-12-10",
      metrics: {
        open_value_cents: 500,
        expected_revenue_cents: 250,
        won_this_month_cents: 2500,
        won_this_month_count: 1,
      },
      months: [{ month: "2026-12", won_value_cents: 2500, won_count: 1 }],
      pipeline: [{ stage: "proposal", value_cents: 500, count: 1 }],
      follow_ups: [],
      recent_activity: Array.from({ length: limit }, (_, index) => ({
        id: "event" + index,
        kind: "activity",
        type: "email",
        description: "Activity " + (index + 1),
        occurred_at: "2026-12-10T00:00:00Z",
        source: { id: "contact", name: "Jo Smith", resource: "contacts" },
      })),
      recent_total: 20,
    });
  });
  vi.stubGlobal("fetch", fetch);
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(
    await screen.findByRole("heading", { name: "API unavailable" }),
  ).toBeVisible();
  offline = false;
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Activity 10")).toBeVisible();
  expect(screen.getByText(/Proposal/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Show more" }));
  expect(await screen.findByText("Activity 20")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Add deal" }));
  expect(screen.getByRole("dialog")).toHaveTextContent("Add deal");
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});
