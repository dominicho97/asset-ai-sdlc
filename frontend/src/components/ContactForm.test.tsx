import { afterEach, it, expect, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ContactForm } from "./ContactForm";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("permits standalone contacts and prevents overlapping submissions", () => {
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
  fireEvent.change(screen.getByLabelText("Name (required)"), {
    target: { value: "Standalone" },
  });
  expect(screen.getByLabelText("Organization")).toHaveValue("");
  const submit = screen.getByRole("button", { name: "Save contact" });
  fireEvent.click(submit);
  fireEvent.click(submit);
  expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
  expect(
    fetch.mock.calls.filter((call) => call[1]?.method === "POST"),
  ).toHaveLength(1);
  expect(saved).not.toHaveBeenCalled();
});
