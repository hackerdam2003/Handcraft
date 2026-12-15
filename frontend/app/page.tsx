"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { CRAFT_CATEGORIES } from "@/lib/categories";

export default function HomePage() {
  const [products, setProducts] = useState<any[]>([]);
  const [artists, setArtists] = useState<any[]>([]);
  const [category, setCategory] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [{ data: prods }, { data: artList }] = await Promise.all([
        supabase
          .from("products")
          .select("id, title, slug, seller_price, media_urls, likes_count, sale_type, category, listing_mode, sellers(store_name, store_slug, avatar_url)")
          .eq("status", "approved")
          .order("created_at", { ascending: false })
          .limit(60),
        supabase
          .from("sellers")
          .select("id, store_name, store_slug, bio, avatar_url, specialty")
          .eq("kyc_status", "approved")
          .limit(12),
      ]);
      setProducts(prods || []);
      setArtists(artList || []);
      setLoading(false);
    }
    load();
  }, []);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesQuery =
        !query.trim() ||
        p.title?.toLowerCase().includes(query.toLowerCase()) ||
        p.sellers?.store_name?.toLowerCase().includes(query.toLowerCase()) ||
        p.category?.toLowerCase().includes(query.toLowerCase());

      if (!matchesQuery) return false;
      if (category === "All") return true;
      if (category === "Free Gift Drops") return p.listing_mode === "free_gift" || Number(p.seller_price) === 0;
      if (category === "Showcase Only") return p.listing_mode === "showcase";
      return (p.category || "Anime & Gacha") === category;
    });
  }, [products, category, query]);

  return (
    <div className="space-y-8">
      {/* Compact High-CTR Sakura Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-pink-200/70 bg-gradient-to-br from-[#ffe2ef] via-[#fff5f9] to-[#f1e7ff] px-6 py-8 sm:px-10 sm:py-10 shadow-[0_12px_40px_rgba(255,92,147,0.12)]">
        <div className="max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-pink-600 shadow-sm">
            ✦ Verified Fan-Made Crafts & Artist Portfolios
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#1e1326] leading-tight">
            Collect Handmade <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-500 to-purple-500">Anime & Gacha</span> Art
          </h1>
          <p className="text-sm sm:text-base text-[#5b4668]">
            Original fan-made drops, ₹0 free gift releases, and CV-ready creator portfolios — captured live by real artists.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a href="#drops" className="sakura-btn rounded-full px-5 py-2.5 text-sm font-bold">
              Explore Drops
            </a>
            <Link
              href="/creator/login"
              className="rounded-full border border-pink-300 bg-white/90 px-5 py-2.5 text-sm font-bold text-pink-600 hover:bg-pink-50 transition"
            >
              Build Artist Profile
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Artists Strip */}
      {artists.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#1e1326]">Featured Artists</h2>
            <Link href="/artists" className="text-xs font-bold text-pink-600 hover:underline">
              View all →
            </Link>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {artists.map((a) => (
              <Link
                key={a.id}
                href={`/artist/${a.store_slug}`}
                className="sakura-card flex items-center gap-3 rounded-2xl px-4 py-3 shrink-0 min-w-[210px]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-pink-200 to-purple-200 text-lg font-bold text-pink-700 overflow-hidden shrink-0">
                  {a.avatar_url?.startsWith("http") ? (
                    <img src={a.avatar_url} alt={a.store_name} className="h-full w-full object-cover" />
                  ) : (
                    <span>{a.avatar_url || "🌸"}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#1e1326]">{a.store_name}</div>
                  <div className="truncate text-[11px] text-[#7c668a]">{a.specialty || "Fan-Art Creator"}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Search + Category Pills */}
      <section id="drops" className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search anime crafts, keychains, artists..."
            className="sakura-input w-full sm:max-w-sm rounded-full px-4 py-2.5 text-sm"
          />
          <span className="text-xs font-semibold text-[#7c668a]">
            {filtered.length} {filtered.length === 1 ? "creation" : "creations"} live
          </span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {CRAFT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                category === cat
                  ? "sakura-btn"
                  : "border border-pink-200 bg-white/85 text-[#5b4668] hover:border-pink-400 hover:text-pink-600"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Creations Grid */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-64 animate-pulse rounded-2xl bg-pink-100/60" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="sakura-card rounded-3xl p-10 text-center space-y-2">
            <div className="text-3xl">🌸</div>
            <p className="text-sm font-bold text-[#1e1326]">No creations in this category yet</p>
            <p className="text-xs text-[#6b5876]">Be the first artist to publish a live-captured craft or free gift drop.</p>
            <Link href="/creator/login" className="sakura-btn inline-block mt-2 rounded-full px-5 py-2 text-xs font-bold">
              Upload Creation
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((p) => {
              const isGift = p.listing_mode === "free_gift" || Number(p.seller_price) === 0;
              const isShowcase = p.listing_mode === "showcase";
              const thumb = Array.isArray(p.media_urls) && p.media_urls[0] ? p.media_urls[0] : "";
              return (
                <Link
                  key={p.id}
                  href={`/product/${p.slug}`}
                  className="sakura-card group overflow-hidden rounded-2xl flex flex-col"
                >
                  <div className="relative aspect-square w-full bg-pink-50 overflow-hidden">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={`${p.title} handmade craft`}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-3xl">🌸</div>
                    )}
                    <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-extrabold text-pink-600 shadow-sm">
                      {isGift ? "🎁 Free Gift" : isShowcase ? "✦ Showcase" : p.category || "Fan-Made"}
                    </span>
                  </div>
                  <div className="p-3 flex flex-col flex-1 justify-between gap-2">
                    <div>
                      <h3 className="line-clamp-1 text-sm font-bold text-[#1e1326] group-hover:text-pink-600 transition">
                        {p.title}
                      </h3>
                      <p className="truncate text-[11px] text-[#7c668a]">
                        by {p.sellers?.store_name || "Indie Artist"}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-sm font-extrabold text-pink-600">
                        {isGift ? "₹0 + Delivery" : isShowcase ? "Portfolio" : `₹${p.seller_price}`}
                      </span>
                      <span className="text-[11px] font-semibold text-[#7c668a]">♥ {p.likes_count || 0}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
