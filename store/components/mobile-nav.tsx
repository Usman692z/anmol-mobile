import Link from "next/link";
import { Home, LayoutGrid, Search, ShoppingCart, User } from "lucide-react";

const items = [
  { href: "/", label: "Home", Icon: Home },
  { href: "/categories", label: "Categories", Icon: LayoutGrid },
  { href: "/search", label: "Search", Icon: Search },
  { href: "/cart", label: "Cart", Icon: ShoppingCart },
  { href: "/account", label: "Account", Icon: User },
];

export function MobileNav() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      {items.map(({ href, label, Icon }) => (
        <Link key={href} href={href} className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted hover:text-ink">
          <Icon size={20} /> {label}
        </Link>
      ))}
    </nav>
  );
}
