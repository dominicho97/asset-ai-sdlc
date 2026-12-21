import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { User } from "@supabase/supabase-js";
import type { Theme } from "../lib/theme";
import "./user-menu.css";

const options: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export function initials(user: Pick<User, "user_metadata" | "email">) {
  const metadata = user.user_metadata;
  const displayName = [metadata.display_name, metadata.full_name].find(
    (value) => typeof value === "string" && value.trim(),
  );
  const words = (displayName ?? user.email?.split("@")[0] ?? "")
    .trim()
    .split(/[.\s_-]+/u)
    .filter(Boolean);
  return (
    words
      .slice(0, 2)
      .map((word: string) => Array.from(word)[0])
      .join("")
      .toUpperCase() || "?"
  );
}

export function UserMenu({
  user,
  theme,
  chooseTheme,
  signOut,
}: {
  user: User;
  theme: Theme;
  chooseTheme: (theme: Theme) => void;
  signOut: () => Promise<string>;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (open)
      menu.current
        ?.querySelector<HTMLButtonElement>('[aria-checked="true"]')
        ?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const items = Array.from(
      menu.current?.querySelectorAll<HTMLButtonElement>("button") ?? [],
    );
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? items.length - 1
          : (index + (event.key === "ArrowDown" ? 1 : -1) + items.length) %
            items.length;
    items[next]?.focus();
  }

  async function leave() {
    close();
    setError("");
    try {
      setError(await signOut());
    } catch {
      setError("Could not sign out. Try again.");
    }
  }

  return (
    <div
      className="user-menu"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        className="user-menu-trigger"
        ref={button}
        aria-label="User menu"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {initials(user)}
      </button>
      {open && (
        <div
          ref={menu}
          className="user-menu-panel"
          id={menuId}
          role="menu"
          tabIndex={-1}
          aria-label="User menu"
          onKeyDown={onKeyDown}
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              tabIndex={-1}
              aria-checked={theme === option.value}
              onClick={() => {
                chooseTheme(option.value);
                close();
              }}
            >
              {option.label}
            </button>
          ))}
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            onClick={() => void leave()}
          >
            Sign out
          </button>
        </div>
      )}
      {error && (
        <p className="user-menu-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
