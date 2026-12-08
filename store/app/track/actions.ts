"use server";
import { publicDb } from "@/lib/supabase";
import type { TrackedOrder } from "@/lib/types";

export type TrackState = { order?: TrackedOrder; error?: string };

export async function trackOrder(_: TrackState, form: FormData): Promise<TrackState> {
  const { data, error } = await publicDb().rpc("track_order", {
    p_order_number: String(form.get("number") ?? ""),
    p_phone: String(form.get("phone") ?? ""),
  });
  if (error) return { error: "Something went wrong. Please try again." };
  return data ? { order: data as TrackedOrder } : { error: "No order found with that number and phone." };
}
