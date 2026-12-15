"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SecretAdminDashboard() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [sellers, setSellers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);

  const loadData = async () => {
    const { data: s } = await supabase.from("sellers").select("*").order("created_at", { ascending: false });
    const { data: p } = await supabase
      .from("products")
      .select("*, sellers(store_name)")
      .order("created_at", { ascending: false });
    setSellers(s || []);
    setProducts(p || []);
  };

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        window.location.href = "/control-x9k7m2/login";
        return;
      }
      const { data: u } = await supabase.from("users").select("role").eq("id", data.user.id).single();
      if (u?.role === "admin") {
        setIsAdmin(true);
        loadData();
      } else {
        setIsAdmin(false);
      }
    });
  }, []);

  const updateSeller = async (id: string, kyc_status: string, commission_percent: number) => {
    await supabase.from("sellers").update({ kyc_status, commission_percent }).eq("id", id);
    loadData();
  };

  const updateProduct = async (id: string, status: string, listing_type: string) => {
    await supabase.from("products").update({ status, listing_type }).eq("id", id);
    loadData();
  };

  if (isAdmin === null) return <div className="p-8 text-center text-slate-400">Checking access...</div>;
  if (!isAdmin) return <div className="p-8 text-center text-rose-400">404 — Page Not Found</div>;

  return (
    <div className="space-y-8">
      <section>
        <h1 className="mb-3 text-xl font-bold text-amber-400">Admin — Seller KYC &amp; Commission Control</h1>
        <div className="space-y-3">
          {sellers.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div>
                <p className="font-semibold text-white">{s.store_name}</p>
                <p className="text-xs text-slate-400">
                  Pincode: {s.pickup_pincode} | Status: {s.kyc_status} | Commission: {s.commission_percent}%
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => updateSeller(s.id, "approved", s.commission_percent || 10)}
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Approve (10%)
                </button>
                <button
                  onClick={() => updateSeller(s.id, "rejected", s.commission_percent || 10)}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold text-white">Product Verification (Direct vs Live Auction)</h2>
        <div className="space-y-3">
          {products.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4">
              <div className="flex items-center gap-3">
                {p.media_urls?.[0] && (
                  <img src={p.media_urls[0]} alt={p.title} className="h-14 w-14 rounded-lg object-cover" />
                )}
                <div>
                  <p className="font-semibold text-white">{p.title}</p>
                  <p className="text-xs text-slate-400">
                    ₹{p.seller_price} | Seller: {p.sellers?.store_name} | Status: {p.status} ({p.listing_type})
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => updateProduct(p.id, "approved", "direct")}
                  className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Approve Direct
                </button>
                <button
                  onClick={() => updateProduct(p.id, "approved", "auction")}
                  className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950"
                >
                  Approve Auction
                </button>
                <button
                  onClick={() => updateProduct(p.id, "rejected", p.listing_type)}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
