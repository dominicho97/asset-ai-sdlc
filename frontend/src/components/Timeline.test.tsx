import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { Timeline } from "./Timeline";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
test("labels generated stage history and keeps it read-only", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      Response.json({
        items: [
          {
            id: "event",
            kind: "stage",
            occurred_at: "2026-12-10T12:00:00Z",
            from_stage: "proposal",
            to_stage: "won",
            source: { resource: "deals", id: "deal", name: "Renewal" },
          },
        ],
      }),
    ),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <Timeline resource="contacts" id="contact" />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(await screen.findByText("Stage change")).toBeVisible();
  expect(screen.getByText("Proposal to Won")).toBeVisible();
  expect(screen.getByRole("link", { name: "Renewal" })).toHaveAttribute(
    "href",
    "/deals/deal#timeline",
  );
  expect(screen.queryByRole("button", { name: "Edit activity" })).toBeNull();
});
