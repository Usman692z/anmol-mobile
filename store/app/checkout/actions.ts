"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionDb } from "@/lib/supabase";

export type CheckoutState = { error?: string };

export async function placeOrder(_: CheckoutState, form: FormData): Promise<CheckoutState> {
  let items: unknown;
  try {
    items = JSON.parse(String(form.get("items") ?? "[]"));
  } catch {
    return { error: "Your cart could not be read. Please refresh and try again." };
  }
  const phone = String(form.get("phone") ?? "");
  // the RPC takes one address string: "street, area, province"
  const address = ["street", "area", "province"].map((k) => String(form.get(k) ?? "").trim()).filter(Boolean).join(", ");

  // session client so a signed-in customer's order is linked to their account
  const db = await sessionDb();
  const { data, error } = await db.rpc("place_order", {
    p_name: form.get("name"), p_phone: phone, p_city: form.get("city"),
    p_address: address, p_notes: form.get("notes"), p_items: items,
  });
  if (error) return { error: error.message };

  const order = (data as { order_number: string }[])[0];
  // lets /order/[number] show the order without putting the phone number in the URL
  (await cookies()).set("last_order", `${order.order_number}|${phone}`, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24, path: "/" });
  redirect(`/order/${order.order_number}`);
}
