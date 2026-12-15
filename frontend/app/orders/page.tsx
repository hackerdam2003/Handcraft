"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        window.location.href = "/login?next=/orders";
        return;
      }
      const { data: list } = await supabase
        .from("orders")
        .select("*")
        .eq("buyer_id", data.user.id)
        .order("created_at", { ascending: false });
      setOrders(list || []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-xl font-extrabold text-[#18131d]">Order History</h1>
      {loading ? (
        <div className="h-32 animate-pulse rounded-2xl bg-white border border-[#eee6ef]" />
      ) : orders.length === 0 ? (
        <div className="store-card rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-bold text-[#18131d]">No orders yet</p>
          <Link href="/" className="sakura-btn inline-block rounded-full px-5 py-2 text-xs font-bold">
            Explore Store
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="store-card rounded-2xl p-4 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-bold text-[#665c70]">Order #{String(o.id).slice(0, 8)}</div>
                <div className="text-sm font-extrabold text-[#18131d]">Total: ₹{o.total_amount}</div>
                <div className="text-[11px] text-[#665c70]">{new Date(o.created_at).toLocaleDateString()}</div>
              </div>
              <span className="rounded-full bg-[#fff0f6] px-3 py-1 text-xs font-extrabold accent-text">
                {o.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
