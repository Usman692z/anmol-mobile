// Mirrors the `shop` schema (supabase/migrations)

export type Condition = "new" | "used" | "open_box";

export type Category = { id: number; slug: string; name: string; icon: string | null };

export type Variant = {
  id: number;
  storage: string | null;
  ram: string | null;
  color: string | null;
  price: number;
  old_price: number | null;
  sale_ends: string | null; // last day of the sale (YYYY-MM-DD, Pakistan time)
  stock: number | null; // null = not tracked
};

export type Product = {
  id: number;
  slug: string;
  name: string;
  brand: string | null;
  brandSlug: string | null;
  category: { slug: string; name: string } | null;
  condition: Condition;
  description: string | null;
  specs: Record<string, string>;
  warranty: string | null;
  featured: boolean;
  createdAt: string;
  image: string | null;
  images: { url: string; alt: string | null }[];
  variants: Variant[]; // only priced + active, sorted
  onCall: boolean; // no price yet: shown with "Price on call", can't go in the cart
};

export type DeliveryRate = { city: string; charge: number; eta_days: string | null };

export type Brand = { slug: string; name: string; logo_url: string | null };

export type Banner = { id: number; title: string; subtitle: string | null; tag: string | null; image_url: string | null; mobile_image_url: string | null; link: string | null; ends_at: string | null };

export type TrackedOrder = {
  order_number: string;
  status: "pending" | "confirmed" | "shipped" | "delivered" | "cancelled";
  created_at: string;
  customer_name: string;
  city: string;
  subtotal: number;
  delivery_charge: number | null; // null = no rate set, confirmed on call
  total: number;
  payment_method: string;
  items: { name: string; variant: string | null; price: number; qty: number }[];
  history: { status: string; at: string }[];
};
