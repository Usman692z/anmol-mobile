"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { formatPKR } from "@/lib/format";

type Seen = { slug: string; name: string; price: number; image: string | null };
const KEY = "anmol-recent";
const read = (): Seen[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } };

// Put on the product page: remembers the last 10 products viewed on this device.
export function TrackView({ item }: { item: Seen }) {
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify([item, ...read().filter((x) => x.slug !== item.slug)].slice(0, 10)));
  }, [item]);
  return null;
}

export function RecentlyViewed() {
  const [items, setItems] = useState<Seen[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read from localStorage
  useEffect(() => setItems(read()), []);
  if (!items.length) return null;
  return (
    <section aria-labelledby="recent">
      <h2 id="recent" className="mb-4 text-xl font-bold tracking-tight md:text-2xl">Recently viewed</h2>
      <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:px-0">
        {items.map((x) => (
          <Link key={x.slug} href={`/product/${x.slug}`} className="flex w-36 shrink-0 flex-col rounded-2xl border border-line bg-white p-3 hover:border-brand md:w-44">
            <span className="flex aspect-square items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element -- product photos come from Supabase Storage */}
              {x.image ? <img src={x.image} alt="" className="h-full w-full object-contain" /> : <Smartphone size={40} strokeWidth={1} className="text-black/15" aria-hidden />}
            </span>
            <span className="mt-2 line-clamp-2 text-xs font-medium">{x.name}</span>
            <span className="mt-1 text-sm font-bold">{formatPKR(x.price)}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
