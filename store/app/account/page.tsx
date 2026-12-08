import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Heart, MapPin, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPKR } from "@/lib/format";
import { sessionDb } from "@/lib/supabase";
import { signOut } from "../login/actions";

export const metadata = { title: "My account", robots: { index: false } };

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-surface" />}>
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const db = await sessionDb();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login?next=/account");

  // RLS returns only this customer's orders
  const { data: orders } = await db.from("orders").select("order_number, status, total, created_at").order("created_at", { ascending: false });

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">My account</h1>
          <p className="mt-1 text-muted">{user.email}</p>
        </div>
        <form action={signOut}><Button variant="outline" size="sm">Sign out</Button></form>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[{ Icon: Package, label: "Track an order", href: "/track" }, { Icon: Heart, label: "Wishlist", href: "/wishlist" }, { Icon: MapPin, label: "Visit store", href: "/store" }].map(({ Icon, label, href }) => (
          <Link key={href} href={href} className="flex flex-col items-center gap-2 rounded-2xl bg-surface p-4 text-center text-sm font-medium hover:bg-gold-soft">
            <Icon size={24} strokeWidth={1.5} /> {label}
          </Link>
        ))}
      </div>

      <section aria-labelledby="orders">
        <h2 id="orders" className="mb-4 text-xl font-semibold">My orders</h2>
        {orders?.length ? (
          <ul className="divide-y divide-line rounded-2xl border border-line">
            {orders.map((o) => (
              <li key={o.order_number} className="flex items-center justify-between gap-4 px-5 py-4 text-sm">
                <div>
                  <p className="font-medium">{o.order_number}</p>
                  <p className="text-muted">{new Date(o.created_at).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}</p>
                </div>
                <span className="rounded-full bg-surface px-3 py-1 capitalize">{o.status}</span>
                <span className="font-semibold">{formatPKR(o.total)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl bg-surface p-6 text-sm text-muted">No orders yet. Orders you place while signed in show up here.</p>
        )}
      </section>
    </div>
  );
}
