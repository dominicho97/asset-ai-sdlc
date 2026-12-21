import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { User } from "@supabase/supabase-js";
import { initials, UserMenu } from "./UserMenu";

afterEach(cleanup);

it("uses the display name and falls back to the email local part", () => {
  expect(
    initials({
      user_metadata: { display_name: "Alex Rivera" },
      email: "a@example.test",
    }),
  ).toBe("AR");
  expect(initials({ user_metadata: {}, email: "sam.lee@example.test" })).toBe(
    "SL",
  );
});

it("supports keyboard selection and sign-out", async () => {
  const chooseTheme = vi.fn();
  const signOut = vi.fn().mockResolvedValue("");
  render(
    <UserMenu
      user={{ user_metadata: {}, email: "sam@example.test" } as User}
      theme="light"
      chooseTheme={chooseTheme}
      signOut={signOut}
    />,
  );
  const trigger = screen.getByRole("button", { name: "User menu" });
  fireEvent.keyDown(trigger, { key: "ArrowDown" });
  const light = screen.getByRole("menuitemradio", { name: "Light" });
  expect(light).toHaveFocus();
  expect(light).toHaveAttribute("aria-checked", "true");
  fireEvent.keyDown(light, { key: "ArrowDown" });
  const dark = screen.getByRole("menuitemradio", { name: "Dark" });
  expect(dark).toHaveFocus();
  fireEvent.click(dark);
  expect(chooseTheme).toHaveBeenCalledWith("dark");
  expect(trigger).toHaveFocus();
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));
  await waitFor(() => expect(signOut).toHaveBeenCalledOnce());
});
