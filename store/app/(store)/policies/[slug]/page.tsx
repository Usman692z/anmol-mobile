import { Suspense } from "react";
import { notFound } from "next/navigation";
import { SHOP } from "@/lib/shop";

// DRAFT policies — the shop owner must confirm the terms (and ideally a lawyer review them) before launch.
const UPDATED = "December 2026";
const policies: Record<string, { title: string; body: [string, string][] }> = {
  "warranty-returns": {
    title: "Warranty & returns",
    body: [
      ["Check at delivery", "Please open and check your phone in front of the courier. If the box is damaged, the wrong item arrived, or the phone does not turn on, refuse the parcel or contact us the same day."],
      ["Warranty", "The warranty for each phone (official brand warranty or shop warranty, and its length) is written on the product page and on your invoice. Warranty does not cover physical damage, water damage, or repairs done outside an authorised service centre."],
      ["Returns and exchanges", `If there is a fault that was present at delivery, contact us within 24 hours of receiving the phone on ${SHOP.phoneDisplay}. We will inspect it and repair, replace or refund it. Phones must be returned with the box, accessories and invoice.`],
      ["Change of mind", "Phones that have been activated or used cannot be returned for change of mind. Unopened items may be exchanged at our discretion."],
    ],
  },
  shipping: {
    title: "Shipping & delivery",
    body: [
      ["Where we deliver", "We deliver all over Pakistan through courier companies. Customers in Abbottabad can also pick up from our shop in Cantt Plaza."],
      ["Delivery charges", "The delivery charge for your city is shown at checkout before you place the order."],
      ["Delivery time", "Orders are dispatched after we confirm them by phone or WhatsApp. Delivery usually takes 2–5 working days depending on your city."],
      ["Payment", "Cash on Delivery. Please keep the exact amount ready."],
    ],
  },
  privacy: {
    title: "Privacy policy",
    body: [
      ["What we collect", "When you order we collect your name, mobile number, city and address. If you sign in we store your email address. We do not collect card or bank details."],
      ["How we use it", "Only to deliver your order, contact you about it, and provide after-sales service. We share your name, phone and address with the courier company that delivers your order. We never sell your data."],
      ["Your choices", `To see, correct or delete your data, contact us on ${SHOP.phoneDisplay}.`],
      ["Storage", "Your data is stored securely with our hosting providers (Supabase and Vercel)."],
    ],
  },
  terms: {
    title: "Terms of sale",
    body: [
      ["Orders", "Placing an order is a request to buy. The order is accepted once we confirm it by phone or WhatsApp. We may cancel an order if the item is out of stock or the price shown was wrong; you will not be charged."],
      ["Prices", "Prices are in Pakistani Rupees and include the item only; delivery is added at checkout. Prices can change without notice, but the price confirmed for your order will not change."],
      ["Product information", "We try to keep specifications and photos accurate. Colours and small details may vary. Ask us on WhatsApp if you need to be sure about something."],
      ["Contact", `${SHOP.name}, ${SHOP.address}. Phone/WhatsApp: ${SHOP.phoneDisplay}.`],
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(policies).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/policies/[slug]">) {
  return { title: policies[(await params).slug]?.title ?? "Policy" };
}

export default function PolicyPage({ params }: PageProps<"/policies/[slug]">) {
  return <Suspense fallback={<div className="mx-auto h-96 max-w-2xl animate-pulse px-4 py-12" />}><Policy params={params} /></Suspense>;
}

async function Policy({ params }: Pick<PageProps<"/policies/[slug]">, "params">) {
  const policy = policies[(await params).slug];
  if (!policy) notFound();
  return (
    <article className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-4xl font-semibold tracking-tight">{policy.title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {UPDATED}</p>
      <div className="mt-8 space-y-6">
        {policy.body.map(([h, p]) => (
          <section key={h}>
            <h2 className="font-semibold">{h}</h2>
            <p className="mt-1 leading-relaxed text-muted">{p}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
