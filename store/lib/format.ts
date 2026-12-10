export const formatPKR = (n: number) => `Rs. ${n.toLocaleString("en-PK")}`;

// Sale end day (YYYY-MM-DD) as "20 Dec" or "20 December 2026"; UTC so the day never shifts
export const saleEndDate = (d: string, long = false) =>
  new Date(d).toLocaleDateString("en-GB", long ? { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" } : { day: "numeric", month: "short", timeZone: "UTC" });

export const discountPercent = (price: number, oldPrice: number | null) =>
  oldPrice && oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;
