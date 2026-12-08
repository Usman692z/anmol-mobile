import { BadgeCheck, Banknote, ShieldCheck, Truck } from "lucide-react";

const trust = [
  { Icon: BadgeCheck, title: "100% Original", text: "PTA approved & genuine" },
  { Icon: ShieldCheck, title: "Warranty", text: "On every phone" },
  { Icon: Truck, title: "All Pakistan", text: "Fast courier delivery" },
  { Icon: Banknote, title: "Cash on Delivery", text: "Pay when you receive" },
];

export async function SiteFooter() {
  "use cache"; // year is baked in at build time; refreshes on every deploy

  return (
    <footer className="mt-16 border-t border-line pb-20 md:pb-0">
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
      <div className="bg-ink py-6 text-center text-xs text-white/70">
        © {new Date().getFullYear()} Anmol Mobile · Abbottabad, Pakistan
      </div>
    </footer>
  );
}
