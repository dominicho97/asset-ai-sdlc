import { afterEach, expect, test, vi } from "vitest";
import { readTheme, saveTheme } from "./theme";

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

test.each([null, "system", "", "light", "dark"])(
  "restores a usable theme from %s",
  (stored) => {
    if (stored !== null)
      window.localStorage.setItem("accountable-theme", stored);
    expect(readTheme()).toBe(stored === "dark" ? "dark" : "light");
  },
);

test.each(["light", "dark"] as const)("saves %s", (theme) => {
  saveTheme(theme);
  expect(window.localStorage.getItem("accountable-theme")).toBe(theme);
});

test("can start and switch when storage access throws", () => {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Storage is unavailable", "SecurityError");
  });
  expect(readTheme()).toBe("light");
  expect(() => saveTheme("dark")).not.toThrow();
});
