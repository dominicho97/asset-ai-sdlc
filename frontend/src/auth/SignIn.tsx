import { useState, type FormEvent } from "react";
import { signIn } from "./session";
import "./sign-in.css";

export function SignIn({ unavailable }: { unavailable: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      setError(
        await signIn(
          String(form.get("email")).trim(),
          String(form.get("password")),
        ),
      );
    } catch {
      setError("Sign-in is unavailable. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="sign-in">
      <section className="sign-in-panel" aria-labelledby="sign-in-title">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            a
          </span>
          accountable
        </div>
        <h1 id="sign-in-title">Sign in</h1>
        <form onSubmit={submit}>
          <label>
            Email
            <input name="email" type="email" autoComplete="username" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          {(error || unavailable) && <p role="alert">{error || unavailable}</p>}
          <button
            type="submit"
            className="primary"
            disabled={busy || Boolean(unavailable)}
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </section>
    </main>
  );
}
