import Link from "next/link";
import { BadgeCheck, Banknote, ShieldCheck, Truck } from "lucide-react";
import { SHOP, waLink } from "@/lib/shop";

const trust = [
  { Icon: BadgeCheck, title: "Genuine products", text: `Trusted in Abbottabad since ${SHOP.since}` },
  { Icon: ShieldCheck, title: "Warranty", text: "Shown on every product" },
  { Icon: Truck, title: "All Pakistan", text: "Courier delivery to your door" },
  { Icon: Banknote, title: "Cash on Delivery", text: "Pay when you receive" },
];

const columns = [
  { title: "Shop", links: [["Mobiles", "/category/mobiles"], ["Used phones", "/category/mobiles?condition=used"], ["Deals", "/deals"], ["All categories", "/categories"]] },
  { title: "Help", links: [["Track your order", "/track"], ["FAQ", "/faq"], ["Shipping & delivery", "/policies/shipping"], ["Warranty & returns", "/policies/warranty-returns"]] },
  { title: "Company", links: [["About us", "/about"], ["Visit our store", "/store"], ["Privacy policy", "/policies/privacy"], ["Terms of sale", "/policies/terms"]] },
];

export async function SiteFooter() {
  "use cache"; // year is baked in at build time; refreshes on every deploy
  return (
    <footer className="mt-20 border-t border-line pb-20 md:pb-0">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 md:grid-cols-4">
        {trust.map(({ Icon, title, text }) => (
          <div key={title} className="flex items-center gap-3">
            <Icon className="shrink-0 text-gold-dark" size={26} strokeWidth={1.5} />
            <div>
              <p className="text-sm font-semibold">{title}</p>
              <p className="text-xs text-muted">{text}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-surface">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-10 text-sm md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <p className="font-semibold">{SHOP.name}</p>
            <p className="mt-2 text-muted">{SHOP.address}</p>
            <p className="mt-3 flex flex-col gap-1">
              <a href={`tel:${SHOP.phoneTel}`} className="hover:text-gold-dark">Call {SHOP.phoneDisplay}</a>
              <a href={waLink()} className="hover:text-gold-dark">WhatsApp</a>
              <a href={SHOP.facebook} className="hover:text-gold-dark">Facebook</a>
            </p>
          </div>
          {columns.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="font-semibold">{c.title}</p>
              <ul className="mt-2 space-y-1.5 text-muted">
                {c.links.map(([label, href]) => <li key={href}><Link href={href} className="hover:text-ink">{label}</Link></li>)}
              </ul>
            </nav>
          ))}
        </div>
        <p className="border-t border-line py-5 text-center text-xs text-muted">© {new Date().getFullYear()} {SHOP.name} · Abbottabad, Pakistan</p>
      </div>
    </footer>
  );
}
