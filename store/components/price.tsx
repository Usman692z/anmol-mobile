import { formatPKR } from "@/lib/format";

// Price stays black (Apple-style calm); the discount is told once, by the badge on the photo.
export function Price({ price, oldPrice, from = false, size = "md" }: { price: number; oldPrice: number | null; from?: boolean; size?: "md" | "lg" }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span className={`font-semibold tracking-tight ${size === "lg" ? "text-2xl" : "text-base"}`}>
        {from && <span className="font-normal text-muted">From </span>}
        {formatPKR(price)}
      </span>
      {oldPrice && oldPrice > price && <span className="text-sm text-muted line-through">{formatPKR(oldPrice)}</span>}
    </div>
  );
}
