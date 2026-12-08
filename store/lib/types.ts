// Mirrors the `shop` schema (supabase/shop-schema.sql)

export type Condition = "new" | "used" | "open_box";

export type Category = { id: number; slug: string; name: string; icon: string | null };

export type Variant = {
  id: number;
  storage: string | null;
  ram: string | null;
  color: string | null;
  price: number;
  old_price: number | null;
  stock: number | null; // null = not tracked
};

export type Product = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  condition: Condition;
  badge: string | null;
  image: string | null;
  variants: Variant[];
};
