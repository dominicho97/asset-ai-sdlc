import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";

vi.mock("./pages/DashboardPage", () => ({ DashboardPage: () => null }));
vi.mock("./pages/PipelinePage", () => ({ PipelinePage: () => null }));
vi.mock("./pages/DealsPage", () => ({ DealsPage: () => null }));
vi.mock("./pages/ContactsPage", () => ({ ContactsPage: () => null }));
vi.mock("./pages/OrganizationsPage", () => ({ OrganizationsPage: () => null }));

vi.mock("./auth/session", () => {
  const state = {
    loading: false,
    error: "",
    session: {
      user: { id: "alex", email: "alex@example.test", user_metadata: {} },
    },
  };
  return {
    subscribe: () => () => {},
    getSessionState: () => state,
    initializeSession: async () => {},
    signOut: async () => "",
    accessToken: () => undefined,
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

let teardown: () => void;
beforeAll(async () => {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Storage is unavailable", "SecurityError");
  });
  const root = document.createElement("div");
  root.id = "root";
  document.body.append(root);
  window.history.replaceState(null, "", "/unknown");
  const { unmount } = await import("./main");
  await screen.findByRole("navigation");
  teardown = () => {
    act(unmount);
    root.remove();
  };
});

test("starts the workspace, switches themes without storage and keeps the fixture light", async () => {
  try {
    expect(screen.getByRole("navigation")).toHaveTextContent("Organizations");
    const toggle = screen.getByRole("button", { name: "User menu" });
    expect(toggle.closest("[data-theme]")).toHaveAttribute(
      "data-theme",
      "light",
    );
    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Dark" }));
    expect(toggle.closest("[data-theme]")).toHaveAttribute(
      "data-theme",
      "dark",
    );
    fireEvent.click(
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
    teardown();
  }
}, 20000);
