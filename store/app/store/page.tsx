import { MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { SHOP, waLink } from "@/lib/shop";

export const metadata = {
  title: "Visit our store",
  description: `Anmol Mobile, ${SHOP.address}. Get directions, call or WhatsApp us.`,
};

const q = encodeURIComponent(SHOP.mapsQuery);

export default function StorePage() {
  const jsonLd = {
    "@context": "https://schema.org", "@type": "MobilePhoneStore", name: SHOP.name, telephone: SHOP.phoneTel,
    address: { "@type": "PostalAddress", streetAddress: "Cantt Plaza", addressLocality: "Abbottabad", postalCode: "22010", addressRegion: "Khyber Pakhtunkhwa", addressCountry: "PK" },
    hasMap: SHOP.mapsPlace, sameAs: [SHOP.facebook],
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Visit our store</h1>
      <p className="mt-2 text-muted">See and try phones in person before you buy.</p>

      <div className="mt-8 grid gap-8 md:grid-cols-[1fr_360px]">
        <iframe
          title="Map to Anmol Mobile, Cantt Plaza, Abbottabad"
          src={`https://www.google.com/maps?q=${q}&output=embed`}
          className="aspect-[4/3] w-full rounded-3xl border-0 bg-surface md:aspect-auto md:min-h-[460px]"
          loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen
        />
        <div className="space-y-6">
          <div className="rounded-3xl bg-surface p-6">
            <p className="flex gap-3"><MapPin size={22} strokeWidth={1.5} className="shrink-0 text-gold-dark" />
              <span><span className="block font-semibold">{SHOP.name}</span><span className="text-muted">{SHOP.address}</span></span></p>
            {/* directions start from the customer's current location */}
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${q}`} target="_blank" rel="noopener"
              className={`mt-6 w-full ${buttonClass({ variant: "dark", size: "lg" })}`}>
              <Navigation size={18} /> Get directions
            </a>
            <a href={SHOP.mapsPlace} target="_blank" rel="noopener" className="mt-3 block text-center text-sm font-medium text-gold-dark hover:underline">
              Open in Google Maps
            </a>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <a href={`tel:${SHOP.phoneTel}`} className={buttonClass({ variant: "outline", size: "lg" })}><Phone size={18} /> Call</a>
            <a href={waLink("Hi Anmol Mobile, I want to visit the shop.")} className={buttonClass({ variant: "outline", size: "lg" })}><MessageCircle size={18} /> WhatsApp</a>
          </div>
          <p className="text-sm text-muted">Call or WhatsApp {SHOP.phoneDisplay} before you come to check that the phone you want is in stock.</p>
        </div>
      </div>
    </div>
  );
}
