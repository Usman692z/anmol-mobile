import Link from "next/link";
import { SHOP, waLink } from "@/lib/shop";

export const metadata = { title: "FAQ" };

const faqs: [string, React.ReactNode][] = [
  ["How do I pay?", "Cash on Delivery: you pay the courier when the phone arrives. No advance payment is needed."],
  ["Do you deliver to my city?", <>Yes, we deliver all over Pakistan by courier. The delivery charge for your city is shown at checkout before you place the order.</>],
  ["How long does delivery take?", "Usually 2–5 working days after we confirm your order. Abbottabad orders can be delivered the same day."],
  ["How will I know my order is confirmed?", <>We call or WhatsApp you on the number you gave at checkout. You can also check the status anytime on <Link href="/track" className="text-gold-dark underline">Track order</Link>.</>],
  ["Are the phones original? Are they PTA approved?", "Yes, we only sell genuine phones. PTA status and warranty are written on each product page; ask us on WhatsApp if anything is unclear."],
  ["What does \"Used\" or \"Open box\" mean?", "Used phones have been owned before and are checked by our team. Open box phones are unused but the box has been opened. The condition is shown on every product."],
  ["Can I return a phone?", <>See our <Link href="/policies/warranty-returns" className="text-gold-dark underline">warranty & returns policy</Link>. Check your phone at delivery and tell us about any problem right away.</>],
  ["Do I need an account to order?", <>No. You can order as a guest. <Link href="/login" className="text-gold-dark underline">Signing in</Link> with your email lets you see all your orders in one place.</>],
  ["Can I see the phone before buying?", <>Yes — visit our shop at {SHOP.address}. <Link href="/store" className="text-gold-dark underline">Get directions</Link>.</>],
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-4xl font-semibold tracking-tight">Frequently asked questions</h1>
      <div className="mt-8 divide-y divide-line border-y border-line">
        {faqs.map(([q, a]) => (
          <details key={q} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
              {q}<span className="text-2xl font-light text-muted transition-transform group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <p className="mt-3 leading-relaxed text-muted">{a}</p>
          </details>
        ))}
      </div>
      <p className="mt-8 text-muted">Still have a question? <a href={waLink()} className="text-gold-dark underline">WhatsApp us</a> or call {SHOP.phoneDisplay}.</p>
    </div>
  );
}
