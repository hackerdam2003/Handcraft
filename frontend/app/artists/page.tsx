"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ArtistAvatar from "@/components/ArtistAvatar";

const ARTISTS_CACHE = "wishcraft_artists_dir_v21";

export default function ArtistsDirectoryPage() {
  const [artists, setArtists] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const cached = localStorage.getItem(ARTISTS_CACHE);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setArtists(parsed);
          setLoading(false);
        }
      }
    } catch {}

    supabase
      .from("sellers")
      .select("id, store_name, store_slug, bio, avatar_url, specialty")
      .eq("kyc_status", "approved")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        const list = data || [];
        setArtists(list);
        setLoading(false);
        try {
          localStorage.setItem(ARTISTS_CACHE, JSON.stringify(list));
        } catch {}
      });
  }, []);

  const filtered = artists.filter(
    (a) =>
      !q.trim() ||
      a.store_name?.toLowerCase().includes(q.toLowerCase()) ||
      a.specialty?.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e1326]">Verified Artists & Creators</h1>
          <p className="text-xs text-[#6b5876]">Follow your favorite handmade craft & art creators and explore their portfolios.</p>
        </div>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Find an artist..."
          className="sakura-input rounded-full px-4 py-2 text-sm sm:w-64"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 rounded-2xl border border-[#f1e6ee] wc-shimmer" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="sakura-card rounded-3xl p-10 text-center space-y-2">
          <p className="text-sm font-bold text-[#1e1326]">No artists found yet</p>
          <Link href="/creator/login" className="sakura-btn inline-block rounded-full px-5 py-2 text-xs font-bold">
            Create Your Artist Portfolio
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((a) => (
            <Link key={a.id} prefetch={true} data-sfx="card" href={`/artist/${a.store_slug}`} className="store-card rounded-2xl p-5 flex items-start gap-4">
              <ArtistAvatar avatarUrl={a.avatar_url} name={a.store_name} size="lg" />
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate font-extrabold text-[#1e1326]">{a.store_name}</h2>
                  <span className="text-xs text-pink-500">✦</span>
                </div>
                <p className="text-xs font-semibold text-pink-600">{a.specialty || "Handmade Crafts & Art"}</p>
                <p className="line-clamp-2 text-xs text-[#6b5876]">{a.bio || "Handmade craft creator on WishCraft."}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
