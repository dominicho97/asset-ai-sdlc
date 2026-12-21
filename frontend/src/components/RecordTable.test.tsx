import { afterEach, it, expect, vi } from "vitest";
import {
  render,
  screen,
  cleanup,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ContactsPage } from "../pages/ContactsPage";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function mountContacts() {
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
  return fetch;
}

it("sorts contacts and links to the contact and organization", async () => {
  const fetch = mountContacts();
  expect(
    await screen.findByRole("link", { name: "Alex Fixture" }),
  ).toHaveAttribute("href", "/contacts/person");
  expect(screen.getByRole("link", { name: "Fixture Company" })).toHaveAttribute(
    "href",
    "/organizations/company",
  );
  fireEvent.click(screen.getByRole("button", { name: /Name/ }));
  await waitFor(() =>
    expect(fetch.mock.calls.at(-1)?.[0]).toContain("direction=desc"),
  );
});

it("combines the search and status and can clear an empty result", async () => {
  const fetch = mountContacts();
  fireEvent.change(await screen.findByLabelText("Search contacts"), {
    target: { value: "Alex" },
  });
  fireEvent.change(screen.getByLabelText("Filter by status"), {
    target: { value: "customer" },
  });
  expect(await screen.findByText("No matching contacts")).toBeVisible();
  const request = new URL(fetch.mock.calls.at(-1)![0], "http://localhost");
  expect(request.searchParams.get("q")).toBe("Alex");
  expect(request.searchParams.get("status")).toBe("customer");
  fireEvent.click(screen.getByText("Clear filters"));
  expect(
    await screen.findByRole("link", { name: "Alex Fixture" }),
  ).toBeVisible();
});
