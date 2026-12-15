"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { BagItem, clearBag, getBag } from "@/lib/cart";
import GpsLocationPicker from "@/components/GpsLocationPicker";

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
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setItems(getBag());
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        window.location.href = `/login?next=${encodeURIComponent("/checkout")}`;
        return;
      }
      setUser(data.user);
      const { data: u } = await supabase.from("users").select("*").eq("id", data.user.id).maybeSingle();
      if (u) {
        setFullName(u.full_name || "");
        setPhone(u.phone || "");
        setAddress(u.address_line || "");
        setCity(u.city || "");
        setStateName(u.state || "");
        setPincode(u.pincode || "");
        setGpsLat(u.gps_lat ?? null);
        setGpsLng(u.gps_lng ?? null);
      }
    });
  }, []);

  const subtotal = items.reduce((s, x) => s + x.price * x.qty, 0);
  const grandTotal = subtotal + (items.length > 0 ? DELIVERY_FEE + HANDLING_FEE : 0);

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      setMsg("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (items.length === 0) return;

    setBusy(true);
    try {
      await supabase.from("users").upsert({
        id: user.id,
        email: user.email,
        full_name: fullName.trim(),
        phone: cleanPhone,
        address_line: address.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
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
          shipping_address: { fullName, phone: cleanPhone, address, city, state: stateName, pincode, gpsLat, gpsLng },
          status: "pending_payment",
        })
        .select()
        .single();

      if (error) throw error;

      // Save order_items so verified buyer star reviews & order details work!
      const lineItems = items.map((x) => ({
        order_id: order.id,
        product_id: x.id,
        quantity: x.qty,
        unit_price: x.price,
      }));
      await supabase.from("order_items").insert(lineItems);

      clearBag();
      window.location.href = `/orders?placed=${order.id}`;
    } catch (err: any) {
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
      <div className="lg:col-span-2 store-card rounded-3xl p-5 space-y-4">
        <h1 className="text-lg font-black text-[#1b1421]">Delivery Details</h1>
        <div className="grid sm:grid-cols-2 gap-3">
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name" className="sakura-input rounded-xl px-3.5 py-2.5 text-sm" />
          <input required maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder="10-digit Mobile Number" className="sakura-input rounded-xl px-3.5 py-2.5 text-sm" />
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
          <input required value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="State" className="sakura-input rounded-xl px-3 py-2 text-sm" />
          <input required maxLength={6} value={pincode} onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))} placeholder="Pincode" className="sakura-input rounded-xl px-3 py-2 text-sm" />
        </div>
      </div>

      <div className="store-card rounded-3xl p-5 space-y-4">
        <h2 className="text-base font-black text-[#1b1421]">Order Summary</h2>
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
          <div className="border-t border-[#f1e6ee] pt-2 flex justify-between text-base font-black accent-text">
            <span>Total Payable</span>
            <span>₹{grandTotal}</span>
          </div>
        </div>
        {msg && <p className="text-xs font-bold text-rose-600">{msg}</p>}
        <button disabled={busy} className="sakura-btn w-full rounded-full py-3 text-sm font-extrabold disabled:opacity-60">
          {busy ? "Placing Order..." : `Confirm Order (₹${grandTotal})`}
        </button>
      </div>
    </form>
  );
}
