"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { CRAFT_CATEGORIES } from "@/lib/categories";
import { addToBag } from "@/lib/cart";
import { BagIcon, HeartIcon, SearchIcon, VerifiedStarIcon } from "@/components/Icons";

export default function StoreHomePage() {
  const [products, setProducts] = useState<any[]>([]);
  const [category, setCategory] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("products")
      .select("id, title, slug, seller_price, stock_qty, media_urls, likes_count, category, listing_mode, sellers(store_name, store_slug, pickup_pincode)")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(80)
      .then(({ data }) => {
        setProducts(data || []);
        setLoading(false);
      });
  }, []);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const q = query.trim().toLowerCase();
      const matchesQ =
        !q ||
        p.title?.toLowerCase().includes(q) ||
        p.sellers?.store_name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q);
      if (!matchesQ) return false;
      if (category === "All") return true;
      if (category === "Free Gift Drops") return p.listing_mode === "free_gift" || Number(p.seller_price) === 0;
      if (category === "Showcase Only") return p.listing_mode === "showcase";
      return (p.category || "Drawing & Painting") === category;
    });
  }, [products, category, query]);

  function handleQuickAdd(e: React.MouseEvent, p: any) {
    e.preventDefault();
    e.stopPropagation();
    if (Number(p.stock_qty ?? 1) <= 0) return;
    addToBag({
      id: p.id,
      slug: p.slug,
      title: p.title,
      price: p.listing_mode === "free_gift" ? 0 : Number(p.seller_price || 0),
      listing_mode: p.listing_mode || "paid",
      image: p.media_urls?.[0] || "",
      artist_name: p.sellers?.store_name || "Artist",
      pickup_pincode: p.sellers?.pickup_pincode || "492001",
    });
    setAddedId(p.id);
    setTimeout(() => setAddedId(null), 1200);
  }

  return (
    <div className="space-y-4">
      {/* Public Store Search Bar — ZERO Login Required to Browse! */}
      <div className="relative">
        <SearchIcon className="w-4 h-4 text-[#8e8299] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search handmade crafts, drawings, paintings, artists..."
          className="sakura-input w-full rounded-full pl-10 pr-4 py-2.5 text-sm"
        />
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {CRAFT_CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
              category === cat
                ? "sakura-btn"
                : "border border-[#f1e6ee] bg-white text-[#4a3e54] hover:border-pink-300"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Real Products Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-3xl bg-white border border-[#f1e6ee]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="store-card rounded-3xl py-16 px-6 text-center space-y-2">
          <p className="text-sm font-black text-[#1b1421]">No creations published yet</p>
          <p className="text-xs text-[#6c6178]">Real handmade crafts, drawings & paintings will appear here as soon as artists publish them.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filtered.map((p) => {
            const isGift = p.listing_mode === "free_gift" || Number(p.seller_price) === 0;
            const isShowcase = p.listing_mode === "showcase";
            const stock = Number(p.stock_qty ?? 1);
            const outOfStock = !isShowcase && stock <= 0;
            const thumb = Array.isArray(p.media_urls) && p.media_urls[0] ? p.media_urls[0] : "";

            return (
              <Link
                key={p.id}
                href={`/product/${p.slug}`}
                className="store-card group overflow-hidden rounded-3xl flex flex-col"
              >
                <div className="relative aspect-square w-full bg-[#f5f0f6] overflow-hidden">
                  {thumb && (
                    <img
                      src={thumb}
                      alt={p.title}
                      loading="lazy"
                      className={`h-full w-full object-cover transition duration-300 group-hover:scale-105 ${outOfStock ? "opacity-60 grayscale" : ""}`}
                    />
                  )}
                  {outOfStock ? (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                      Out of Stock
                    </span>
                  ) : isGift ? (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold accent-text shadow-xs">
                      Free Gift
                    </span>
                  ) : stock <= 2 && !isShowcase ? (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                      Only {stock} left
                    </span>
                  ) : null}
                </div>

                <div className="p-3 flex flex-col flex-1 justify-between gap-2">
                  <div>
                    <h2 className="line-clamp-2 text-xs sm:text-sm font-extrabold text-[#1b1421] leading-snug">
                      {p.title}
                    </h2>
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-[#6c6178]">
                      <span className="truncate">{p.sellers?.store_name || "Artist"}</span>
                      <VerifiedStarIcon className="w-3 h-3 accent-text shrink-0" />
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black text-[#1b1421]">
                        {isGift ? "₹0" : isShowcase ? "Showcase" : `₹${p.seller_price}`}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6c6178]">
                        <HeartIcon className="w-3.5 h-3.5 accent-text" /> {p.likes_count || 0}
                      </span>
                    </div>

                    {!isShowcase && (
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={(e) => handleQuickAdd(e, p)}
                        className="w-full flex items-center justify-center gap-1.5 rounded-full border border-pink-200 bg-[#fff0f6] py-1.5 text-[11px] font-extrabold accent-text hover:bg-[#ffe0ee] transition disabled:opacity-45"
                      >
                        <BagIcon className="w-3.5 h-3.5" />
                        <span>{outOfStock ? "Out of Stock" : addedId === p.id ? "Added ✓" : "Add to Bag"}</span>
                      </button>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
