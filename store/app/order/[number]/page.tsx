import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { CircleCheck, MessageCircle } from "lucide-react";
import { OrderSummary } from "@/components/order-summary";
import { buttonClass } from "@/components/ui/button";
import { publicDb } from "@/lib/supabase";
import { waLink } from "@/lib/shop";
import type { TrackedOrder } from "@/lib/types";
import { ClearCart } from "./clear-cart";

export const metadata = { title: "Order placed", robots: { index: false } };

export default function OrderPage({ params }: PageProps<"/order/[number]">) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-surface" />}>
        <Order params={params} />
      </Suspense>
    </div>
  );
}

async function Order({ params }: { params: PageProps<"/order/[number]">["params"] }) {
  const { number } = await params;
  const [savedNumber, phone] = ((await cookies()).get("last_order")?.value ?? "").split("|");
  const { data } = savedNumber === number ? await publicDb().rpc("track_order", { p_order_number: number, p_phone: phone }) : { data: null };
  const order = data as TrackedOrder | null;

  if (!order)
    return (
      <div className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Order {number}</h1>
        <p className="mt-2 text-muted">Enter your order number and phone to see its status.</p>
        <Link href="/track" className={`mt-6 ${buttonClass({ variant: "dark" })}`}>Track order</Link>
      </div>
    );

  return (
    <div className="space-y-8">
      <ClearCart />
      <div className="text-center">
        <CircleCheck size={56} strokeWidth={1.25} className="mx-auto text-success" />
        <h1 className="mt-3 text-2xl font-bold tracking-tight md:text-3xl">Thank you, {order.customer_name.split(" ")[0]}!</h1>
        <p className="mt-2 text-muted">Your order <span className="font-semibold text-ink">{order.order_number}</span> has been placed. We&apos;ll call or WhatsApp you to confirm.</p>
      </div>
      <a href={waLink(`Hi Anmol Mobile, I placed order ${order.order_number}. Please confirm.`)}
        className="flex items-center justify-center gap-2 rounded-full bg-[#25D366] py-3.5 font-medium text-white hover:bg-[#1ebe5b]">
        <MessageCircle size={20} /> Confirm faster on WhatsApp
      </a>
      <OrderSummary order={order} />
      <p className="text-center text-sm text-muted">
        Save your order number. You can check its status anytime on <Link href="/track" className="text-brand underline">Track order</Link>.
      </p>
    </div>
  );
}
