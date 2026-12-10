"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useFormStatus } from "react-dom";
import { BadgeDollarSign, BarChart3, BookOpen, Boxes, ExternalLink, FileText, Image as ImageIcon, LayoutDashboard, Package, PackagePlus, Receipt, ScanLine, Tags, Truck, Users, Wallet } from "lucide-react";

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
];

export function AdminNav() {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === href : path.startsWith(href));
  return (
    <aside className="sticky top-0 z-30 print:hidden border-b border-line bg-white md:h-screen md:w-64 md:overflow-y-auto md:shrink-0 md:border-b-0 md:border-r">
      <div className="flex items-center justify-between px-4 py-3 md:block md:px-5 md:py-6">
        <Link href="/admin" className="flex items-center gap-2">
          <Image src="/brand/anmol-mobile-wordmark.svg" alt="Anmol Mobile" width={92} height={30} unoptimized />
          <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">Admin</span>
        </Link>
        <Link href="/" target="_blank" className="flex items-center gap-1 text-xs text-muted hover:text-ink md:mt-4">
          View store <ExternalLink size={12} aria-hidden />
        </Link>
      </div>
      <nav aria-label="Admin" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:px-3">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${active(href) ? "bg-brand-soft text-brand" : "text-muted hover:bg-surface hover:text-ink"}`}>
            <Icon size={18} strokeWidth={1.75} aria-hidden /> {label}
          </Link>
        ))}
      </nav>
    </aside>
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
