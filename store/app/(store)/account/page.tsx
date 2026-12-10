import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CircleHelp, Headset, Heart, MapPin, Package, ShoppingBag } from "lucide-react";
import { formatPKR } from "@/lib/format";
import { waLink } from "@/lib/shop";
import { sessionDb } from "@/lib/supabase";
import { signOut } from "../login/actions";
import { PasswordForm } from "./password-form";

const STATUS: Record<string, string> = {
  pending: "bg-gold-soft text-ink", confirmed: "bg-brand-soft text-brand", shipped: "bg-blue-50 text-blue-700",
  delivered: "bg-success/10 text-success", cancelled: "bg-surface text-muted line-through",
};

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
  await connection(); // per-request: the auth client reads the clock
  const db = await sessionDb();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect("/login?next=/account");

  // RLS returns only this customer's orders
  const { data: orders } = await db.from("orders").select("order_number, status, total, created_at").order("created_at", { ascending: false });

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-4 rounded-3xl bg-brand p-5 text-white md:p-7">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gold text-xl font-bold uppercase text-ink">{user.email?.[0] ?? "A"}</span>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold tracking-tight md:text-2xl">My account</h1>
          <p className="truncate text-sm text-white/75">{user.email}</p>
        </div>
        <form action={signOut}><button className="h-9 rounded-full border border-white/40 px-4 text-sm font-semibold hover:bg-white/10">Sign out</button></form>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { Icon: Package, label: "Track order", href: "/track" }, { Icon: Heart, label: "Wishlist", href: "/wishlist" },
          { Icon: ShoppingBag, label: "Cart", href: "/cart" }, { Icon: Headset, label: "Support", href: waLink("Hi Anmol Mobile, I need help with my order.") },
          { Icon: MapPin, label: "Visit store", href: "/store" }, { Icon: CircleHelp, label: "Help", href: "/faq" },
        ].map(({ Icon, label, href }) => (
          <Link key={label} href={href} className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-white p-4 text-center text-sm font-medium hover:border-brand hover:text-brand">
            <Icon size={24} strokeWidth={1.5} className="text-brand" aria-hidden /> {label}
          </Link>
        ))}
      </div>

      <section aria-labelledby="orders">
        <h2 id="orders" className="mb-4 text-xl font-bold tracking-tight">My orders</h2>
        {orders?.length ? (
          <ul className="space-y-3">
            {orders.map((o) => (
              <li key={o.order_number} className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white px-5 py-4 text-sm">
                <div>
                  <p className="font-bold">{o.order_number}</p>
                  <p className="text-muted">{new Date(o.created_at).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${STATUS[o.status] ?? "bg-surface"}`}>{o.status}</span>
                <span className="font-bold">{formatPKR(o.total)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl bg-surface p-6 text-sm text-muted">No orders yet. Orders you place while signed in show up here.</p>
        )}
      </section>

      <section id="password" aria-labelledby="pw" className="scroll-mt-24">
        <h2 id="pw" className="mb-4 text-xl font-bold tracking-tight">Password</h2>
        <PasswordForm />
      </section>
    </div>
  );
}
