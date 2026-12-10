"use client";
import { Children, useEffect, useRef, useState } from "react";

// Full-width slides that swipe, auto-advance every 5s (paused on hover/touch or reduced motion), with dots.
export function BannerCarousel({ children }: { children: React.ReactNode }) {
  const slides = Children.toArray(children);
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };

  useEffect(() => {
    if (slides.length < 2 || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => go((at + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, [at, paused, slides.length]);

  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onTouchStart={() => setPaused(true)}>
      <div ref={track} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-3xl">
        {slides.map((s, i) => <div key={i} className="w-full shrink-0 snap-center">{s}</div>)}
      </div>
      {slides.length > 1 && (
        <div className="mt-3 flex justify-center gap-2">
          {slides.map((_, i) => (
            <button key={i} type="button" onClick={() => go(i)} aria-label={`Show offer ${i + 1}`} aria-current={i === at}
              className={`h-2.5 rounded-full transition-all ${i === at ? "w-8 bg-sale" : "w-2.5 bg-line hover:bg-muted"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
