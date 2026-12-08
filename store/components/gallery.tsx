"use client";
import { useState } from "react";
import { Smartphone } from "lucide-react";

export function Gallery({ images, name }: { images: { url: string; alt: string | null }[]; name: string }) {
  const [i, setI] = useState(0);
  const main = images[i];
  return (
    <div className="space-y-3 md:sticky md:top-40">
      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-line bg-white">
        {main
          // eslint-disable-next-line @next/next/no-img-element -- photos from Supabase Storage
          ? <img src={main.url} alt={main.alt ?? name} className="h-full w-full object-contain p-8" />
          : <Smartphone size={120} strokeWidth={0.75} className="text-black/15" aria-hidden />}
      </div>
      {images.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {images.map((img, n) => (
            <button key={img.url} type="button" onClick={() => setI(n)} aria-label={`Photo ${n + 1}`} aria-pressed={n === i}
              className={`h-20 w-20 shrink-0 rounded-xl border bg-white p-2 ${n === i ? "border-brand ring-1 ring-brand" : "border-line"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- thumbnails */}
              <img src={img.url} alt="" className="h-full w-full object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
