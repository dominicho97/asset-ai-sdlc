import { afterEach, expect, test, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { readTheme, saveTheme, useTheme } from "./theme";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  cleanup();
  window.localStorage.clear();
});

test("System follows the device while an explicit theme takes precedence", () => {
  const media = new EventTarget();
  let dark = false;
  Object.defineProperty(media, "matches", { get: () => dark });
  vi.stubGlobal("matchMedia", () => media);
  const { result } = renderHook(useTheme);
  act(() => result.current.chooseTheme("system"));
  expect(result.current.effectiveTheme).toBe("light");
  act(() => {
    dark = true;
    media.dispatchEvent(new Event("change"));
  });
  expect(result.current.effectiveTheme).toBe("dark");
  act(() => result.current.chooseTheme("light"));
  expect(result.current.effectiveTheme).toBe("light");
});

test.each([null, "system", "", "light", "dark"])(
  "restores a usable theme from %s",
  (stored) => {
    if (stored !== null)
      window.localStorage.setItem("accountable-theme", stored);
    expect(readTheme()).toBe(
      stored === "dark" || stored === "system" ? stored : "light",
    );
  },
);

test.each(["light", "dark", "system"] as const)("saves %s", (theme) => {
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
