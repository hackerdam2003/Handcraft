"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function SecretAdminDashboard() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<"products" | "artists" | "orders" | "fans">("products");
  const [sellers, setSellers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [fans, setFans] = useState<any[]>([]);

  const loadData = async () => {
    const [{ data: s }, { data: p }, { data: o }, { data: u }] = await Promise.all([
      supabase.from("sellers").select("*").order("created_at", { ascending: false }),
      supabase.from("products").select("*, sellers(store_name, store_slug)").order("created_at", { ascending: false }),
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase.from("users").select("*").order("created_at", { ascending: false }),
    ]);
    setSellers(s || []);
    setProducts(p || []);
    setOrders(o || []);
    setFans(u || []);
  };

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        window.location.href = "/control-x9k7m2/login";
        return;
      }
      const { data: u } = await supabase.from("users").select("role").eq("id", data.user.id).maybeSingle();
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

  const updateProduct = async (id: string, status: string) => {
    await supabase.from("products").update({ status }).eq("id", id);
    loadData();
  };

  const updateOrderStatus = async (id: string, status: string) => {
    await supabase.from("orders").update({ status }).eq("id", id);
    loadData();
  };

  if (isAdmin === null) return <div className="p-10 text-center text-xs font-bold text-[#6c6178]">Checking access...</div>;
  if (!isAdmin) return <div className="p-10 text-center text-sm font-bold text-rose-600">404 — Page Not Found</div>;

  return (
    <div className="space-y-6">
      <div className="store-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="rounded-full bg-[#fff0f6] px-3 py-1 text-[10px] font-extrabold accent-text">
            Admin Control Center
          </span>
          <h1 className="mt-1 text-xl font-black text-[#1b1421]">WishCraft Operations & Moderation</h1>
        </div>
        <button onClick={loadData} className="sakura-btn rounded-full px-4 py-2 text-xs font-extrabold">
          Refresh Data
        </button>
      </div>

      {/* Live Overview Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Registered Users", val: fans.length },
          { label: "Artists / Studios", val: sellers.length },
          { label: "Creations", val: products.length },
          { label: "Total Orders", val: orders.length },
        ].map((k) => (
          <div key={k.label} className="store-card rounded-2xl p-4">
            <div className="text-[11px] font-bold text-[#6c6178]">{k.label}</div>
            <div className="mt-1 text-2xl font-black accent-text">{k.val}</div>
          </div>
        ))}
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "products", label: `Creations (${products.length})` },
          { id: "artists", label: `Artists (${sellers.length})` },
          { id: "orders", label: `Orders (${orders.length})` },
          { id: "fans", label: `Users (${fans.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
              tab === t.id ? "sakura-btn" : "bg-white border border-[#f1e6ee] text-[#4a3e54]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "products" && (
        <div className="space-y-3">
          {products.length === 0 ? (
            <div className="store-card rounded-2xl p-8 text-center text-xs text-[#6c6178]">No creations uploaded yet.</div>
          ) : (
            products.map((p) => (
              <div key={p.id} className="store-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {p.media_urls?.[0] && (
                    <img src={p.media_urls[0]} alt={p.title} className="h-14 w-14 rounded-xl object-cover border border-[#f1e6ee]" />
                  )}
                  <div className="min-w-0">
                    <Link href={`/product/${p.slug}`} className="font-extrabold text-sm text-[#1b1421] hover:underline truncate block">
                      {p.title}
                    </Link>
                    <p className="text-xs text-[#6c6178]">
                      ₹{p.seller_price} • Stock: {p.stock_qty ?? 1} • Artist: {p.sellers?.store_name || "Unknown"} • Status: <strong>{p.status}</strong>
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => updateProduct(p.id, "approved")} className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white">
                    Approve Live
                  </button>
                  <button onClick={() => updateProduct(p.id, "rejected")} className="rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-extrabold text-white">
                    Hide / Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "artists" && (
        <div className="space-y-3">
          {sellers.length === 0 ? (
            <div className="store-card rounded-2xl p-8 text-center text-xs text-[#6c6178]">No artist profiles yet.</div>
          ) : (
            sellers.map((s) => (
              <div key={s.id} className="store-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-extrabold text-sm text-[#1b1421]">{s.store_name}</div>
                  <div className="text-xs text-[#6c6178]">
                    Phone: {s.phone || "—"} • Pincode: {s.pickup_pincode || "—"} • Status: <strong>{s.kyc_status}</strong>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => updateSeller(s.id, "approved", s.commission_percent || 10)} className="rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white">
                    Verify Artist
                  </button>
                  <button onClick={() => updateSeller(s.id, "rejected", s.commission_percent || 10)} className="rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-extrabold text-white">
                    Suspend
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <div className="store-card rounded-2xl p-8 text-center text-xs text-[#6c6178]">No orders placed yet.</div>
          ) : (
            orders.map((o) => {
              const a = o.shipping_address || {};
              return (
                <div key={o.id} className="store-card rounded-2xl p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-extrabold text-[#1b1421]">
                      Order #{String(o.id).slice(0, 8)} • ₹{o.total_amount}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {["paid", "shipped", "delivered", "cancelled"].map((st) => (
                        <button
                          key={st}
                          onClick={() => updateOrderStatus(o.id, st)}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                            o.status === st ? "sakura-btn" : "border border-[#f1e6ee] bg-white text-[#4a3e54]"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="text-xs text-[#6c6178]">
                    Deliver to: <strong>{a.fullName || "—"}</strong> ({a.phone || "—"}) — {a.address || "—"}, {[a.city, a.state, a.pincode].filter(Boolean).join(", ")}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "fans" && (
        <div className="space-y-2.5">
          {fans.map((u) => (
            <div key={u.id} className="store-card rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-extrabold text-[#1b1421]">{u.full_name || "Unnamed User"}</div>
                <div className="text-[#6c6178]">{u.email} • Phone: {u.phone || "—"}</div>
              </div>
              <span className="rounded-full bg-[#fff0f6] px-3 py-1 text-[11px] font-extrabold accent-text">
                {u.role || "customer"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
