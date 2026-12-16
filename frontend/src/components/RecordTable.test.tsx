import { afterEach, it, expect, vi } from "vitest";
import { render, screen, cleanup, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ContactsPage } from "../pages/ContactsPage";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("combines search/status, sorts and links to records with a no-results action", async () => {
  const fetch = vi.fn(async (path: string) => {
    const url = new URL(path, "http://localhost");
    const items =
      url.searchParams.get("status") === "customer"
        ? []
        : [
            {
              id: "person",
              name: "Alex Fixture",
              status: "lead",
              email: null,
              organization_id: "company",
              organization_name: "Fixture Company",
            },
          ];
    return new Response(JSON.stringify({ items, total: items.length }));
  });
  vi.stubGlobal("fetch", fetch);
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter>
        <ContactsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(
    await screen.findByRole("link", { name: "Alex Fixture" }),
  ).toHaveAttribute("href", "/contacts/person");
  expect(screen.getByRole("link", { name: "Fixture Company" })).toHaveAttribute(
    "href",
    "/organizations/company",
  );
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /Name/ }));
  await waitFor(() =>
    expect(fetch.mock.calls.at(-1)?.[0]).toContain("direction=desc"),
  );
  await user.type(screen.getByLabelText("Search contacts"), "Alex");
  await user.selectOptions(
    screen.getByLabelText("Filter by status"),
    "customer",
  );
  expect(await screen.findByText("No matching contacts")).toBeVisible();
  const request = new URL(fetch.mock.calls.at(-1)![0], "http://localhost");
  expect(request.searchParams.get("q")).toBe("Alex");
  expect(request.searchParams.get("status")).toBe("customer");
  await user.click(screen.getByText("Clear filters"));
  expect(
    await screen.findByRole("link", { name: "Alex Fixture" }),
  ).toBeVisible();
});
