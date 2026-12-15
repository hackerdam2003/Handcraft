"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const STATUS_LABELS: Record<string, { label: string; style: string }> = {
  pending_payment: { label: "Order Placed • Payment Pending", style: "bg-amber-50 text-amber-700 border-amber-200" },
  paid: { label: "Paid & Confirmed", style: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  shipped: { label: "Shipped", style: "bg-sky-50 text-sky-700 border-sky-200" },
  delivered: { label: "Delivered", style: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cancelled: { label: "Cancelled", style: "bg-rose-50 text-rose-700 border-rose-200" },
};

function OrdersInner() {
  const searchParams = useSearchParams();
  const justPlacedId = searchParams.get("placed");

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [addrForm, setAddrForm] = useState<any>({});
  const [saveMsg, setSaveMsg] = useState("");
  const [savingAddr, setSavingAddr] = useState(false);

  async function fetchOrders(userId: string) {
    const { data: list } = await supabase
      .from("orders")
      .select("*, order_items(id, quantity, unit_price, product_id, products(id, title, slug, media_urls))")
      .eq("buyer_id", userId)
      .order("created_at", { ascending: false });
    setOrders(list || []);
    setLoading(false);
  }

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        window.location.href = "/login?next=/orders";
        return;
      }
      await fetchOrders(data.user.id);
    });
  }, []);

  function startEditAddress(order: any) {
    const a = order.shipping_address || {};
    setEditingOrderId(order.id);
    setSaveMsg("");
    setAddrForm({
      fullName: a.fullName || "",
      phone: a.phone || "",
      address: a.address || "",
      city: a.city || "",
      state: a.state || "",
      pincode: a.pincode || "",
      gpsLat: a.gpsLat ?? null,
      gpsLng: a.gpsLng ?? null,
    });
  }

  async function saveUpdatedAddress(orderId: string) {
    const cleanPhone = String(addrForm.phone || "").replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      setSaveMsg("Please enter a valid 10-digit mobile number.");
      return;
    }
    setSavingAddr(true);
    setSaveMsg("");
    const updated = { ...addrForm, phone: cleanPhone };
    const { error } = await supabase
      .from("orders")
      .update({ shipping_address: updated })
      .eq("id", orderId);

    setSavingAddr(false);
    if (error) {
      setSaveMsg(`Could not update address: ${error.message}`);
      return;
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, shipping_address: updated } : o))
    );
    setEditingOrderId(null);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-black text-[#18131d]">Order History & Delivery</h1>
        <Link href="/profile" className="text-xs font-extrabold accent-text hover:underline">
          Saved Address Settings →
        </Link>
      </div>

      {justPlacedId && (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800 space-y-1">
          <div className="text-sm font-black">✓ Order Placed Successfully!</div>
          <p>Order #{String(justPlacedId).slice(0, 8)} is saved below with your delivery address. You can update the delivery address until it ships.</p>
        </div>
      )}

      {loading ? (
        <div className="h-32 animate-pulse rounded-3xl bg-white border border-[#f1e6ee]" />
      ) : orders.length === 0 ? (
        <div className="store-card rounded-3xl p-10 text-center space-y-3">
          <p className="text-sm font-black text-[#18131d]">No orders yet</p>
          <p className="text-xs text-[#6c6178]">Once you claim a handmade craft or free gift drop, your order and delivery address will appear here.</p>
          <Link href="/" className="sakura-btn inline-block rounded-full px-5 py-2.5 text-xs font-extrabold">
            Explore Drops
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const addr = o.shipping_address || {};
            const st = STATUS_LABELS[o.status] || {
              label: o.status || "Placed",
              style: "bg-[#fff0f6] accent-text border-pink-200",
            };
            const canEditAddress = o.status === "pending_payment" || o.status === "paid";
            const items = o.order_items || [];

            return (
              <div key={o.id} className="store-card rounded-3xl p-5 space-y-4">
                {/* Order Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1e6ee] pb-3">
                  <div>
                    <div className="text-xs font-extrabold text-[#1b1421]">
                      Order #{String(o.id).slice(0, 8)}
                    </div>
                    <div className="text-[11px] text-[#6c6178]">
                      Placed on {new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full border px-3 py-1 text-[11px] font-extrabold ${st.style}`}>
                      {st.label}
                    </span>
                    <span className="text-sm font-black accent-text">₹{o.total_amount}</span>
                  </div>
                </div>

                {/* Ordered Items */}
                {items.length > 0 && (
                  <div className="space-y-2">
                    {items.map((it: any) => {
                      const prod = it.products;
                      const thumb = Array.isArray(prod?.media_urls) ? prod.media_urls[0] : null;
                      return (
                        <div key={it.id} className="flex items-center gap-3 rounded-2xl bg-[#fcf9fb] border border-[#f1e6ee] p-2.5">
                          <div className="h-12 w-12 rounded-xl bg-white overflow-hidden shrink-0 border border-[#f1e6ee]">
                            {thumb && <img src={thumb} alt={prod?.title || "Item"} className="h-full w-full object-cover" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            {prod?.slug ? (
                              <Link href={`/product/${prod.slug}`} className="truncate block text-xs font-extrabold text-[#1b1421] hover:underline">
                                {prod.title}
                              </Link>
                            ) : (
                              <div className="truncate text-xs font-extrabold text-[#1b1421]">Handmade Creation</div>
                            )}
                            <div className="text-[11px] text-[#6c6178]">
                              Qty: {it.quantity} • {it.unit_price === 0 ? "₹0 (Free Gift)" : `₹${it.unit_price}`}
                            </div>
                          </div>
                          {prod?.slug && (
                            <Link
                              href={`/product/${prod.slug}`}
                              className="shrink-0 rounded-full border border-pink-200 bg-[#fff0f6] px-3 py-1 text-[11px] font-extrabold accent-text"
                            >
                              ★ Review
                            </Link>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Delivery Address Box */}
                <div className="rounded-2xl bg-[#fcf9fb] border border-[#f1e6ee] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-[#1b1421]">Delivery Address</span>
                    {canEditAddress && editingOrderId !== o.id && (
                      <button
                        type="button"
                        onClick={() => startEditAddress(o)}
                        className="text-[11px] font-extrabold accent-text hover:underline"
                      >
                        Edit Address
                      </button>
                    )}
                  </div>

                  {editingOrderId === o.id ? (
                    <div className="space-y-2.5 pt-1">
                      <div className="grid sm:grid-cols-2 gap-2">
                        <input
                          value={addrForm.fullName}
                          onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                          placeholder="Full Name"
                          className="sakura-input rounded-xl px-3 py-2 text-xs"
                        />
                        <input
                          maxLength={10}
                          value={addrForm.phone}
                          onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value.replace(/\D/g, "") })}
                          placeholder="10-digit Mobile"
                          className="sakura-input rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <input
                        value={addrForm.address}
                        onChange={(e) => setAddrForm({ ...addrForm, address: e.target.value })}
                        placeholder="House / Flat, Street, Landmark"
                        className="sakura-input w-full rounded-xl px-3 py-2 text-xs"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          value={addrForm.city}
                          onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                          placeholder="City"
                          className="sakura-input rounded-xl px-2.5 py-2 text-xs"
                        />
                        <input
                          value={addrForm.state}
                          onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                          placeholder="State"
                          className="sakura-input rounded-xl px-2.5 py-2 text-xs"
                        />
                        <input
                          maxLength={6}
                          value={addrForm.pincode}
                          onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value.replace(/\D/g, "") })}
                          placeholder="Pincode"
                          className="sakura-input rounded-xl px-2.5 py-2 text-xs"
                        />
                      </div>
                      {saveMsg && <p className="text-[11px] font-bold text-rose-600">{saveMsg}</p>}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingAddr}
                          onClick={() => saveUpdatedAddress(o.id)}
                          className="sakura-btn rounded-full px-4 py-1.5 text-xs font-extrabold disabled:opacity-60"
                        >
                          {savingAddr ? "Saving..." : "Save Address"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingOrderId(null)}
                          className="rounded-full border border-[#f1e6ee] bg-white px-4 py-1.5 text-xs font-bold text-[#6c6178]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : addr.address || addr.city || addr.fullName ? (
                    <div className="text-xs text-[#4a3e54] space-y-0.5">
                      <div className="font-bold text-[#1b1421]">
                        {addr.fullName} {addr.phone ? `• +91 ${addr.phone}` : ""}
                      </div>
                      <div>{addr.address}</div>
                      <div>{[addr.city, addr.state, addr.pincode].filter(Boolean).join(", ")}</div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6c6178]">No address recorded. Tap Edit Address to add your delivery details.</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl py-10 text-center text-xs text-[#6c6178]">Loading orders...</div>}>
      <OrdersInner />
    </Suspense>
  );
}
