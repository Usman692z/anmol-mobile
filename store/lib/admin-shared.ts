// Plain constants and date helpers, safe for client components too
export const ORDER_FLOW = ["pending", "confirmed", "shipped", "delivered"] as const;
export const STATUS_LABEL: Record<string, string> = {
  pending: "Pending", confirmed: "Confirmed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled",
};
export const STATUS_STYLE: Record<string, string> = {
  pending: "bg-gold-soft text-[#7a5a1f]", confirmed: "bg-brand-soft text-brand", shipped: "bg-blue-50 text-blue-700",
  delivered: "bg-success/10 text-success", cancelled: "bg-surface text-muted",
};

export const PAY_METHODS = { cash: "Cash", bank: "Bank transfer", jazzcash: "JazzCash", easypaisa: "Easypaisa", card: "Card" } as const;

// Pakistan calendar day (UTC+5, no DST): "YYYY-MM-DD" and its UTC start/end
export const pkToday = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
export const pkDayRange = (day: string) => {
  const start = new Date(`${day}T00:00:00+05:00`);
  return { start: start.toISOString(), end: new Date(start.getTime() + 864e5).toISOString() };
};
export const isDay = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
export const pkTime = (s: string) => new Date(s).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" });

// Same rule as shop.normalize_phone(): any PK mobile format → 03XXXXXXXXX, else null
export function normalizePhone(p: string) {
  const d = p.replace(/\D/g, "");
  if (/^03\d{9}$/.test(d)) return d;
  if (/^923\d{9}$/.test(d)) return `0${d.slice(2)}`;
  if (/^3\d{9}$/.test(d)) return `0${d}`;
  return null;
}
