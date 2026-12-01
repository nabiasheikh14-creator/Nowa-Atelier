"use client";

import { useState } from "react";
import { call } from "./RoomTools";

/** Asks for the email, then says to check it. Says the same thing whether or not the email has a room. */
export function ForgotForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(form: HTMLFormElement) {
    const email = String(new FormData(form).get("email") ?? "").trim();
    setBusy(true);
    setError(null);
    try {
      await call("/api/account/forgot", "POST", { email });
      setSentTo(email);
    } catch (problem) {
      setError((problem as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <div className="reset-sent" role="status">
        <p>
          If <strong>{sentTo}</strong> has a room here, a link to choose a new password is on its way. It works once, for the next hour.
        </p>
        <p className="muted small">
          Nothing after a few minutes? Check spam, or <button type="button" className="text-button" onClick={() => setSentTo(null)}>try another email</button>.
        </p>
      </div>
    );
  }

  return (
    <form className="join-form" onSubmit={(event) => { event.preventDefault(); void submit(event.currentTarget); }}>
      <label className="tool-field">
        <span>Email</span>
        <input name="email" type="email" autoComplete="email" required maxLength={200} autoFocus />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="ink-button wide" type="submit" disabled={busy}>
        {busy ? "Sending…" : "Send me a reset link"}
      </button>
      <p className="muted small"><a href="/signin">Back to sign in</a></p>
    </form>
  );
}

/** Sets a new password from the emailed link, then goes to your room. */
export function ResetForm({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    const password = String(data.get("password") ?? "");
    if (password !== String(data.get("confirm") ?? "")) {
      setError("Those two passwords don't match.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await call<{ handle: string | null }>("/api/account/reset", "POST", { token, password });
      window.location.replace(`${window.location.origin}/${result.handle ? `@${result.handle}` : ""}`);
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="join-form" onSubmit={(event) => { event.preventDefault(); void submit(event.currentTarget); }}>
      <label className="tool-field">
        <span>New password <small>at least 8 characters</small></span>
        <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={200} autoFocus />
      </label>
      <label className="tool-field">
        <span>Type it again</span>
        <input name="confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="ink-button wide" type="submit" disabled={busy}>
        {busy ? "Saving…" : "Save and sign in"}
      </button>
      <p className="muted small">This signs you out on every other device.</p>
    </form>
  );
}
