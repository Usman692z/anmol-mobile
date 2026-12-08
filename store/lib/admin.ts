import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { sessionDb } from "@/lib/supabase";

// Who is signed in, and are they in public.admins? Deduped per request.
export const getAdmin = cache(async () => {
  await connection(); // per-request: the auth client reads the clock
  const db = await sessionDb();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return { db, user: null, admin: false };
  const { data } = await db.schema("public").rpc("is_admin");
  return { db, user, admin: data === true };
});

// Every admin write goes through this. RLS ("admin all") enforces the same rule in the DB.
export async function requireAdmin() {
  const { db, admin } = await getAdmin();
  if (!admin) throw new Error("Admins only");
  return db;
}

export const ORDER_FLOW = ["pending", "confirmed", "shipped", "delivered"] as const;
export const STATUS_LABEL: Record<string, string> = {
  pending: "Pending", confirmed: "Confirmed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled",
};
export const STATUS_STYLE: Record<string, string> = {
  pending: "bg-gold-soft text-[#7a5a1f]", confirmed: "bg-brand-soft text-brand", shipped: "bg-blue-50 text-blue-700",
  delivered: "bg-success/10 text-success", cancelled: "bg-surface text-muted",
};

// Form helpers: blank → null, numbers parsed, checkboxes → boolean
export const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;
export const int = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? "").replace(/[^\d]/g, "");
  return v ? Number(v) : null;
};
export const bool = (f: FormData, k: string) => f.get(k) === "on";
export const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
