import { getDeliveryRates } from "@/lib/catalog";
import { CheckoutForm } from "./checkout-form";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const rates = await getDeliveryRates();
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold tracking-tight md:text-3xl">Checkout</h1>
      <CheckoutForm rates={rates} />
    </div>
  );
}
