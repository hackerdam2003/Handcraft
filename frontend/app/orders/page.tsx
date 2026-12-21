"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import PhoneInput, { isValidIntlPhone } from "@/components/PhoneInput";
import { playSfx } from "@/lib/soundEngine";

const TRACK_STEPS = [
  { key: "confirmed", label: "Confirmed" },
  { key: "packed", label: "Packed" },
  { key: "pickup_scheduled", label: "Pickup Set" },
  { key: "shipped", label: "In Transit" },
  { key: "out_for_delivery", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
];

function getStepIndex(status?: string): number {
  const s = (status || "confirmed").toLowerCase();
  if (s === "cancelled") return -1;
  if (s === "delivered") return 5;
  if (s === "out_for_delivery") return 4;
  if (s === "shipped") return 3;
  if (s === "pickup_scheduled") return 2;
  if (s === "packed") return 1;
  return 0;
}

const STATUS_LABELS: Record<string, { label: string; style: string }> = {
  pending_payment: { label: "Order Placed • Pending", style: "bg-amber-50 text-amber-700 border-amber-200" },
  confirmed: { label: "Confirmed • Waiting for Artist", style: "bg-pink-50 text-pink-700 border-pink-200" },
  paid: { label: "Paid & Confirmed", style: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  packed: { label: "Packed by Artist", style: "bg-purple-50 text-purple-700 border-purple-200" },
  pickup_scheduled: { label: "Courier Pickup Scheduled", style: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  shipped: { label: "In Transit (Shipped)", style: "bg-sky-50 text-sky-700 border-sky-200" },
  out_for_delivery: { label: "Out for Delivery", style: "bg-amber-50 text-amber-800 border-amber-300" },
  delivered: { label: "✓ Delivered", style: "bg-emerald-50 text-emerald-700 border-emerald-200" },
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
  const [liveTrack, setLiveTrack] = useState<Record<string, any>>({});
  const [trackingBusy, setTrackingBusy] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  async function fetchOrders(userId: string) {
    const { data: list } = await supabase
      .from("orders")
      .select("*, order_items(id, quantity, unit_price, item_status, product_id, products(id, title, slug, media_urls))")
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

  async function cancelOrder(orderId: string) {
    if (!window.confirm("Cancel this order? Stock will be automatically restored to the Artist.")) return;
    setCancellingId(orderId);
    try {
      const { error } = await supabase.rpc("buyer_cancel_order", { p_order_id: orderId });
      if (error) throw error;
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: "cancelled" } : o))
      );
      playSfx("success");
    } catch (err: any) {
      playSfx("error");
      alert(err.message || "Could not cancel order. Make sure v25 SQL is applied in Supabase.");
    } finally {
      setCancellingId(null);
    }
  }

  async function refreshLiveTracking(order: any) {
    if (!order.awb_code) return;
    setTrackingBusy(order.id);
    try {
      const res = await fetch("/api/shiprocket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "track", awb: order.awb_code }),
      });
      const data = await res.json();
      setLiveTrack((prev) => ({ ...prev, [order.id]: data }));
      if (data.ok) playSfx("success");
    } catch {
      playSfx("error");
    } finally {
      setTrackingBusy(null);
    }
  }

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
    const cleanPhone = String(addrForm.phone || "").trim();
    if (!isValidIntlPhone(cleanPhone)) {
      playSfx("error");
      setSaveMsg("Please enter a valid phone number with country code (7–15 digits).");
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
      playSfx("error");
      setSaveMsg(`Could not update address: ${error.message}`);
      return;
    }
    playSfx("success");
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, shipping_address: updated } : o))
    );
    setEditingOrderId(null);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-black text-[#18131d]">Order History & Live Tracking</h1>
        <Link href="/profile" className="text-xs font-extrabold accent-text hover:underline">
          Saved Address Settings →
        </Link>
      </div>

      {justPlacedId && (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-800 space-y-1">
          <div className="text-sm font-black">✓ Claim Confirmed!</div>
          <p>Order #{String(justPlacedId).slice(0, 8)} is saved and the Artist has been notified to pack your piece. Track live delivery updates right below.</p>
        </div>
      )}

      {loading ? (
        <div className="h-40 rounded-3xl border border-[#f1e6ee] wc-shimmer" />
      ) : orders.length === 0 ? (
        <div className="store-card rounded-3xl p-10 text-center space-y-3">
          <p className="text-sm font-black text-[#18131d]">No orders yet</p>
          <p className="text-xs text-[#6c6178]">Once you claim a handmade craft or free gift drop, live delivery tracking will appear here.</p>
          <Link href="/" className="sakura-btn inline-block rounded-full px-5 py-2.5 text-xs font-extrabold">
            Explore Drops
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => {
            const addr = o.shipping_address || {};
            const st = STATUS_LABELS[o.status] || {
              label: o.status || "Confirmed",
              style: "bg-[#fff0f6] accent-text border-pink-200",
            };
            const stepIdx = getStepIndex(o.status);
            const canEditAddress = ["pending_payment", "confirmed", "paid"].includes(o.status || "");
            const canCancel = ["pending_payment", "confirmed", "paid", "packed"].includes(o.status || "");
            const items = o.order_items || [];
            const events = Array.isArray(o.tracking_events) ? o.tracking_events : [];
            const live = liveTrack[o.id];

            return (
              <div key={o.id} className="store-card rounded-3xl p-5 space-y-4">
                {/* Order Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1e6ee] pb-3">
                  <div>
                    <div className="text-xs font-extrabold text-[#1b1421]">
                      Order #{String(o.id).slice(0, 8)} • {(o.payment_method || "cod").toUpperCase()}
                    </div>
                    <div className="text-[11px] text-[#6c6178]">
                      Placed on {new Date(o.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </div>
                    {o.razorpay_payment_id && (
                      <div className="text-[10px] font-bold text-emerald-700 font-mono">
                        ✓ Razorpay ID: {o.razorpay_payment_id}
                      </div>
                    )}
                    {o.payment_utr && !o.razorpay_payment_id && (
                      <div className="text-[10px] font-bold text-emerald-700 font-mono">
                        ⚡ UPI UTR: {o.payment_utr}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-3 py-1 text-[11px] font-extrabold ${st.style}`}>
                      {st.label}
                    </span>
                    <span className="text-sm font-black accent-text">₹{o.total_amount}</span>
                    {canCancel && (
                      <button
                        type="button"
                        disabled={cancellingId === o.id}
                        onClick={() => cancelOrder(o.id)}
                        className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[10px] font-extrabold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                      >
                        {cancellingId === o.id ? "Cancelling..." : "Cancel Order"}
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Delivery Progress Bar */}
                {stepIdx >= 0 && (
                  <div className="rounded-2xl bg-[#fcf9fb] border border-[#f1e6ee] p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#1b1421]">📦 Live Delivery Tracking</span>
                      {o.estimated_delivery && (
                        <span className="text-[11px] font-bold text-emerald-700">ETA: {o.estimated_delivery}</span>
                      )}
                    </div>

                    <div className="grid grid-cols-6 gap-1">
                      {TRACK_STEPS.map((step, i) => {
                        const done = i <= stepIdx;
                        const active = i === stepIdx;
                        return (
                          <div key={step.key} className="flex flex-col items-center text-center gap-1">
                            <div
                              className={`h-2 w-full rounded-full transition ${
                                done ? "bg-[#ff3b82]" : "bg-[#eadce6]"
                              }`}
                            />
                            <span
                              className={`text-[9px] sm:text-[10px] leading-tight font-extrabold ${
                                active ? "accent-text" : done ? "text-[#1b1421]" : "text-[#9c8fa8]"
                              }`}
                            >
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {(o.courier_name || o.awb_code || o.pickup_scheduled_at) && (
                      <div className="rounded-xl bg-white border border-[#f1e6ee] p-2.5 text-[11px] text-[#4a3e54] flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          {o.courier_name && (
                            <div>
                              Courier: <strong className="text-[#1b1421]">{o.courier_name}</strong>
                              {o.awb_code ? ` • AWB: ${o.awb_code}` : ""}
                            </div>
                          )}
                          {o.pickup_scheduled_at && (
                            <div>Pickup Window: <strong>{o.pickup_scheduled_at}</strong></div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {o.awb_code && (
                            <button
                              type="button"
                              disabled={trackingBusy === o.id}
                              onClick={() => refreshLiveTracking(o)}
                              className="rounded-full border border-pink-200 bg-[#fff0f6] px-3 py-1 text-[10px] font-extrabold accent-text"
                            >
                              {trackingBusy === o.id ? "Checking..." : "Refresh Live Scan"}
                            </button>
                          )}
                          {(o.tracking_url || o.awb_code) && (
                            <a
                              href={o.tracking_url || `https://shiprocket.co/tracking/${o.awb_code}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-full bg-[#1b1421] px-3 py-1 text-[10px] font-extrabold text-white"
                            >
                              Track Live ↗
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {live && (
                      <div className="rounded-xl bg-white border border-pink-200 p-2.5 text-[11px] space-y-1">
                        {live.ok ? (
                          <>
                            <div className="font-extrabold text-emerald-700">Live Shiprocket Status: {live.currentStatus}</div>
                            {Array.isArray(live.scans) && live.scans.slice(0, 3).map((sc: any, idx: number) => (
                              <div key={idx} className="text-[#4a3e54]">• {sc.status} {sc.location ? `(${sc.location})` : ""} — {sc.at}</div>
                            ))}
                          </>
                        ) : (
                          <div className="text-amber-800 font-semibold">{live.error}</div>
                        )}
                      </div>
                    )}

                    {events.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-[#f1e6ee]">
                        {events.slice(-4).reverse().map((ev: any, idx: number) => (
                          <div key={idx} className="flex items-start justify-between gap-2 text-[11px]">
                            <span className="text-[#3f2c4d]">
                              <strong>{ev.title || ev.status}</strong>{ev.note ? ` — ${ev.note}` : ""}
                            </span>
                            {ev.at && (
                              <span className="text-[10px] text-[#8e8299] shrink-0">
                                {new Date(ev.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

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
                      <input
                        value={addrForm.fullName}
                        onChange={(e) => setAddrForm({ ...addrForm, fullName: e.target.value })}
                        placeholder="Full Name"
                        className="sakura-input w-full rounded-xl px-3 py-2 text-xs"
                      />
                      <PhoneInput
                        value={addrForm.phone}
                        onChange={(val) => setAddrForm({ ...addrForm, phone: val })}
                        placeholder="Phone number"
                      />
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
                          maxLength={10}
                          value={addrForm.pincode}
                          onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value.replace(/[^a-zA-Z0-9 -]/g, "") })}
                          placeholder="Postal / PIN"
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
                        {addr.fullName} {addr.phone ? `• ${addr.phone}` : ""}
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
