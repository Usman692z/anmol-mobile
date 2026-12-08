import Link from "next/link";
import { Home, LayoutGrid, MapPin, User } from "lucide-react";
import { CartLink } from "./store-buttons";

const cls = "flex flex-col items-center gap-0.5 py-2 text-[11px] text-muted hover:text-ink";

export function MobileNav() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <Link href="/" className={cls}><Home size={20} strokeWidth={1.75} />Home</Link>
      <Link href="/categories" className={cls}><LayoutGrid size={20} strokeWidth={1.75} />Categories</Link>
      <CartLink withLabel className={cls} />
      <Link href="/store" className={cls}><MapPin size={20} strokeWidth={1.75} />Store</Link>
      <Link href="/account" className={cls}><User size={20} strokeWidth={1.75} />Account</Link>
    </nav>
  );
}
