"use client";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { sendCode, verifyCode } from "./actions";

const field = "h-12 w-full rounded-xl border border-line px-4 text-[15px] outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";

export function LoginForm({ next }: { next?: string }) {
  const [sent, send, sending] = useActionState(sendCode, {});
  const [checked, verify, verifying] = useActionState(verifyCode, {});
  const [editing, setEditing] = useState(false);

  if (!sent.sent || editing)
    return (
      <form action={(f) => { setEditing(false); send(f); }} className="space-y-4">
        <label className="block"><span className="mb-1.5 block text-sm font-medium">Email</span>
          <input name="email" type="email" required autoComplete="email" defaultValue={sent.email} className={field} /></label>
        {sent.error && <p role="alert" className="text-sm text-sale">{sent.error}</p>}
        <Button size="lg" variant="dark" className="w-full" disabled={sending}>{sending ? "Sending…" : "Send code"}</Button>
      </form>
    );

  return (
    <form action={verify} className="space-y-4">
      <p className="text-sm text-muted">We sent a 6-digit code to <span className="font-medium text-ink">{sent.email}</span>. Check spam if you don&apos;t see it.</p>
      <input type="hidden" name="email" value={sent.email} />
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="block"><span className="mb-1.5 block text-sm font-medium">Code</span>
        <input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} autoFocus
          className={`${field} text-center text-2xl tracking-[0.5em]`} /></label>
      {checked.error && <p role="alert" className="text-sm text-sale">{checked.error}</p>}
      <Button size="lg" variant="dark" className="w-full" disabled={verifying}>{verifying ? "Checking…" : "Sign in"}</Button>
      <div className="flex justify-between text-sm">
        <button type="button" className="text-gold-dark hover:underline" onClick={() => setEditing(true)}>Use another email</button>
        <button type="submit" formAction={send} formNoValidate disabled={sending} className="text-gold-dark hover:underline">
          {sending ? "Sending…" : "Resend code"}
        </button>
      </div>
    </form>
  );
}
