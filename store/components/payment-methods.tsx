import { ShieldCheck } from "lucide-react";

// Only COD is live. The rest are shown as "soon" so nobody expects them at checkout.
export const SOON = ["JazzCash", "Easypaisa", "Bank transfer", "Debit / Credit card"];

export function PaymentMethods({ compact = false }: { compact?: boolean }) {
  return (
    <ul className={`flex flex-wrap gap-2 ${compact ? "text-xs" : "text-sm"}`}>
      <li className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-semibold ring-1 ring-success/40">
        <ShieldCheck size={15} className="text-success" aria-hidden /> Cash on Delivery
      </li>
      {SOON.map((m) => (
        <li key={m} className="rounded-full bg-white px-3 py-1.5 text-muted ring-1 ring-line">{m} <span className="text-xs">· soon</span></li>
      ))}
    </ul>
  );
}
