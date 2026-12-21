"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { BagItem, clearBag, getBag, syncBagStocks } from "@/lib/cart";
import GpsLocationPicker from "@/components/GpsLocationPicker";
import PhoneInput, { isValidIntlPhone } from "@/components/PhoneInput";
import { playSfx } from "@/lib/soundEngine";

const DELIVERY_FEE = 79;
const HANDLING_FEE = 29;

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
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "online">("cod");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const initialBag = getBag();
    setItems(initialBag);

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

  const subtotal = items.reduce((s, x) => s + x.price * x.qty, 0);
  const grandTotal = subtotal + (items.length > 0 ? DELIVERY_FEE + HANDLING_FEE : 0);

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
    if (paymentMethod === "online") {
      playSfx("error");
      setMsg("Online UPI / Card payment (Razorpay) is activating soon. Please select Cash on Delivery to confirm your order right now.");
      return;
    }
    if (items.length === 0) return;

    setBusy(true);
    try {
      const { data: liveProds } = await supabase
        .from("products")
        .select("id, title, stock_qty")
        .in("id", items.map((x) => x.id));

      if (liveProds) {
        for (const item of items) {
          const found = liveProds.find((p: any) => p.id === item.id);
          const avail = Number(found?.stock_qty ?? 0);
          if (avail < item.qty) {
            playSfx("error");
            setMsg(`Only ${avail} piece(s) left for "${item.title}". Please adjust your bag quantity.`);
            setBusy(false);
            return;
          }
        }
      }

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
          shipping_charge: DELIVERY_FEE,
          platform_commission: HANDLING_FEE,
          total_amount: grandTotal,
          delivery_pincode: cleanPin,
          payment_method: paymentMethod,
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
          status: "confirmed",
        })
        .select()
        .single();

      if (error) throw error;

      const lineItems = items.map((x) => ({
        order_id: order.id,
        product_id: x.id,
        quantity: x.qty,
        unit_price: x.price,
      }));
      const { error: itemErr } = await supabase.from("order_items").insert(lineItems);
      if (itemErr) console.warn("order_items insert warning:", itemErr.message);

      playSfx("success");
      clearBag();
      window.location.href = `/orders?placed=${order.id}`;
    } catch (err: any) {
      playSfx("error");
      setMsg(err.message || "Could not create order.");
    } finally {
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
        </div>

        {/* Payment Method Selector */}
        <div className="store-card rounded-3xl p-5 space-y-3">
          <h2 className="text-base font-black text-[#1b1421]">Payment Method</h2>
          <div className="grid sm:grid-cols-2 gap-3">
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
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-[#1b1421]">💵 Cash on Delivery</span>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                  Available
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#6c6178]">
                Pay cash or UPI directly to the courier when your handmade order arrives.
              </p>
            </button>

            <button
              type="button"
              data-sfx="tab"
              onClick={() => setPaymentMethod("online")}
              className={`rounded-2xl border p-3.5 text-left transition ${
                paymentMethod === "online"
                  ? "border-pink-400 bg-[#fff0f6] ring-2 ring-pink-200"
                  : "border-[#f1e6ee] bg-white hover:border-pink-200"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-[#1b1421]">💳 UPI / Card / NetBanking</span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                  Soon
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#6c6178]">
                Razorpay instant checkout activating soon after KYC verification.
              </p>
            </button>
          </div>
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
            <span className="font-bold">₹{DELIVERY_FEE}</span>
          </div>
          <div className="flex justify-between">
            <span>Platform & Handling</span>
            <span className="font-bold">₹{HANDLING_FEE}</span>
          </div>
          <div className="flex justify-between">
            <span>Payment Mode</span>
            <span className="font-bold">{paymentMethod === "cod" ? "Cash on Delivery" : "Online (Soon)"}</span>
          </div>
          <div className="border-t border-[#f1e6ee] pt-2 flex justify-between text-base font-black accent-text">
            <span>Total Payable</span>
            <span>₹{grandTotal}</span>
          </div>
        </div>
        {msg && <p className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs font-bold text-rose-700">{msg}</p>}
        <button disabled={busy} className="sakura-btn w-full rounded-full py-3 text-sm font-extrabold disabled:opacity-60">
          {busy ? "Placing Order..." : paymentMethod === "cod" ? `Confirm Claim • COD (₹${grandTotal})` : `Confirm Claim (₹${grandTotal})`}
        </button>
      </div>
    </form>
  );
}
