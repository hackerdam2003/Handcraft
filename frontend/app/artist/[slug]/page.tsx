import type { Metadata } from "next";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ArtistPortfolioClient from "./ArtistPortfolioClient";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { data: s } = await supabase
    .from("sellers")
    .select("store_name, specialty, bio")
    .eq("store_slug", slug)
    .eq("kyc_status", "approved")
    .maybeSingle();

  if (!s) return { title: "Artist Portfolio | WishCraft" };
  return {
    title: `${s.store_name} — ${s.specialty || "Handmade Artist"} | WishCraft`,
    description: s.bio || `Explore handmade creations by ${s.store_name} on WishCraft.`,
  };
}

export default async function ArtistProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const { data: artist } = await supabase
    .from("sellers")
    .select("*")
    .eq("store_slug", slug)
    .eq("kyc_status", "approved")
    .maybeSingle();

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

  const [{ data: prods }, { count: followCount }] = await Promise.all([
    supabase
      .from("products")
      .select("*")
      .eq("seller_id", artist.id)
      .eq("status", "approved")
      .order("created_at", { ascending: false }),
    supabase
      .from("seller_follows")
      .select("*", { count: "exact", head: true })
      .eq("seller_id", artist.id),
  ]);

  const prodList = prods || [];
  const itemLikes: Record<string, number> = {};
  if (prodList.length > 0) {
    const { data: likesRows } = await supabase
      .from("product_likes")
      .select("product_id")
      .in("product_id", prodList.map((p: any) => p.id));

    if (likesRows) {
      likesRows.forEach((r: any) => {
        itemLikes[r.product_id] = (itemLikes[r.product_id] || 0) + 1;
      });
    }
    prodList.forEach((p: any) => {
      if (itemLikes[p.id] === undefined) itemLikes[p.id] = Number(p.likes_count || 0);
    });
  }

  return (
    <ArtistPortfolioClient
      slug={slug}
      initialArtist={artist}
      initialItems={prodList}
      initialItemLikes={itemLikes}
      initialFollowers={followCount || 0}
    />
  );
}
