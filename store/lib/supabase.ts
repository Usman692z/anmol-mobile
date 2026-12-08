/* eslint-disable @typescript-eslint/no-explicit-any -- ponytail: untyped DB, run `supabase gen types` when the schema settles */
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

// Cookie-less client for public, cacheable reads ("use cache" can't touch cookies)
export const publicDb = () =>
  createClient<any, "shop">(url, key, { db: { schema: "shop" }, auth: { persistSession: false, autoRefreshToken: false } });

// Per-request client carrying the signed-in customer's session
export async function sessionDb() {
  const store = await cookies();
  return createServerClient<any, "shop">(url, key, {
    db: { schema: "shop" },
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // called from a Server Component: proxy.ts refreshes the session instead
        }
      },
    },
  });
}
