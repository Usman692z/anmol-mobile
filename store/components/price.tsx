import { discountPercent, formatPKR } from "@/lib/format";

export function Price({ price, oldPrice, size = "md" }: { price: number; oldPrice: number | null; size?: "md" | "lg" }) {
  const off = discountPercent(price, oldPrice);
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span className={`font-bold ${off ? "text-sale" : "text-ink"} ${size === "lg" ? "text-2xl" : "text-lg"}`}>
        {formatPKR(price)}
      </span>
      {off > 0 && (
        <>
          <span className="text-sm text-muted line-through">{formatPKR(oldPrice!)}</span>
          <span className="text-xs font-semibold text-sale">{off}% off</span>
        </>
      )}
    </div>
  );
}
