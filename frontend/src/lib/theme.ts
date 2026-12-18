export type Theme = "light" | "dark";

const key = "accountable-theme";

export function readTheme(): Theme {
  try {
    return window.localStorage.getItem(key) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function saveTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(key, theme);
  } catch {
    // The current workspace still uses the selected theme.
  }
}
