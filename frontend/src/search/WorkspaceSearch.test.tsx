import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { api } from "../lib/api";
import { WorkspaceSearch } from "./WorkspaceSearch";

vi.mock("../lib/api", () => ({ api: vi.fn() }));
afterEach(cleanup);

function Location() {
  return <output>{useLocation().pathname}</output>;
}

function setup() {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter>
        <WorkspaceSearch />
        <Location />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return screen.getByRole("combobox", { name: "Search records" });
}

it("shows record type and navigates to the result with the keyboard", async () => {
  vi.mocked(api).mockResolvedValue({
    items: [{ id: "org-1", name: "Northstar", resource: "organizations" }],
  });
  const search = setup();
  fireEvent.change(search, { target: { value: "StAr" } });
  expect(
    await screen.findByRole("option", { name: "Northstar Organization" }),
  ).toBeVisible();
  fireEvent.keyDown(search, { key: "ArrowDown" });
  fireEvent.keyDown(search, { key: "Enter" });
  expect(screen.getByText("/organizations/org-1")).toBeVisible();
  expect(search).toHaveAttribute("aria-expanded", "false");
});

it("shows loading and errors without displaying results from the previous query", async () => {
  vi.mocked(api).mockImplementation((path) => {
    if (path.endsWith("first")) return new Promise(() => {});
    return Promise.reject(new Error("Unavailable"));
  });
  const search = setup();
  fireEvent.change(search, { target: { value: "first" } });
  expect(screen.getByText("Searching…")).toBeVisible();
  fireEvent.change(search, { target: { value: "second" } });
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Search is unavailable",
  );
  expect(screen.queryByRole("option")).not.toBeInTheDocument();
  fireEvent.keyDown(search, { key: "Escape" });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
