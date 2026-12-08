export const formatPKR = (n: number) => `Rs. ${n.toLocaleString("en-PK")}`;

export const discountPercent = (price: number, oldPrice: number | null) =>
  oldPrice && oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;
