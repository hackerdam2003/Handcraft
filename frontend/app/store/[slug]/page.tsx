"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useParams } from "next/navigation";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function SellerStorePage() { const params = useParams();
  const [seller, setSeller] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [followers, setFollowers] = useState(0);
  const [following, setFollowing] = useState(false);

  useEffect(() => {
    async function load() {
      const { data: s } = await supabase
        .from("sellers")
        .select("*")
        .eq("store_slug", String(String(String(params.slug))))
        .eq("kyc_status", "approved")
        .single();
      if (!s) return;
      setSeller(s);

      const { data: prods } = await supabase
        .from("products")
        .select("*")
        .eq("seller_id", s.id)
        .eq("status", "approved");
      setProducts(prods || []);

      const { count } = await supabase
        .from("seller_follows")
        .select("*", { count: "exact", head: true })
        .eq("seller_id", s.id);
      setFollowers(count || 0);

      const { data: auth } = await supabase.auth.getUser();
      if (auth.user) {
        const { data: f } = await supabase
          .from("seller_follows")
          .select("*")
          .match({ customer_id: auth.user.id, seller_id: s.id })
          .single();
        if (f) setFollowing(true);
      }
    }
    load();
  }, [String(String(String(params.slug)))]);

  const toggleFollow = async () => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return alert("Please login to follow sellers.");
    if (!following) {
      await supabase.from("seller_follows").upsert({ customer_id: auth.user.id, seller_id: seller.id });
      setFollowers((n) => n + 1);
      setFollowing(true);
    } else {
      await supabase.from("seller_follows").delete().match({ customer_id: auth.user.id, seller_id: seller.id });
      setFollowers((n) => Math.max(0, n - 1));
      setFollowing(false);
    }
  };

  if (!seller) return <div className="p-8 text-center text-slate-400">Seller store not found.</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div>
          <h1 className="text-2xl font-bold text-white">{seller.store_name}</h1>
          <p className="mt-1 text-sm text-slate-300">{seller.bio}</p>
          <p className="mt-2 text-xs text-slate-400">{followers} Followers</p>
        </div>
        <button
          onClick={toggleFollow}
          className={`rounded-xl px-5 py-2.5 text-sm font-semibold ${
            following ? "bg-slate-800 text-slate-200" : "bg-violet-600 text-white hover:bg-violet-500"
          }`}
        >
          {following ? "Following ✓" : "+ Follow Seller"}
        </button>
      </div>

      <h2 className="text-lg font-semibold text-white">All Crafts by {seller.store_name}</h2>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.map((p) => (
          <Link
            key={p.id}
            href={`/product/${p.slug}`}
            className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900"
          >
            <img src={p.media_urls?.[0]} alt={p.title} className="aspect-square w-full object-cover" />
            <div className="p-3">
              <p className="truncate text-sm font-semibold text-white">{p.title}</p>
              <p className="mt-1 font-bold text-violet-400">₹{p.seller_price}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
