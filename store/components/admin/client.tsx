"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { BadgeDollarSign, BarChart3, BookOpen, Boxes, ExternalLink, FileText, Image as ImageIcon, LayoutDashboard, LayoutGrid, Package, PackagePlus, Receipt, ScanLine, ShieldCheck, Tags, Truck, Users, Wallet } from "lucide-react";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/pos", label: "Counter sale", icon: ScanLine },
  { href: "/admin/sales", label: "Sales & invoices", icon: FileText },
  { href: "/admin/orders", label: "Online orders", icon: Receipt },
  { href: "/admin/stock-in", label: "Stock in", icon: PackagePlus },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/khata", label: "Khata", icon: BookOpen },
  { href: "/admin/cashbook", label: "Cash book", icon: Wallet },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/prices", label: "Prices", icon: BadgeDollarSign },
  { href: "/admin/catalog", label: "Categories & brands", icon: Tags },
  { href: "/admin/banners", label: "Banners", icon: ImageIcon },
  { href: "/admin/delivery", label: "Delivery rates", icon: Truck },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/users", label: "Users", icon: ShieldCheck },
];

// Phone: a bottom bar with the everyday pages + "More" that opens every page as big tiles.
// Desktop: the full list in a sidebar.
const QUICK = ["/admin", "/admin/pos", "/admin/orders", "/admin/prices"];

export function AdminNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (href: string) => (href === "/admin" ? path === href : path.startsWith(href));
  const current = NAV.find((n) => active(n.href))?.label ?? "Admin";
  return (
    <>
      <aside className="sticky top-0 z-30 print:hidden border-b border-line bg-white md:h-screen md:w-64 md:overflow-y-auto md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-4 py-3 md:block md:px-5 md:py-6">
          <Link href="/admin" className="flex items-center gap-2">
            <Image src="/brand/anmol-mobile-wordmark.svg" alt="Anmol Mobile" width={92} height={30} unoptimized />
            <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">Admin</span>
          </Link>
          <span className="truncate pl-3 text-sm font-semibold md:hidden">{current}</span>
          <Link href="/" target="_blank" className="hidden items-center gap-1 text-xs text-muted hover:text-ink md:mt-4 md:flex">
            View store <ExternalLink size={12} aria-hidden />
          </Link>
        </div>
        <nav aria-label="Admin" className="hidden flex-col gap-1 px-3 pb-3 md:flex">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${active(href) ? "bg-brand-soft text-brand" : "text-muted hover:bg-surface hover:text-ink"}`}>
              <Icon size={18} strokeWidth={1.75} aria-hidden /> {label}
            </Link>
          ))}
        </nav>
      </aside>

      {/* phone: every page as tiles */}
      {open && (
        <div className="fixed inset-0 z-40 bg-ink/40 print:hidden md:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-x-0 bottom-16 max-h-[75vh] overflow-y-auto rounded-t-3xl bg-white p-4 pb-6" onClick={(e) => e.stopPropagation()}>
            <p className="mb-3 text-sm font-semibold text-muted">All pages</p>
            <div className="grid grid-cols-3 gap-2">
              {NAV.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active(href) ? "page" : undefined}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl p-3 text-center text-xs font-medium leading-tight ${active(href) ? "bg-brand-soft text-brand" : "bg-surface text-ink"}`}>
                  <Icon size={22} strokeWidth={1.75} aria-hidden /> {label}
                </Link>
              ))}
              <Link href="/" target="_blank" onClick={() => setOpen(false)}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-surface p-3 text-center text-xs font-medium leading-tight text-ink">
                <ExternalLink size={22} strokeWidth={1.75} aria-hidden /> View store
              </Link>
            </div>
          </div>
        </div>
      )}
      <nav aria-label="Admin quick" className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] print:hidden md:hidden">
        {NAV.filter((n) => QUICK.includes(n.href)).map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active(href) && !open ? "page" : undefined}
            className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${active(href) && !open ? "text-brand" : "text-muted"}`}>
            <Icon size={22} strokeWidth={1.75} aria-hidden /> {label.replace("Online orders", "Orders").replace("Counter sale", "Sale")}
          </Link>
        ))}
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
          className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${open ? "text-brand" : "text-muted"}`}>
          <LayoutGrid size={22} strokeWidth={1.75} aria-hidden /> More
        </button>
      </nav>
    </>
  );
}

// Disables itself while the form's server action runs
export function Submit({ children, className = "", confirm }: { children: React.ReactNode; className?: string; confirm?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending}
      onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}
      className={`inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-brand px-5 text-sm font-semibold text-white transition-[background-color,transform] hover:bg-brand-dark active:scale-[0.97] disabled:opacity-60 ${className}`}>
      {pending ? "Saving…" : children}
    </button>
  );
}

export function PrintButton() {
  return <button type="button" onClick={() => window.print()} className="inline-flex h-10 items-center rounded-full border border-line bg-white px-5 text-sm font-semibold hover:border-ink print:hidden">Print invoice</button>;
}
