import { formatPKR } from "@/lib/format";

// Discounted price shows in sale red with the old price struck through.
export function Price({ price, oldPrice, from = false, size = "md" }: { price: number; oldPrice: number | null; from?: boolean; size?: "md" | "lg" }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span className={`font-bold tracking-tight ${size === "lg" ? "text-3xl" : "text-base"} ${oldPrice && oldPrice > price ? "text-sale" : ""}`}>
        {from && <span className="font-normal text-muted">From </span>}
        {formatPKR(price)}
      </span>
      {oldPrice && oldPrice > price && <span className="text-sm text-muted line-through">{formatPKR(oldPrice)}</span>}
    </div>
  );
}
