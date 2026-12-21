"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { BagItem, getBag, removeFromBag, syncBagStocks, updateBagQty } from "@/lib/cart";
import { supabase } from "@/lib/supabase";

export default function BagPage() {
  const [items, setItems] = useState<BagItem[]>([]);

  useEffect(() => {
    const sync = () => setItems(getBag());
    sync();

    const current = getBag();
    if (current.length > 0) {
      supabase
        .from("products")
        .select("id, stock_qty")
        .in("id", current.map((x) => x.id))
        .then(({ data }) => {
          if (data) {
            const map: Record<string, number> = {};
            data.forEach((p: any) => {
              map[p.id] = Number(p.stock_qty ?? 1);
            });
            setItems(syncBagStocks(map));
          }
        });
    }

    window.addEventListener("wishcraft-bag-updated", sync);
    return () => window.removeEventListener("wishcraft-bag-updated", sync);
  }, []);

  async function proceedToBuy() {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      window.location.href = `/login?next=${encodeURIComponent("/checkout")}`;
      return;
    }
    window.location.href = "/checkout";
  }

  const hasSoldOut = items.some((x) => Number(x.stock_qty ?? 1) <= 0);
  const subtotal = items.reduce((s, x) => s + x.price * x.qty, 0);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-xl font-extrabold text-[#18131d]">My Bag ({items.reduce((s, x) => s + x.qty, 0)})</h1>

      {items.length === 0 ? (
        <div className="store-card rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-bold text-[#18131d]">Your bag is empty</p>
          <Link href="/" className="sakura-btn inline-block rounded-full px-5 py-2 text-xs font-bold">
            Continue Browsing
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const rawStock = Number(item.stock_qty ?? 1);
            const isSoldOut = rawStock <= 0;
            const maxStock = Math.max(1, rawStock);
            const atMax = isSoldOut || item.qty >= maxStock;
            return (
              <div key={item.id} className="store-card rounded-2xl p-3.5 flex items-center gap-3.5">
                <div className="h-16 w-16 rounded-xl bg-[#f5f0f6] overflow-hidden shrink-0">
                  {item.image && <img src={item.image} alt={item.title} className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/product/${item.slug}`} className="truncate block text-sm font-bold text-[#18131d]">
                    {item.title}
                  </Link>
                  <div className="text-[11px] text-[#665c70]">by {item.artist_name}</div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-sm font-extrabold accent-text">
                      {item.price === 0 ? "₹0 (Free Gift)" : `₹${item.price}`}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isSoldOut ? "bg-rose-100 text-rose-700" : "text-amber-700 bg-amber-50"}`}>
                      {isSoldOut ? "Sold Out" : `Stock: ${maxStock}`}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-sfx="qty_down"
                    onClick={() => updateBagQty(item.id, -1)}
                    className="h-7 w-7 rounded-lg border border-[#eee6ef] bg-[#faf8fa] text-xs font-bold"
                  >
                    -
                  </button>
                  <span className="text-xs font-bold w-4 text-center">{item.qty}</span>
                  <button
                    type="button"
                    disabled={atMax}
                    data-sfx="qty_up"
                    onClick={() => updateBagQty(item.id, 1)}
                    className="h-7 w-7 rounded-lg border border-[#eee6ef] bg-[#faf8fa] text-xs font-bold disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    data-sfx="remove"
                    onClick={() => removeFromBag(item.id)}
                    className="ml-1 text-[11px] font-bold text-[#8e8299] hover:text-rose-600"
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}

          <div className="store-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="text-xs text-[#665c70]">Items Subtotal (Delivery & handling at checkout)</div>
              <div className="text-xl font-extrabold text-[#18131d]">₹{subtotal}</div>
            </div>
            <button type="button" disabled={hasSoldOut} data-sfx="collect" onClick={proceedToBuy} className="sakura-btn rounded-xl px-7 py-3 text-sm font-extrabold disabled:opacity-45 disabled:cursor-not-allowed">
              {hasSoldOut ? "Remove Sold Out Item First" : "Proceed to Claim →"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
