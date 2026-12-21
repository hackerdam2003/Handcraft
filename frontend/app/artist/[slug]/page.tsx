"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ArtistAvatar from "@/components/ArtistAvatar";
import { playSfx } from "@/lib/soundEngine";

export default function ArtistProfilePage() {
  const params = useParams();
  const slug = String(params.slug || "");
  const [artist, setArtist] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [itemLikes, setItemLikes] = useState<Record<string, number>>({});
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(false);
  const [followErr, setFollowErr] = useState("");
  const [tab, setTab] = useState<"all" | "paid" | "free_gift" | "showcase">("all");
  const [shareNotice, setShareNotice] = useState("");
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

      const [{ data: prods }, { count: followCount }, { data: auth }] = await Promise.all([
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

      const prodList = prods || [];
      setItems(prodList);
      setFollowers(followCount || 0);

      // Compute exact live likes from product_likes so profile Total Likes always matches!
      if (prodList.length > 0) {
        const { data: likesRows } = await supabase
          .from("product_likes")
          .select("product_id")
          .in("product_id", prodList.map((p: any) => p.id));

        const lmap: Record<string, number> = {};
        if (likesRows) {
          likesRows.forEach((r: any) => {
            lmap[r.product_id] = (lmap[r.product_id] || 0) + 1;
          });
        }
        prodList.forEach((p: any) => {
          if (lmap[p.id] === undefined) lmap[p.id] = Number(p.likes_count || 0);
        });
        setItemLikes(lmap);
      }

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
    setFollowErr("");
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      window.location.href = `/login?next=${encodeURIComponent(`/artist/${slug}`)}`;
      return;
    }
    if (following) {
      const { error } = await supabase
        .from("seller_follows")
        .delete()
        .eq("seller_id", artist.id)
        .eq("user_id", auth.user.id);
      if (error) {
        playSfx("error"); setFollowErr(error.message);
        return;
      }
      setFollowing(false);
    } else {
      const { error } = await supabase
        .from("seller_follows")
        .insert({ seller_id: artist.id, user_id: auth.user.id });
      if (error && !error.message.toLowerCase().includes("duplicate")) {
        playSfx("error"); setFollowErr(error.message);
        return;
      }
      setFollowing(true);
    }

    const { count } = await supabase
      .from("seller_follows")
      .select("*", { count: "exact", head: true })
      .eq("seller_id", artist.id);
    if (typeof count === "number") setFollowers(count);
  }

  async function handleShare() {
    const shareUrl = window.location.href;
    const shareTitle = `${artist.store_name} on WishCraft`;
    const shareText = `✨ Discover handmade crafts & original art by ${artist.store_name} on WishCraft!`;

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        setShareNotice("✓ Shared!");
        setTimeout(() => setShareNotice(""), 2000);
        return;
      } catch {
        // User cancelled or native share unavailable — fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      setShareNotice("✓ Link Copied!");
      setTimeout(() => setShareNotice(""), 2000);
    } catch {
      setShareNotice("Copy link from address bar");
      setTimeout(() => setShareNotice(""), 2000);
    }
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

  const totalLikes = items.reduce((sum, p) => sum + (itemLikes[p.id] ?? Number(p.likes_count || 0)), 0);
  const shown = items.filter((p) => {
    if (tab === "all") return true;
    if (tab === "free_gift") return p.listing_mode === "free_gift" || Number(p.seller_price) === 0;
    if (tab === "showcase") return p.listing_mode === "showcase";
    return p.listing_mode !== "free_gift" && p.listing_mode !== "showcase" && Number(p.seller_price) > 0;
  });

  return (
    <div className="space-y-6">
      <section className="sakura-card overflow-hidden rounded-3xl">
        <div className="h-28 sm:h-36 bg-gradient-to-r from-[#ff9ec4] via-[#ffc3dc] to-[#d4b8ff]" />
        <div className="px-6 pb-6">
          <div className="-mt-12 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="flex items-end gap-4">
              <ArtistAvatar avatarUrl={artist.avatar_url} name={artist.store_name} size="xl" />
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-[#1e1326]">{artist.store_name}</h1>
                  <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[11px] font-extrabold text-pink-600">
                    ✦ Verified Artist
                  </span>
                </div>
                <p className="text-xs font-semibold text-pink-600">{artist.specialty || "Handmade Art & Crafts"}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-sfx={following ? "unlike" : "success"}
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
                type="button"
                data-sfx="share"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-full border border-pink-200 bg-white px-4 py-2 text-xs font-bold text-[#5b4668] hover:border-pink-400 transition"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="18" cy="5" r="3" />
                  <circle cx="6" cy="12" r="3" />
                  <circle cx="18" cy="19" r="3" />
                  <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
                  <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                </svg>
                <span>{shareNotice || "Share"}</span>
              </button>
            </div>
          </div>

          {followErr && <p className="mt-2 text-xs font-bold text-rose-600">{followErr}</p>}

          <p className="mt-4 max-w-2xl text-sm text-[#4d3b59]">
            {artist.bio || "Independent handmade craft & art creator showcasing original works on WishCraft."}
          </p>

          <div className="mt-4 flex flex-wrap gap-6 text-xs font-bold text-[#5b4668]">
            <span><strong className="text-base text-[#1e1326]">{items.length}</strong> Creations</span>
            <span><strong className="text-base text-[#1e1326]">{followers}</strong> Followers</span>
            <span><strong className="text-base text-[#1e1326]">{totalLikes}</strong> Total Likes</span>
          </div>
        </div>
      </section>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          ["all", "All Works"],
          ["paid", "Available Drops"],
          ["free_gift", "Free Gift Drops"],
          ["showcase", "Portfolio Showcase"],
        ].map(([k, label]) => (
          <button
            key={k}
            data-sfx="tab"
            onClick={() => setTab(k as any)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
              tab === k ? "sakura-btn" : "border border-pink-200 bg-white/85 text-[#5b4668]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="sakura-card rounded-3xl p-8 text-center text-xs text-[#6b5876]">
          No items in this section yet.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {shown.map((p) => {
            const isGift = p.listing_mode === "free_gift" || Number(p.seller_price) === 0;
            const isShowcase = p.listing_mode === "showcase";
            const pLikes = itemLikes[p.id] ?? Number(p.likes_count || 0);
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
                    <span className="text-[#7c668a]">♥ {pLikes}</span>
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
