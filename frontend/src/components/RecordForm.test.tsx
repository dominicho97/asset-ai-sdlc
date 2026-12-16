import { afterEach, it, expect, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Name (required)"), "Acme");
  await user.click(screen.getByRole("button", { name: "Save organization" }));
  expect(await screen.findByText("Use a nonblank name")).toBeVisible();
  expect(screen.getByLabelText("Name (required)")).toHaveValue("Acme");
  expect(saved).not.toHaveBeenCalled();
});
it("asks before dismissing unsaved input", async () => {
  const close = vi.fn();
  render(<OrganizationForm onClose={close} onSaved={() => {}} />);
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Name (required)"), "Draft");
  await user.click(screen.getByText("Cancel"));
  expect(close).not.toHaveBeenCalled();
  await user.click(screen.getByText("Discard changes"));
  expect(close).toHaveBeenCalledOnce();
});
