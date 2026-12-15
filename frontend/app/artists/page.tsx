"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ArtistsDirectoryPage() {
  const [artists, setArtists] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("sellers")
      .select("id, store_name, store_slug, bio, avatar_url, specialty")
      .eq("kyc_status", "approved")
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setArtists(data || []);
        setLoading(false);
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
          <p className="text-xs text-[#6b5876]">Follow your favorite anime & gacha craft creators and explore their portfolios.</p>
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
            <div key={n} className="h-32 animate-pulse rounded-2xl bg-pink-100/60" />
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
            <Link key={a.id} href={`/artist/${a.store_slug}`} className="sakura-card rounded-2xl p-5 flex items-start gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-pink-200 to-purple-200 text-2xl shrink-0 overflow-hidden">
                {a.avatar_url?.startsWith("http") ? (
                  <img src={a.avatar_url} alt={a.store_name} className="h-full w-full object-cover" />
                ) : (
                  <span>{a.avatar_url || "🌸"}</span>
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate font-extrabold text-[#1e1326]">{a.store_name}</h2>
                  <span className="text-xs text-pink-500">✦</span>
                </div>
                <p className="text-xs font-semibold text-pink-600">{a.specialty || "Anime & Gacha Crafts"}</p>
                <p className="line-clamp-2 text-xs text-[#6b5876]">{a.bio || "Handmade fan-art creator on WishCraft."}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
