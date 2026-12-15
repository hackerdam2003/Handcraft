"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { CRAFT_CATEGORIES } from "@/lib/categories";
import {
  CameraIcon,
  ClockShieldIcon,
  GiftIcon,
  HeartIcon,
  ShieldCheckIcon,
  SparkleIcon,
  VerifiedStarIcon,
} from "@/components/Icons";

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
      {/* Liquid Glass Flagship Hero */}
      <section className="sakura-card relative overflow-hidden rounded-[2rem] px-6 py-9 sm:px-12 sm:py-12">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/80 px-3.5 py-1 text-xs font-bold accent-text shadow-sm">
            <SparkleIcon className="w-3.5 h-3.5" />
            <span>100% Human-Made Crafts, Drawings & Anime Art</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1b1124] leading-[1.12]">
            Collect Real Handmade <span className="accent-text">Art & Crafts</span>
          </h1>
          <p className="text-sm sm:text-base text-[#5b4668] max-w-xl leading-relaxed">
            Discover verified handmade crafts, original drawings & paintings, ₹0 free gift drops, and CV-ready artist portfolios — zero AI art, zero resellers.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a href="#drops" className="sakura-btn rounded-full px-6 py-2.5 text-sm font-bold">
              Explore Drops
            </a>
            <Link
              href="/creator/login"
              className="rounded-full border border-white/90 bg-white/80 px-6 py-2.5 text-sm font-bold text-[#3f2c4d] hover:bg-white transition shadow-sm"
            >
              Build Artist Portfolio
            </Link>
          </div>
        </div>
      </section>

      {/* High-Trust Verification Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { icon: ShieldCheckIcon, title: "100% Human-Made", desc: "No AI art or reselling" },
          { icon: CameraIcon, title: "Live Camera Proof", desc: "Real physical crafts only" },
          { icon: ClockShieldIcon, title: "7-Day Protected Hold", desc: "Verified before payout" },
          { icon: VerifiedStarIcon, title: "CV-Ready Portfolios", desc: "Shareable artist profiles" },
        ].map((item) => (
          <div key={item.title} className="sakura-card rounded-2xl p-3.5 flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/90 accent-text shadow-sm shrink-0">
              <item.icon className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold text-[#1b1124]">{item.title}</div>
              <div className="truncate text-[11px] text-[#655273]">{item.desc}</div>
            </div>
          </div>
        ))}
      </section>

      {/* Featured Artists Strip */}
      {artists.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#1b1124]">Featured Artists</h2>
            <Link href="/artists" className="text-xs font-bold accent-text hover:underline">
              View all →
            </Link>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {artists.map((a) => (
              <Link
                key={a.id}
                href={`/artist/${a.store_slug}`}
                className="sakura-card flex items-center gap-3 rounded-2xl px-4 py-3 shrink-0 min-w-[220px]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-sm font-extrabold accent-text shadow-sm overflow-hidden shrink-0 border border-white">
                  {a.avatar_url?.startsWith("http") ? (
                    <img src={a.avatar_url} alt={a.store_name} className="h-full w-full object-cover" />
                  ) : (
                    <span>{(a.store_name || "A").slice(0, 2).toUpperCase()}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-sm font-bold text-[#1b1124]">{a.store_name}</span>
                    <VerifiedStarIcon className="w-3.5 h-3.5 accent-text shrink-0" />
                  </div>
                  <div className="truncate text-[11px] text-[#655273]">{a.specialty || "Handmade Artist"}</div>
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
            placeholder="Search drawings, paintings, anime crafts, artists..."
            className="sakura-input w-full sm:max-w-sm rounded-full px-4 py-2.5 text-sm"
          />
          <span className="text-xs font-semibold text-[#655273]">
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
                  : "border border-white/85 bg-white/70 text-[#544063] hover:bg-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-64 animate-pulse rounded-2xl bg-white/60" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="sakura-card rounded-3xl p-10 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/90 accent-text shadow-sm">
              <SparkleIcon className="w-6 h-6" />
            </div>
            <p className="text-sm font-extrabold text-[#1b1124]">No creations in this category yet</p>
            <p className="text-xs text-[#655273]">Be the first artist to publish a live-captured handmade craft, drawing, or painting.</p>
            <Link href="/creator/login" className="sakura-btn inline-block mt-1 rounded-full px-5 py-2 text-xs font-bold">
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
                  <div className="relative aspect-square w-full bg-white/60 overflow-hidden">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={`${p.title} handmade craft`}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center accent-text">
                        <SparkleIcon className="w-8 h-8 opacity-40" />
                      </div>
                    )}
                    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-white/90 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-extrabold accent-text shadow-sm">
                      {isGift ? <><GiftIcon className="w-3 h-3" /> Free Gift</> : isShowcase ? "Showcase" : p.category || "Handmade"}
                    </span>
                  </div>
                  <div className="p-3.5 flex flex-col flex-1 justify-between gap-2">
                    <div>
                      <h3 className="line-clamp-1 text-sm font-bold text-[#1b1124]">{p.title}</h3>
                      <p className="truncate text-[11px] text-[#655273]">
                        by {p.sellers?.store_name || "Indie Artist"}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-sm font-extrabold accent-text">
                        {isGift ? "₹0 + Delivery" : isShowcase ? "Portfolio" : `₹${p.seller_price}`}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#655273]">
                        <HeartIcon className="w-3.5 h-3.5 accent-text" /> {p.likes_count || 0}
                      </span>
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
