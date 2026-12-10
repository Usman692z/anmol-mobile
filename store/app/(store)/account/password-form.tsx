"use client";
import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { setPassword } from "../login/actions";

const field = "h-12 w-full rounded-xl border border-line px-4 text-[15px] outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";

export function PasswordForm() {
  const [state, save, saving] = useActionState(setPassword, {});
  const ref = useRef<HTMLFormElement>(null);
  // the page streams in after load, so the browser's own #password jump misses it
  useEffect(() => { if (location.hash === "#password") ref.current?.scrollIntoView({ block: "center" }); }, []);
  return (
    <form ref={ref} action={save} className="space-y-3 rounded-2xl border border-line bg-white p-5">
      <p className="text-sm text-muted">Set a password to sign in without waiting for an email code. Forgot it? Sign in with a code and set a new one here.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="mb-1.5 block text-sm font-medium">New password</span>
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className={field} /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium">Type it again</span>
          <input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={field} /></label>
      </div>
      {state.error && <p role="alert" className="text-sm text-sale">{state.error}</p>}
      {state.saved && <p role="status" className="text-sm font-medium text-success">Password saved. Next time you can sign in with it.</p>}
      <Button variant="dark" disabled={saving}>{saving ? "Saving…" : "Save password"}</Button>
    </form>
  );
}
