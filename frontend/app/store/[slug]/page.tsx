"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ArtistProfilePage() {
  const params = useParams();
  const slug = String(params.slug || "");
  const [artist, setArtist] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(false);
  const [tab, setTab] = useState<"all" | "paid" | "free_gift" | "showcase">("all");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: s } = await supabase
        .from("sellers")
        .select("*")
        .eq("store_slug", slug)
        .eq("kyc_status", "approved")
        .single();

      if (!s) {
        setLoading(false);
        return;
      }
      setArtist(s);

      const [{ data: prods }, { count }, { data: auth }] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .eq("seller_id", s.id)
          .eq("status", "approved")
          .order("created_at", { ascending: false }),
        supabase
          .from("seller_follows")
          .select("*", { count: "exact", head: true })
          .eq("seller_id", s.id),
        supabase.auth.getUser(),
      ]);

      setItems(prods || []);
      setFollowers(count || 0);

      if (auth.user) {
        const { data: f } = await supabase
          .from("seller_follows")
          .select("id")
          .eq("seller_id", s.id)
          .eq("user_id", auth.user.id)
          .maybeSingle();
        setFollowing(!!f);
      }
      setLoading(false);
    }
    if (slug) load();
  }, [slug]);

  async function toggleFollow() {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      window.location.href = "/login";
      return;
    }
    if (following) {
      await supabase.from("seller_follows").delete().eq("seller_id", artist.id).eq("user_id", auth.user.id);
      setFollowing(false);
      setFollowers((c) => Math.max(0, c - 1));
    } else {
      await supabase.from("seller_follows").insert({ seller_id: artist.id, user_id: auth.user.id });
      setFollowing(true);
      setFollowers((c) => c + 1);
    }
  }

  function copyCvLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-3xl bg-pink-100/60" />;
  }

  if (!artist) {
    return (
      <div className="sakura-card rounded-3xl p-10 text-center space-y-2">
        <div className="text-3xl">🌸</div>
        <h1 className="text-lg font-extrabold">Artist profile not found</h1>
        <p className="text-xs text-[#6b5876]">This portfolio may still be under verification.</p>
        <Link href="/artists" className="sakura-btn inline-block mt-2 rounded-full px-5 py-2 text-xs font-bold">
          Browse Verified Artists
        </Link>
      </div>
    );
  }

  const totalLikes = items.reduce((sum, p) => sum + (p.likes_count || 0), 0);
  const shown = items.filter((p) => {
    if (tab === "all") return true;
    if (tab === "free_gift") return p.listing_mode === "free_gift" || Number(p.seller_price) === 0;
    if (tab === "showcase") return p.listing_mode === "showcase";
    return p.listing_mode !== "free_gift" && p.listing_mode !== "showcase" && Number(p.seller_price) > 0;
  });

  return (
    <div className="space-y-6">
      {/* CV-Ready Artist Header Card */}
      <section className="sakura-card overflow-hidden rounded-3xl">
        <div className="h-28 sm:h-36 bg-gradient-to-r from-[#ff9ec4] via-[#ffc3dc] to-[#d4b8ff]" />
        <div className="px-6 pb-6">
          <div className="-mt-12 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-pink-100 to-purple-100 text-4xl shadow-md overflow-hidden shrink-0">
                {artist.avatar_url?.startsWith("http") ? (
                  <img src={artist.avatar_url} alt={artist.store_name} className="h-full w-full object-cover" />
                ) : (
                  <span>{artist.avatar_url || "🌸"}</span>
                )}
              </div>
              <div className="pb-1">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-[#1e1326]">{artist.store_name}</h1>
                  <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[11px] font-extrabold text-pink-600">
                    ✦ Verified Artist
                  </span>
                </div>
                <p className="text-xs font-semibold text-pink-600">{artist.specialty || "Anime & Gacha Craft Artist"}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={toggleFollow}
                className={
                  following
                    ? "rounded-full border border-pink-300 bg-pink-50 px-5 py-2 text-xs font-bold text-pink-600"
                    : "sakura-btn rounded-full px-5 py-2 text-xs font-bold"
                }
              >
                {following ? "✓ Following" : "+ Follow Artist"}
              </button>
              <button
                onClick={copyCvLink}
                className="rounded-full border border-pink-200 bg-white px-4 py-2 text-xs font-bold text-[#5b4668] hover:border-pink-400"
              >
                {copied ? "✓ Portfolio Link Copied" : "🔗 Copy Link for CV"}
              </button>
            </div>
          </div>

          <p className="mt-4 max-w-2xl text-sm text-[#4d3b59]">
            {artist.bio || "Independent handmade anime & gacha craft creator showcasing original fan-made art on WishCraft."}
          </p>

          <div className="mt-4 flex flex-wrap gap-6 text-xs font-bold text-[#5b4668]">
            <span><strong className="text-base text-[#1e1326]">{items.length}</strong> Creations</span>
            <span><strong className="text-base text-[#1e1326]">{followers}</strong> Followers</span>
            <span><strong className="text-base text-[#1e1326]">{totalLikes}</strong> Total Likes</span>
          </div>
        </div>
      </section>

      {/* Portfolio / Storefront Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          ["all", "All Works"],
          ["paid", "Available Drops"],
          ["free_gift", "Free Gift Drops"],
          ["showcase", "Portfolio Showcase"],
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k as any)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
              tab === k ? "sakura-btn" : "border border-pink-200 bg-white/85 text-[#5b4668]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Creations Grid */}
      {shown.length === 0 ? (
        <div className="sakura-card rounded-3xl p-8 text-center text-xs text-[#6b5876]">
          No items in this section yet.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {shown.map((p) => {
            const isGift = p.listing_mode === "free_gift" || Number(p.seller_price) === 0;
            const isShowcase = p.listing_mode === "showcase";
            return (
              <Link key={p.id} href={`/product/${p.slug}`} className="sakura-card overflow-hidden rounded-2xl">
                <div className="aspect-square bg-pink-50 overflow-hidden">
                  {p.media_urls?.[0] ? (
                    <img src={p.media_urls[0]} alt={p.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-3xl">🌸</div>
                  )}
                </div>
                <div className="p-3 space-y-1">
                  <h3 className="truncate text-sm font-bold text-[#1e1326]">{p.title}</h3>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-pink-600">
                      {isGift ? "₹0 + Delivery" : isShowcase ? "Showcase" : `₹${p.seller_price}`}
                    </span>
                    <span className="text-[#7c668a]">♥ {p.likes_count || 0}</span>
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
