import { useState, useSyncExternalStore } from "react";

export type Theme = "light" | "dark" | "system";

const key = "accountable-theme";

export function readTheme(): Theme {
  try {
    const stored = window.localStorage.getItem(key);
    return stored === "dark" || stored === "system" ? stored : "light";
  } catch {
    return "light";
  }
}

const systemQuery = "(prefers-color-scheme: dark)";

function systemTheme() {
  return window.matchMedia?.(systemQuery).matches ? "dark" : "light";
}

function subscribeToSystem(listener: () => void) {
  const media = window.matchMedia?.(systemQuery);
  media?.addEventListener("change", listener);
  return () => media?.removeEventListener("change", listener);
}

export function useTheme() {
  const [theme, setTheme] = useState(readTheme);
  const device = useSyncExternalStore(subscribeToSystem, systemTheme);

  function chooseTheme(next: Theme) {
    setTheme(next);
    saveTheme(next);
  }

  return {
    theme,
    effectiveTheme: theme === "system" ? device : theme,
    chooseTheme,
  };
}

export function saveTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(key, theme);
  } catch {
    // The current workspace still uses the selected theme.
  }
}
