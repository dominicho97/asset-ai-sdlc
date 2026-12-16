import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { FollowUps, type FollowUp } from "./FollowUps";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
test("shows follow-up status and source and allows an explicit retry", async () => {
  const send = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ error: { message: "Try again" } }, { status: 500 }),
    )
    .mockResolvedValueOnce(Response.json({ item: {} }));
  vi.stubGlobal("fetch", send);
  const items: FollowUp[] = [
    {
      id: "one",
      kind: "activity",
      type: "call",
      description: "Confirm renewal",
      occurred_at: "2026-12-09T12:00:00Z",
      follow_up_date: "2026-12-09",
      completed_at: null,
      overdue: true,
      source: { resource: "contacts", id: "person", name: "Alex" },
    },
  ];
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <FollowUps items={items} today="2026-12-10" />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(screen.getByText(/Overdue/)).toBeVisible();
  expect(screen.getByRole("link", { name: "Alex" })).toHaveAttribute(
    "href",
    "/contacts/person#timeline",
  );
  const user = userEvent.setup();
  const complete = screen.getByRole("button", {
    name: "Complete Confirm renewal",
  });
  await user.click(complete);
  expect(await screen.findByRole("alert")).toHaveTextContent("Try again");
  await user.click(complete);
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls[1][1].body).toBe('{"completed":true}');
});
