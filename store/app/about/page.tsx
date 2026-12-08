import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { SHOP } from "@/lib/shop";

export const metadata = { title: "About us" };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-4xl font-semibold tracking-tight">About {SHOP.name}</h1>
      <div className="mt-6 space-y-4 text-lg leading-relaxed text-muted">
        <p>{SHOP.name} has been Abbottabad&apos;s trusted mobile phone shop since {SHOP.since}. From our shop in Cantt Plaza we sell new and used smartphones, tablets, smartwatches and accessories from Apple, Samsung, Xiaomi, Infinix, Tecno, Vivo, Oppo, Realme, Google and OnePlus.</p>
        <p>Every phone is checked before it leaves the shop, and our team is here to help after you buy. Order online with Cash on Delivery anywhere in Pakistan, or visit us to see the phones in person.</p>
      </div>
      <div className="mt-8 flex gap-3">
        <Link href="/category/mobiles" className={buttonClass({ variant: "dark" })}>Shop mobiles</Link>
        <Link href="/store" className={buttonClass({ variant: "outline" })}>Visit our store</Link>
      </div>
    </div>
  );
}
