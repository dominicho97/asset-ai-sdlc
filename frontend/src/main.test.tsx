import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("starts the workspace and links to the board fixture", async () => {
  const root = document.createElement("div");
  root.id = "root";
  document.body.append(root);
  window.history.replaceState(null, "", "/unknown");
  const { unmount } = await import("./main");
  try {
    expect(await screen.findByRole("navigation")).toHaveTextContent(
      "Organizations",
    );
    screen.getByRole("link", { name: "Open board feasibility check" }).click();
    expect(
      await screen.findByRole("heading", { name: "Pipeline interactions" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Move A" })).toBeVisible();
    expect(screen.getByLabelText("Saved order")).toHaveTextContent(
      '"New":["A","B","C"]',
    );
  } finally {
    act(unmount);
    root.remove();
  }
}, 20000);
