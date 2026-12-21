"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { BagItem, clearBag, getBag, syncBagStocks } from "@/lib/cart";
import GpsLocationPicker from "@/components/GpsLocationPicker";
import PhoneInput, { isValidIntlPhone } from "@/components/PhoneInput";
import { playSfx } from "@/lib/soundEngine";

const DEFAULT_DELIVERY_FEE = 79;
const HANDLING_FEE = 29;

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && (window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const [user, setUser] = useState<any>(null);
  const [items, setItems] = useState<BagItem[]>([]);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [gpsLat, setGpsLat] = useState<number | null>(null);
  const [gpsLng, setGpsLng] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "upi" | "cod">("razorpay");
  const [deliveryFee, setDeliveryFee] = useState(DEFAULT_DELIVERY_FEE);
  const [courierHint, setCourierHint] = useState("");
  const [upiId, setUpiId] = useState("");
  const [upiName, setUpiName] = useState("WishCraft");
  const [paymentUtr, setPaymentUtr] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const initialBag = getBag();
    setItems(initialBag);

    supabase
      .from("site_settings")
      .select("upi_id, upi_name")
      .eq("id", "main")
      .maybeSingle()
      .then(({ data }) => {
        if (data?.upi_id) setUpiId(data.upi_id.trim());
        if (data?.upi_name) setUpiName(data.upi_name.trim());
      });

    if (initialBag.length > 0) {
      supabase
        .from("products")
        .select("id, stock_qty")
        .in("id", initialBag.map((x) => x.id))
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

    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        window.location.href = `/login?next=${encodeURIComponent("/checkout")}`;
        return;
      }
      setUser(data.user);
      const [{ data: u }, { data: s }] = await Promise.all([
        supabase.from("users").select("*").eq("id", data.user.id).maybeSingle(),
        supabase.from("sellers").select("*").eq("user_id", data.user.id).maybeSingle(),
      ]);
      if (u || s) {
        setFullName(u?.full_name || s?.store_name || "");
        setPhone(u?.phone || s?.phone || "");
        setAddress(u?.address_line || s?.pickup_address || "");
        setCity(u?.city || s?.city || "");
        setStateName(u?.state || s?.state || "");
        setPincode(u?.pincode || s?.pickup_pincode || "");
        setGpsLat(u?.gps_lat ?? s?.gps_lat ?? null);
        setGpsLng(u?.gps_lng ?? s?.gps_lng ?? null);
      }
    });
  }, []);

  // Auto-fetch live Shiprocket delivery rate when a 6-digit Indian pincode is entered
  useEffect(() => {
    const digits = pincode.replace(/\D/g, "");
    if (digits.length !== 6 || items.length === 0) {
      setDeliveryFee(DEFAULT_DELIVERY_FEE);
      setCourierHint("");
      return;
    }
    let cancelled = false;
    fetch("/api/shiprocket", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "rate",
        pickupPincode: items[0]?.pickup_pincode || "492001",
        deliveryPincode: digits,
        cod: paymentMethod === "cod",
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (cancelled) return;
        if (d?.ok && Number(d.deliveryCharge) > 0) {
          setDeliveryFee(Number(d.deliveryCharge));
          setCourierHint(d.courierName ? `${d.courierName}${d.etd ? ` • ETA ${d.etd}` : ""}` : "");
        } else {
          setDeliveryFee(DEFAULT_DELIVERY_FEE);
          setCourierHint("");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDeliveryFee(DEFAULT_DELIVERY_FEE);
          setCourierHint("");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [pincode, paymentMethod, items]);

  const subtotal = items.reduce((s, x) => s + x.price * x.qty, 0);
  const grandTotal = subtotal + (items.length > 0 ? deliveryFee + HANDLING_FEE : 0);

  async function finalizeOrderInDb(
    liveProds: any[] | null,
    opts: {
      method: "razorpay" | "upi" | "cod";
      status: string;
      razorpayOrderId?: string | null;
      razorpayPaymentId?: string | null;
      utr?: string | null;
    }
  ) {
    const trimmedPhone = phone.trim();
    const cleanPin = pincode.trim();

    await supabase.from("users").upsert({
      id: user.id,
      email: user.email,
      full_name: fullName.trim(),
      phone: trimmedPhone,
      address_line: address.trim(),
      city: city.trim(),
      state: stateName.trim(),
      pincode: cleanPin,
      gps_lat: gpsLat,
      gps_lng: gpsLng,
    });

    const { data: order, error } = await supabase
      .from("orders")
      .insert({
        buyer_id: user.id,
        subtotal,
        shipping_charge: deliveryFee,
        platform_commission: HANDLING_FEE,
        total_amount: grandTotal,
        delivery_pincode: cleanPin,
        payment_method: opts.method,
        payment_utr: opts.utr || null,
        razorpay_order_id: opts.razorpayOrderId || null,
        razorpay_payment_id: opts.razorpayPaymentId || null,
        shipping_address: {
          fullName: fullName.trim(),
          phone: trimmedPhone,
          address: address.trim(),
          city: city.trim(),
          state: stateName.trim(),
          pincode: cleanPin,
          gpsLat,
          gpsLng,
        },
        status: opts.status,
        tracking_events: [
          {
            status: opts.status,
            title: opts.status === "paid" ? "Paid Online & Confirmed" : "Order Confirmed",
            note:
              opts.method === "razorpay"
                ? `Verified via Razorpay (${opts.razorpayPaymentId}). Artist notified to pack your piece.`
                : "Artist has been notified to pack your handmade creation.",
            at: new Date().toISOString(),
          },
        ],
      })
      .select()
      .single();

    if (error) throw error;

    const lineItems = items.map((x) => {
      const found = liveProds?.find((p: any) => p.id === x.id);
      return {
        order_id: order.id,
        product_id: x.id,
        seller_id: found?.seller_id || null,
        quantity: x.qty,
        unit_price: x.price,
        item_status: "confirmed",
      };
    });
    const { error: itemErr } = await supabase.from("order_items").insert(lineItems);
    if (itemErr) {
      await supabase.from("orders").delete().eq("id", order.id);
      throw new Error(itemErr.message || "Out of stock — could not reserve this artwork.");
    }

    // Fire-and-forget optional email notification (skips silently if RESEND_API_KEY not set)
    if (user?.email) {
      fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: user.email,
          subject: `WishCraft Order #${String(order.id).slice(0, 8)} Confirmed!`,
          html: `<p>Hi ${fullName.trim()},</p><p>Your handmade creation order <strong>#${String(order.id).slice(0, 8)}</strong> (₹${grandTotal} • ${opts.method.toUpperCase()}) is confirmed! The artist has been notified to pack your piece.</p>`,
        }),
      }).catch(() => {});
    }

    playSfx("success");
    clearBag();
    window.location.href = `/orders?placed=${order.id}`;
  }

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const trimmedPhone = phone.trim();
    const cleanPin = pincode.trim();
    if (!isValidIntlPhone(trimmedPhone)) {
      playSfx("error");
      setMsg("Please enter a valid phone number with country code (7–15 digits).");
      return;
    }
    if (cleanPin.length < 4 || cleanPin.length > 10) {
      playSfx("error");
      setMsg("Please enter a valid postal / PIN code (4–10 characters).");
      return;
    }
    if (paymentMethod === "upi") {
      if (!upiId) {
        playSfx("error");
        setMsg("Online UPI ID is not configured by Admin yet. Please select Razorpay or Cash on Delivery.");
        return;
      }
      if (paymentUtr.trim().length < 8) {
        playSfx("error");
        setMsg("Please complete UPI payment and enter your 12-digit UTR / Transaction ID.");
        return;
      }
    }
    if (items.length === 0) return;

    setBusy(true);
    try {
      const { data: liveProds } = await supabase
        .from("products")
        .select("id, title, stock_qty, seller_id, sellers(user_id)")
        .in("id", items.map((x) => x.id));

      if (liveProds) {
        for (const item of items) {
          const found: any = liveProds.find((p: any) => p.id === item.id);
          const sellerOwnerId = Array.isArray(found?.sellers) ? found.sellers[0]?.user_id : found?.sellers?.user_id;
          if (sellerOwnerId && sellerOwnerId === user.id) {
            playSfx("error");
            setMsg("Artists cannot order their own creations (anti-fake-order protection).");
            setBusy(false);
            return;
          }
          const avail = Number(found?.stock_qty ?? 0);
          if (avail <= 0 || avail < item.qty) {
            playSfx("error");
            setMsg(
              avail <= 0
                ? `"${item.title}" is now Sold Out! Please remove it from your bag.`
                : `Only ${avail} piece(s) left for "${item.title}". Please adjust your bag quantity.`
            );
            setBusy(false);
            return;
          }
        }
      }

      if (paymentMethod === "razorpay") {
        const orderRes = await fetch("/api/razorpay/order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: grandTotal,
            receipt: `wc_${Date.now()}`,
            notes: { buyer_id: user.id, name: fullName.trim() },
          }),
        });
        const rzData = await orderRes.json();
        if (!rzData?.ok || !rzData?.orderId) {
          playSfx("error");
          setMsg(rzData?.error || "Razorpay is not configured yet. Please select Direct UPI or Cash on Delivery.");
          setBusy(false);
          return;
        }

        const loaded = await loadRazorpayScript();
        if (!loaded || !(window as any).Razorpay) {
          playSfx("error");
          setMsg("Could not load Razorpay Checkout. Check your internet connection or use Direct UPI / COD.");
          setBusy(false);
          return;
        }

        const options = {
          key: rzData.keyId,
          amount: rzData.amount,
          currency: rzData.currency || "INR",
          name: "WishCraft",
          description: `Claiming ${items.length} handmade creation(s)`,
          order_id: rzData.orderId,
          prefill: {
            name: fullName.trim(),
            email: user.email || "",
            contact: trimmedPhone.replace(/\s+/g, ""),
          },
          theme: { color: "#ff3b82" },
          handler: async (response: any) => {
            try {
              const verRes = await fetch("/api/razorpay/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              });
              const verData = await verRes.json();
              if (!verData?.ok || !verData?.verified) {
                throw new Error(verData?.error || "Payment verification failed.");
              }
              await finalizeOrderInDb(liveProds, {
                method: "razorpay",
                status: "paid",
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
              });
            } catch (err: any) {
              playSfx("error");
              setMsg(err?.message || "Payment verified but order could not be saved. Contact Support with your payment ID.");
              setBusy(false);
            }
          },
          modal: {
            ondismiss: () => {
              setBusy(false);
            },
          },
        };

        const rzp = new (window as any).Razorpay(options);
        rzp.on("payment.failed", (resp: any) => {
          playSfx("error");
          setMsg(resp?.error?.description || "Payment failed or cancelled.");
          setBusy(false);
        });
        rzp.open();
        return;
      }

      await finalizeOrderInDb(liveProds, {
        method: paymentMethod,
        status: paymentMethod === "upi" ? "pending_payment" : "confirmed",
        utr: paymentMethod === "upi" ? paymentUtr.trim() : null,
      });
    } catch (err: any) {
      playSfx("error");
      setMsg(err.message || "Could not create order.");
      setBusy(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="store-card mx-auto max-w-lg rounded-3xl p-10 text-center space-y-3">
        <p className="text-sm font-bold">No items in checkout</p>
        <Link href="/" className="sakura-btn inline-block rounded-full px-5 py-2 text-xs font-bold">
          Explore Store
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={placeOrder} className="mx-auto max-w-4xl grid lg:grid-cols-3 gap-5 items-start">
      <div className="lg:col-span-2 space-y-5">
        <div className="store-card rounded-3xl p-5 space-y-4">
          <h1 className="text-lg font-black text-[#1b1421]">Delivery Details</h1>
          <div className="space-y-3">
            <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm" />
            <PhoneInput required value={phone} onChange={setPhone} placeholder="Phone Number (International)" />
          </div>

          <GpsLocationPicker
            lat={gpsLat}
            lng={gpsLng}
            label="Use Current GPS"
            onDetected={(loc) => {
              setGpsLat(loc.lat);
              setGpsLng(loc.lng);
              if (loc.address) setAddress(loc.address);
              if (loc.city) setCity(loc.city);
              if (loc.state) setStateName(loc.state);
              if (loc.pincode) setPincode(loc.pincode);
            }}
          />

          <input required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House / Flat, Street, Landmark" className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm" />

          <div className="grid grid-cols-3 gap-2.5">
            <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="sakura-input rounded-xl px-3 py-2 text-sm" />
            <input required value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="State / Region" className="sakura-input rounded-xl px-3 py-2 text-sm" />
            <input required maxLength={10} value={pincode} onChange={(e) => setPincode(e.target.value.replace(/[^a-zA-Z0-9 -]/g, ""))} placeholder="Postal / PIN" className="sakura-input rounded-xl px-3 py-2 text-sm" />
          </div>
          {courierHint && (
            <p className="text-[11px] font-bold text-emerald-700">
              ✓ Live Courier Rate: {courierHint} (₹{deliveryFee})
            </p>
          )}
        </div>

        {/* Payment Method Selector */}
        <div className="store-card rounded-3xl p-5 space-y-3">
          <h2 className="text-base font-black text-[#1b1421]">Payment Method</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <button
              type="button"
              data-sfx="tab"
              onClick={() => { setPaymentMethod("razorpay"); setMsg(""); }}
              className={`rounded-2xl border p-3.5 text-left transition ${
                paymentMethod === "razorpay"
                  ? "border-pink-400 bg-[#fff0f6] ring-2 ring-pink-200"
                  : "border-[#f1e6ee] bg-white hover:border-pink-200"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-black text-[#1b1421]">💳 Razorpay</span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                  Instant
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#6c6178]">
                UPI, Debit/Credit Cards, Wallets & NetBanking with instant verification.
              </p>
            </button>

            <button
              type="button"
              data-sfx="tab"
              onClick={() => { setPaymentMethod("upi"); setMsg(""); }}
              className={`rounded-2xl border p-3.5 text-left transition ${
                paymentMethod === "upi"
                  ? "border-pink-400 bg-[#fff0f6] ring-2 ring-pink-200"
                  : "border-[#f1e6ee] bg-white hover:border-pink-200"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-black text-[#1b1421]">⚡ Direct UPI</span>
                <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[9px] font-extrabold accent-text">
                  {upiId ? "0% Fee" : "Setup"}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#6c6178]">
                Pay via GPay, PhonePe, or Paytm and enter your 12-digit UTR ID.
              </p>
            </button>

            <button
              type="button"
              data-sfx="tab"
              onClick={() => { setPaymentMethod("cod"); setMsg(""); }}
              className={`rounded-2xl border p-3.5 text-left transition ${
                paymentMethod === "cod"
                  ? "border-pink-400 bg-[#fff0f6] ring-2 ring-pink-200"
                  : "border-[#f1e6ee] bg-white hover:border-pink-200"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-black text-[#1b1421]">💵 Cash on Delivery</span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-extrabold text-emerald-700">
                  Available
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#6c6178]">
                Pay cash or UPI directly to the courier when your handmade order arrives.
              </p>
            </button>
          </div>

          {paymentMethod === "upi" && (
            <div className="rounded-2xl border border-pink-200 bg-[#fff7fb] p-4 space-y-3">
              {upiId ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs">
                      <div className="text-[11px] text-[#6c6178]">Send exactly <strong className="accent-text">₹{grandTotal}</strong> to UPI ID:</div>
                      <div className="font-mono text-sm font-black text-[#1b1421]">{upiId}</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(upiId);
                          setCopiedUpi(true);
                          playSfx("share");
                          setTimeout(() => setCopiedUpi(false), 2000);
                        }}
                        className="rounded-full border border-pink-300 bg-white px-3 py-1.5 text-[11px] font-extrabold accent-text"
                      >
                        {copiedUpi ? "✓ Copied" : "Copy UPI"}
                      </button>
                      <a
                        href={`upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(upiName)}&am=${grandTotal}&cu=INR&tn=${encodeURIComponent("WishCraft Order")}`}
                        className="sakura-btn rounded-full px-3.5 py-1.5 text-[11px] font-extrabold"
                      >
                        Open UPI App ↗
                      </a>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold text-[#4a3e54] mb-1">
                      Enter 12-Digit UTR / Transaction ID *
                    </label>
                    <input
                      required
                      value={paymentUtr}
                      onChange={(e) => setPaymentUtr(e.target.value)}
                      placeholder="e.g. 435120987654"
                      className="sakura-input w-full rounded-xl px-3.5 py-2 text-sm font-mono"
                    />
                  </div>
                </>
              ) : (
                <p className="text-xs font-bold text-amber-800">
                  Admin has not added an official UPI ID in Settings yet. Please choose Razorpay or Cash on Delivery.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="store-card rounded-3xl p-5 space-y-4">
        <h2 className="text-base font-black text-[#1b1421]">Claim Summary</h2>
        <div className="space-y-2 text-xs text-[#4a3e54]">
          {items.map((x) => (
            <div key={x.id} className="flex justify-between gap-2">
              <span className="truncate">{x.title} × {x.qty}</span>
              <span className="font-bold shrink-0">₹{x.price * x.qty}</span>
            </div>
          ))}
          <div className="border-t border-[#f1e6ee] pt-2 flex justify-between">
            <span>Courier Delivery</span>
            <span className="font-bold">₹{deliveryFee}</span>
          </div>
          <div className="flex justify-between">
            <span>Platform & Handling</span>
            <span className="font-bold">₹{HANDLING_FEE}</span>
          </div>
          <div className="flex justify-between">
            <span>Payment Mode</span>
            <span className="font-bold">
              {paymentMethod === "razorpay" ? "Razorpay Online" : paymentMethod === "upi" ? "Direct UPI Pay" : "Cash on Delivery"}
            </span>
          </div>
          <div className="border-t border-[#f1e6ee] pt-2 flex justify-between text-base font-black accent-text">
            <span>Total Payable</span>
            <span>₹{grandTotal}</span>
          </div>
        </div>
        {msg && <p className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs font-bold text-rose-700">{msg}</p>}
        <button disabled={busy} className="sakura-btn w-full rounded-full py-3 text-sm font-extrabold disabled:opacity-60">
          {busy
            ? "Processing..."
            : paymentMethod === "razorpay"
            ? `Pay Online • Razorpay (₹${grandTotal})`
            : paymentMethod === "cod"
            ? `Confirm Claim • COD (₹${grandTotal})`
            : `Submit UPI Claim (₹${grandTotal})`}
        </button>
      </div>
    </form>
  );
}
