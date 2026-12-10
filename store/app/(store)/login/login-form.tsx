"use client";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { sendCode, signInPassword, verifyCode } from "./actions";

const field = "h-12 w-full rounded-xl border border-line px-4 text-[15px] outline-none focus:border-gold focus:ring-2 focus:ring-gold/30";

export function LoginForm({ next }: { next?: string }) {
  const [sent, send, sending] = useActionState(sendCode, {});
  const [checked, verify, verifying] = useActionState(verifyCode, {});
  const [pw, signIn, signingIn] = useActionState(signInPassword, {});
  const [editing, setEditing] = useState(false);
  const [mode, setMode] = useState<"code" | "password">("code");
  const [forgot, setForgot] = useState(false);

  const tabs = (
    <div role="tablist" className="mb-5 grid grid-cols-2 rounded-xl bg-surface p-1 text-sm font-semibold">
      {(["code", "password"] as const).map((m) => (
        <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setForgot(false); }}
          className={`h-10 rounded-lg ${mode === m ? "bg-white text-ink shadow-sm" : "text-muted"}`}>
          {m === "code" ? "Email code" : "Password"}
        </button>
      ))}
    </div>
  );

  if (mode === "password")
    return (
      <>
        {tabs}
        <form action={signIn} className="space-y-4">
          <input type="hidden" name="next" value={next ?? ""} />
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Email</span>
            <input name="email" type="email" required autoComplete="email" defaultValue={pw.email ?? sent.email} className={field} /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Password</span>
            <input name="password" type="password" required autoComplete="current-password" className={field} /></label>
          {pw.error && <p role="alert" className="text-sm text-sale">{pw.error}</p>}
          <Button size="lg" variant="dark" className="w-full" disabled={signingIn}>{signingIn ? "Signing in…" : "Sign in"}</Button>
          <button type="button" className="text-sm text-brand hover:underline" onClick={() => { setMode("code"); setForgot(true); setEditing(true); }}>Forgot password?</button>
        </form>
      </>
    );

  // forgot password: sign in with a code, land on Account → Password to set a new one
  const after = forgot ? "/account#password" : next ?? "";

  if (!sent.sent || editing)
    return (
      <>
        {tabs}
        {forgot && <p className="mb-4 rounded-xl bg-gold-soft p-3 text-sm">Forgot your password? Sign in with an email code, then set a new password in My account.</p>}
        <form action={(f) => { setEditing(false); send(f); }} className="space-y-4">
          <input type="hidden" name="next" value={after} />
          <label className="block"><span className="mb-1.5 block text-sm font-medium">Email</span>
            <input name="email" type="email" required autoComplete="email" defaultValue={sent.email ?? pw.email} className={field} /></label>
          {sent.error && <p role="alert" className="text-sm text-sale">{sent.error}</p>}
          <Button size="lg" variant="dark" className="w-full" disabled={sending}>{sending ? "Sending…" : "Send code"}</Button>
        </form>
      </>
    );

  return (
    <form action={verify} className="space-y-4">
      <p className="text-sm text-muted">We sent a sign-in code to <span className="font-medium text-ink">{sent.email}</span>. Check spam if you don&apos;t see it.</p>
      <input type="hidden" name="email" value={sent.email} />
      <input type="hidden" name="next" value={after} />
      <label className="block"><span className="mb-1.5 block text-sm font-medium">Code</span>
        <input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" maxLength={8} autoFocus
          className={`${field} text-center text-2xl tracking-[0.5em]`} /></label>
      {checked.error && <p role="alert" className="text-sm text-sale">{checked.error}</p>}
      <Button size="lg" variant="dark" className="w-full" disabled={verifying}>{verifying ? "Checking…" : "Sign in"}</Button>
      <div className="flex justify-between text-sm">
        <button type="button" className="text-brand hover:underline" onClick={() => setEditing(true)}>Use another email</button>
        <button type="submit" formAction={send} formNoValidate disabled={sending} className="text-brand hover:underline">
          {sending ? "Sending…" : "Resend code"}
        </button>
      </div>
    </form>
  );
}
