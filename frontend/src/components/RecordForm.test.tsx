import { afterEach, it, expect, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { OrganizationForm } from "./OrganizationForm";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("retains input and shows inline API errors after a failed save", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            message: "Check the highlighted fields",
            fields: { name: "Use a nonblank name" },
          },
        }),
        { status: 422 },
      ),
    ),
  );
  const saved = vi.fn();
  render(<OrganizationForm onClose={() => {}} onSaved={saved} />);
  fireEvent.change(screen.getByLabelText("Name (required)"), {
    target: { value: "Acme" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save organization" }));
  expect(await screen.findByText("Use a nonblank name")).toBeVisible();
  expect(screen.getByLabelText("Name (required)")).toHaveValue("Acme");
  expect(saved).not.toHaveBeenCalled();
});
it("asks before dismissing unsaved input", () => {
  const close = vi.fn();
  render(<OrganizationForm onClose={close} onSaved={() => {}} />);
  fireEvent.change(screen.getByLabelText("Name (required)"), {
    target: { value: "Draft" },
  });
  fireEvent.click(screen.getByText("Cancel"));
  expect(close).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("Discard changes"));
  expect(close).toHaveBeenCalledOnce();
});
