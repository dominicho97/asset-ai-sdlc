import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SignIn } from "./SignIn";
import { signIn } from "./session";

vi.mock("./session", () => ({ signIn: vi.fn() }));
afterEach(cleanup);

it("submits labelled credentials and reports a failed sign-in", async () => {
  vi.mocked(signIn).mockResolvedValue("Email or password is incorrect.");
  render(<SignIn unavailable="" />);
  fireEvent.change(screen.getByLabelText("Email"), {
    target: { value: "alex@example.test" },
  });
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "wrong" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Email or password is incorrect.",
  );
  expect(signIn).toHaveBeenCalledWith("alex@example.test", "wrong");
});

it("shows an unavailable service without accepting a submission", () => {
  render(<SignIn unavailable="Sign-in is unavailable." />);
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Sign-in is unavailable.",
  );
  expect(screen.getByRole("button", { name: "Sign in" })).toBeDisabled();
});
