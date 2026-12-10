import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { AdminNav } from "@/components/admin/client";
import { getAdmin } from "@/lib/admin";
import { signOut } from "../(store)/login/actions";

export const metadata = { title: { default: "Admin", template: "%s · Admin | Anmol Mobile" }, robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}

// Signed out → login. Signed in but not an admin → only this notice: no menu, no page, no data.
async function Gate({ children }: { children: React.ReactNode }) {
  const { user, admin } = await getAdmin();
  if (!user) redirect("/login?next=/admin");
  if (!admin)
    return (
      <div className="min-h-screen bg-surface px-4 pt-16">
        <div className="mx-auto max-w-md rounded-2xl border border-line bg-white p-8 text-center">
          <ShieldAlert className="mx-auto text-brand" size={36} strokeWidth={1.5} aria-hidden />
          <h1 className="mt-3 text-xl font-bold">Admins only</h1>
          <p className="mt-2 text-sm text-muted">{user.email} is signed in but isn&apos;t an admin. Ask the shop owner to add this account.</p>
          <div className="mt-6 flex justify-center gap-2">
            <Link href="/" className="inline-flex h-10 items-center rounded-full border border-line px-5 text-sm font-semibold">Go to store</Link>
            <form action={signOut}><button className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-sm font-semibold text-white">Sign out</button></form>
          </div>
        </div>
      </div>
    );
  return (
    <div className="min-h-screen bg-surface md:flex">
      <AdminNav />
      <main className="min-w-0 flex-1 px-4 pb-24 pt-6 md:px-8 md:py-8">
        <div className="mb-4 flex justify-end text-xs text-muted print:hidden">
          <span className="truncate">{user.email}</span>
          <form action={signOut} className="ml-3"><button className="font-semibold text-ink hover:text-brand">Sign out</button></form>
        </div>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" />}>{children}</Suspense>
      </main>
    </div>
  );
}
