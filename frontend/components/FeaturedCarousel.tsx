"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import ArtistAvatar from "./ArtistAvatar";

export default function FeaturedCarousel({ items }: { items: any[] }) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0);
  const startScroll = useRef(0);
  const moved = useRef(false);

  if (!items || items.length === 0) return null;

  function onMouseDown(e: React.MouseEvent) {
    if (!trackRef.current) return;
    setDragging(true);
    moved.current = false;
    startX.current = e.pageX - trackRef.current.offsetLeft;
    startScroll.current = trackRef.current.scrollLeft;
  }

  function onMouseMove(e: React.MouseEvent) {
    if (!dragging || !trackRef.current) return;
    e.preventDefault();
    const x = e.pageX - trackRef.current.offsetLeft;
    const walk = (x - startX.current) * 1.3;
    if (Math.abs(walk) > 6) moved.current = true;
    trackRef.current.scrollLeft = startScroll.current - walk;
  }

  function stopDrag() {
    setDragging(false);
  }

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-black uppercase tracking-wider accent-text">✦ Featured Drops</span>
          <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-extrabold text-pink-600">
            Swipe →
          </span>
        </div>
        <Link href="/artists" className="text-[11px] font-extrabold text-[#6c6178] hover:text-pink-600 transition">
          All Artists →
        </Link>
      </div>

      <div
        ref={trackRef}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={stopDrag}
        onMouseLeave={stopDrag}
        className={`flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1.5 select-none ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {items.slice(0, 10).map((p) => {
          const isGift = p.listing_mode === "free_gift" || Number(p.seller_price) === 0;
          const isShowcase = p.listing_mode === "showcase";
          const thumb = Array.isArray(p.media_urls) && p.media_urls[0] ? p.media_urls[0] : "";

          return (
            <Link
              key={p.id}
              data-sfx="card"
              href={`/product/${p.slug}`}
              onClick={(e) => {
                if (moved.current) e.preventDefault();
              }}
              draggable={false}
              className="snap-start shrink-0 w-56 sm:w-64 store-card rounded-3xl overflow-hidden flex items-center gap-3 p-2.5 bg-gradient-to-br from-white to-[#fff7fb]"
            >
              <div className="h-16 w-16 rounded-2xl bg-[#f5f0f6] overflow-hidden shrink-0">
                {thumb && (
                  <img
                    src={thumb}
                    alt={p.title}
                    draggable={false}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="truncate text-xs font-black text-[#1b1421]">{p.title}</div>
                <div className="flex items-center gap-1 text-[10px] text-[#6c6178]">
                  <ArtistAvatar avatarUrl={p.sellers?.avatar_url} name={p.sellers?.store_name} size="xs" />
                  <span className="truncate font-bold">{p.sellers?.store_name || "Artist"}</span>
                </div>
                <div className="inline-block rounded-full bg-[#fff0f6] px-2.5 py-0.5 text-[10px] font-black accent-text">
                  {isGift ? "Free Gift" : isShowcase ? "Showcase" : `₹${p.seller_price}`}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
