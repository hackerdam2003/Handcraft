"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { CRAFT_CATEGORIES } from "@/lib/categories";
import { addToBag, getBag } from "@/lib/cart";
import { playSfx } from "@/lib/soundEngine";
import { BagIcon, HeartIcon, SearchIcon, VerifiedStarIcon } from "@/components/Icons";
import ArtistAvatar from "@/components/ArtistAvatar";
import SmoothMarquee from "@/components/SmoothMarquee";
import FeaturedCarousel from "@/components/FeaturedCarousel";

const CACHE_KEY = "wishcraft_home_feed_v17";

export default function StoreHomePage() {
  const [products, setProducts] = useState<any[]>([]);
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [myLikedIds, setMyLikedIds] = useState<Set<string>>(new Set());
  const [popLikeId, setPopLikeId] = useState<string | null>(null);
  const [category, setCategory] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc" | "liked">("newest");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [bagIds, setBagIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const syncBag = () => setBagIds(new Set(getBag().map((x) => x.id)));
    syncBag();
    window.addEventListener("wishcraft-bag-updated", syncBag);
    return () => window.removeEventListener("wishcraft-bag-updated", syncBag);
  }, []);

  useEffect(() => {
    // 1. Instant-load from local cache (0ms paint on repeat visits!)
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed.products) && parsed.products.length > 0) {
          setProducts(parsed.products);
          if (parsed.likeCounts) setLikeCounts(parsed.likeCounts);
          setLoading(false);
        }
      }
    } catch {}

    // 2. Background live revalidation from Supabase
    async function load() {
      const [{ data: prods }, { data: auth }] = await Promise.all([
        supabase
          .from("products")
          .select("id, title, slug, seller_price, stock_qty, media_urls, likes_count, category, listing_mode, sellers(store_name, store_slug, pickup_pincode, avatar_url)")
          .eq("status", "approved")
          .order("created_at", { ascending: false })
          .limit(80),
        supabase.auth.getUser(),
      ]);

      const list = prods || [];
      setProducts(list);

      const counts: Record<string, number> = {};
      list.forEach((p: any) => {
        counts[p.id] = Number(p.likes_count || 0);
      });

      if (list.length > 0) {
        const { data: allLikes } = await supabase
          .from("product_likes")
          .select("product_id, user_id")
          .in("product_id", list.map((p: any) => p.id));

        if (allLikes) {
          const liveMap: Record<string, number> = {};
          const mine = new Set<string>();
          allLikes.forEach((row: any) => {
            liveMap[row.product_id] = (liveMap[row.product_id] || 0) + 1;
            if (auth.user && row.user_id === auth.user.id) {
              mine.add(row.product_id);
            }
          });
          list.forEach((p: any) => {
            counts[p.id] = liveMap[p.id] ?? Number(p.likes_count || 0);
          });
          setMyLikedIds(mine);
        }
      }

      setLikeCounts(counts);
      setLoading(false);

      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ products: list, likeCounts: counts }));
      } catch {}
    }
    load();
  }, []);

  const uniqueArtists = useMemo(() => {
    const names = new Set<string>();
    products.forEach((p) => {
      if (p.sellers?.store_name) names.add(p.sellers.store_name);
    });
    return Array.from(names);
  }, [products]);

  const filtered = useMemo(() => {
    const base = products.filter((p) => {
      const q = query.trim().toLowerCase();
      const matchesQ =
        !q ||
        p.title?.toLowerCase().includes(q) ||
        p.sellers?.store_name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q);
      if (!matchesQ) return false;
      if (inStockOnly && p.listing_mode !== "showcase" && Number(p.stock_qty ?? 1) <= 0) {
        return false;
      }
      if (category === "All") return true;
      if (category === "Free Gift Drops") return p.listing_mode === "free_gift" || Number(p.seller_price) === 0;
      if (category === "Showcase Only") return p.listing_mode === "showcase";
      return (p.category || "Drawing & Painting") === category;
    });

    if (sortBy === "price_asc") {
      return [...base].sort((a, b) => Number(a.seller_price || 0) - Number(b.seller_price || 0));
    }
    if (sortBy === "price_desc") {
      return [...base].sort((a, b) => Number(b.seller_price || 0) - Number(a.seller_price || 0));
    }
    if (sortBy === "liked") {
      return [...base].sort(
        (a, b) =>
          (likeCounts[b.id] ?? Number(b.likes_count || 0)) -
          (likeCounts[a.id] ?? Number(a.likes_count || 0))
      );
    }
    return base;
  }, [products, category, query, sortBy, inStockOnly, likeCounts]);

  async function handleCardAction(e: React.MouseEvent, p: any) {
    e.preventDefault();
    e.stopPropagation();
    const stock = Number(p.stock_qty ?? 1);
    if (stock <= 0) return;

    if (bagIds.has(p.id)) {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        window.location.href = `/login?next=${encodeURIComponent("/checkout")}`;
        return;
      }
      window.location.href = "/checkout";
      return;
    }

    addToBag({
      id: p.id,
      slug: p.slug,
      title: p.title,
      price: p.listing_mode === "free_gift" ? 0 : Number(p.seller_price || 0),
      listing_mode: p.listing_mode || "paid",
      image: p.media_urls?.[0] || "",
      artist_name: p.sellers?.store_name || "Artist",
      pickup_pincode: p.sellers?.pickup_pincode || "492001",
      stock_qty: stock,
    });
    setBagIds((prev) => new Set(prev).add(p.id));
  }

  async function handleCardLike(e: React.MouseEvent, p: any) {
    e.preventDefault();
    e.stopPropagation();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      window.location.href = `/login?next=${encodeURIComponent("/")}`;
      return;
    }
    const already = myLikedIds.has(p.id);
    if (already) {
      const { error } = await supabase
        .from("product_likes")
        .delete()
        .eq("product_id", p.id)
        .eq("user_id", auth.user.id);
      if (!error) {
        const next = new Set(myLikedIds);
        next.delete(p.id);
        setMyLikedIds(next);
        setLikeCounts((c) => ({ ...c, [p.id]: Math.max(0, (c[p.id] || 0) - 1) }));
      }
    } else {
      setPopLikeId(p.id);
      setTimeout(() => setPopLikeId(null), 600);
      const { error } = await supabase
        .from("product_likes")
        .insert({ product_id: p.id, user_id: auth.user.id });
      if (!error) {
        const next = new Set(myLikedIds);
        next.add(p.id);
        setMyLikedIds(next);
        setLikeCounts((c) => ({ ...c, [p.id]: (c[p.id] || 0) + 1 }));
      }
    }
  }

  return (
    <div className="space-y-4">
      {/* 60fps Infinite Anime-Craft Marquee */}
      <SmoothMarquee artistNames={uniqueArtists} />

      {/* Public Store Search Bar + Sort & In-Stock Filter */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <SearchIcon className="w-4 h-4 text-[#8e8299] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search handmade crafts, drawings, paintings, artists..."
            className="sakura-input w-full rounded-full pl-10 pr-4 py-2.5 text-sm"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            aria-label="Sort creations"
            className="sakura-input rounded-full px-3.5 py-2 text-xs font-extrabold text-[#4a3e54]"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low → High</option>
            <option value="price_desc">Price: High → Low</option>
            <option value="liked">Most Liked</option>
          </select>
          <button
            type="button"
            data-sfx="tab"
            onClick={() => setInStockOnly((v) => !v)}
            className={`rounded-full px-3.5 py-2 text-xs font-extrabold transition ${
              inStockOnly
                ? "sakura-btn"
                : "border border-[#f1e6ee] bg-white text-[#4a3e54] hover:border-pink-300"
            }`}
          >
            {inStockOnly ? "✓ In Stock" : "In Stock Only"}
          </button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {CRAFT_CATEGORIES.map((cat) => (
          <button
            key={cat}
            data-sfx="tab"
            onClick={() => setCategory(cat)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition active:scale-95 ${
              category === cat
                ? "sakura-btn"
                : "border border-[#f1e6ee] bg-white text-[#4a3e54] hover:border-pink-300"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Swipeable / Draggable Featured Carousel (only when browsing All without search/sort) */}
      {!loading && !query.trim() && category === "All" && sortBy === "newest" && !inStockOnly && products.length > 0 && (
        <FeaturedCarousel items={products} />
      )}

      {/* Real Products Grid with Staggered 60fps Entrance */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-64 rounded-3xl border border-[#f1e6ee] wc-shimmer" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="store-card rounded-3xl py-16 px-6 text-center space-y-2 wc-fade-up">
          <p className="text-sm font-black text-[#1b1421]">No matching creations found</p>
          <p className="text-xs text-[#6c6178]">Try clearing your search or filter to see all handmade crafts, drawings & paintings.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filtered.map((p, idx) => {
            const isGift = p.listing_mode === "free_gift" || Number(p.seller_price) === 0;
            const isShowcase = p.listing_mode === "showcase";
            const stock = Number(p.stock_qty ?? 1);
            const outOfStock = !isShowcase && stock <= 0;
            const thumb = Array.isArray(p.media_urls) && p.media_urls[0] ? p.media_urls[0] : "";
            const isLiked = myLikedIds.has(p.id);
            const isPopping = popLikeId === p.id;
            const count = likeCounts[p.id] ?? Number(p.likes_count || 0);

            return (
              <Link
                key={p.id}
                data-sfx="card"
                href={`/product/${p.slug}`}
                style={{ animationDelay: `${Math.min(idx * 35, 280)}ms` }}
                className="store-card wc-fade-up group overflow-hidden rounded-3xl flex flex-col"
              >
                <div className="relative aspect-square w-full bg-[#f5f0f6] overflow-hidden">
                  {thumb && (
                    <img
                      src={thumb}
                      alt={p.title}
                      loading="lazy"
                      decoding="async"
                      className={`h-full w-full object-cover transition duration-500 ease-out group-hover:scale-105 ${outOfStock ? "opacity-60 grayscale" : ""}`}
                    />
                  )}
                  {outOfStock ? (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-xs">
                      Sold Out
                    </span>
                  ) : isGift ? (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold accent-text shadow-xs">
                      Free Gift
                    </span>
                  ) : stock <= 2 && !isShowcase ? (
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-amber-100/95 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800 shadow-xs">
                      Only {stock} left
                    </span>
                  ) : null}
                </div>

                <div className="p-3 flex flex-col flex-1 justify-between gap-2">
                  <div>
                    <h2 className="line-clamp-2 text-xs sm:text-sm font-extrabold text-[#1b1421] leading-snug">
                      {p.title}
                    </h2>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#6c6178]">
                      <ArtistAvatar
                        avatarUrl={p.sellers?.avatar_url}
                        name={p.sellers?.store_name || "Artist"}
                        size="xs"
                      />
                      <span className="truncate font-semibold">{p.sellers?.store_name || "Artist"}</span>
                      <VerifiedStarIcon className="w-3 h-3 accent-text shrink-0" />
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black text-[#1b1421]">
                        {isGift ? "₹0" : isShowcase ? "Showcase" : `₹${p.seller_price}`}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleCardLike(e, p)}
                        data-sfx={isLiked ? "unlike" : "like"}
                        aria-label="Like creation"
                        className="relative inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[11px] font-bold text-[#6c6178] hover:bg-pink-50 active:scale-90 transition"
                      >
                        {isPopping && (
                          <span className="wc-sparkle-rise pointer-events-none absolute -top-3 right-0 text-[11px] font-black accent-text">
                            ✨
                          </span>
                        )}
                        <span className={isPopping ? "wc-heart-pop inline-flex" : "inline-flex"}>
                          <HeartIcon filled={isLiked} className="w-3.5 h-3.5 accent-text" />
                        </span>
                        <span>{count}</span>
                      </button>
                    </div>

                    {!isShowcase && (
                      <button
                        type="button"
                        disabled={outOfStock}
                        data-sfx="collect"
                        onClick={(e) => handleCardAction(e, p)}
                        className={`w-full flex items-center justify-center gap-1.5 rounded-full py-1.5 text-[11px] font-extrabold transition active:scale-95 disabled:opacity-45 ${
                          bagIds.has(p.id) && !outOfStock
                            ? "sakura-btn shadow-sm"
                            : "border border-pink-200 bg-[#fff0f6] accent-text hover:bg-[#ffe0ee]"
                        }`}
                      >
                        {!bagIds.has(p.id) && <BagIcon className="w-3.5 h-3.5" />}
                        <span>
                          {outOfStock
                            ? "Sold Out"
                            : bagIds.has(p.id)
                            ? "Claim Now →"
                            : isGift
                            ? "Collect Gift"
                            : "Collect Piece"}
                        </span>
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
