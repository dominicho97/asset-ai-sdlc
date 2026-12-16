import { afterEach, it, expect, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ContactForm } from "./ContactForm";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("permits standalone contacts and prevents overlapping submissions", async () => {
  const saved = vi.fn();
  const fetch = vi.fn((path: string, options?: RequestInit) =>
    options?.method === "POST"
      ? new Promise<Response>(() => {})
      : Promise.resolve(new Response(JSON.stringify({ items: [] }))),
  );
  vi.stubGlobal("fetch", fetch);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ContactForm onClose={() => {}} onSaved={saved} />
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Name (required)"), "Standalone");
  expect(screen.getByLabelText("Organization")).toHaveValue("");
  await user.dblClick(screen.getByRole("button", { name: "Save contact" }));
  expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
  expect(
    fetch.mock.calls.filter((call) => call[1]?.method === "POST"),
  ).toHaveLength(1);
  expect(saved).not.toHaveBeenCalled();
});
