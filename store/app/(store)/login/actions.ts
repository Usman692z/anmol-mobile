"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { sessionDb } from "@/lib/supabase";

export type LoginState = { email?: string; error?: string; sent?: boolean };

const safeNext = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/account";
};

export async function sendCode(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Please enter a valid email address." };
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const emailRedirectTo = `${origin}/auth/callback?next=${encodeURIComponent(safeNext(form.get("next")))}`;
  const { error } = await (await sessionDb()).auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo } });
  if (error) return { email, error: error.status === 429 ? "Too many attempts. Please wait a minute and try again." : error.message };
  return { email, sent: true };
}

export async function verifyCode(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const token = String(form.get("code") ?? "").replace(/\D/g, "");
  const { error } = await (await sessionDb()).auth.verifyOtp({ email, token, type: "email" });
  if (error) return { email, sent: true, error: "That code is wrong or expired. Check the latest email or send a new code." };
  redirect(safeNext(form.get("next")));
}

export async function signOut() {
  await (await sessionDb()).auth.signOut();
  redirect("/");
}
