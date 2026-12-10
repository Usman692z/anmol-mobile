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

export async function signInPassword(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const { error } = await (await sessionDb()).auth.signInWithPassword({ email, password });
  if (error) return { email, error: error.status === 429 ? "Too many attempts. Please wait a minute and try again." : "Wrong email or password. No password yet, or forgot it? Use “Forgot password?” below." };
  redirect(safeNext(form.get("next")));
}

export type PasswordState = { error?: string; saved?: boolean };

// Signed-in customer sets or changes their password (forgot password = sign in with a code, then set a new one here)
export async function setPassword(_: PasswordState, form: FormData): Promise<PasswordState> {
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  if (password !== form.get("confirm")) return { error: "The two passwords don't match." };
  const db = await sessionDb();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return { error: "Please sign in again." };
  const { error } = await db.auth.updateUser({ password });
  if (error) return { error: error.code === "same_password" ? "That is already your password." : error.message };
  return { saved: true };
}
