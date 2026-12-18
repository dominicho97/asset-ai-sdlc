import { act, cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("starts the workspace, switches themes without storage and keeps the fixture light", async () => {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Storage is unavailable", "SecurityError");
  });
  const user = userEvent.setup();
  const root = document.createElement("div");
  root.id = "root";
  document.body.append(root);
  window.history.replaceState(null, "", "/unknown");
  const { unmount } = await import("./main");
  try {
    expect(await screen.findByRole("navigation")).toHaveTextContent(
      "Organizations",
    );
    const toggle = screen.getByRole("button", {
      name: "Dark mode",
      pressed: false,
    });
    expect(toggle.closest("[data-theme]")).toHaveAttribute(
      "data-theme",
      "light",
    );
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(toggle.closest("[data-theme]")).toHaveAttribute(
      "data-theme",
      "dark",
    );
    await user.click(
      screen.getByRole("link", { name: "Open board feasibility check" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Pipeline interactions" }),
    ).toBeVisible();
    expect(screen.getByRole("main").closest("[data-theme]")).toHaveAttribute(
      "data-theme",
      "light",
    );
    expect(screen.getByRole("button", { name: "Move A" })).toBeVisible();
    expect(screen.getByLabelText("Saved order")).toHaveTextContent(
      '"New":["A","B","C"]',
    );
  } finally {
    act(unmount);
    root.remove();
  }
}, 20000);
