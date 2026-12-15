"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

interface Props {
  productId: string;
  title: string;
  initialLikes: number;
  sellerPrice: number;
  weightGrams: number;
  pickupPincode: string;
  listingType: string;
}

export default function ProductActions({
  productId,
  title,
  initialLikes,
  sellerPrice,
  weightGrams,
  pickupPincode,
  listingType,
}: Props) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(false);
  const [pincode, setPincode] = useState("");
  const [deliveryCharge, setDeliveryCharge] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState("");

  const handleLike = async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) return alert("Please login to like products.");
    if (!liked) {
      await supabase.from("product_likes").upsert({ user_id: data.user.id, product_id: productId });
      setLikes((n) => n + 1);
      setLiked(true);
    } else {
      await supabase.from("product_likes").delete().match({ user_id: data.user.id, product_id: productId });
      setLikes((n) => Math.max(0, n - 1));
      setLiked(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title, url });
    } else {
      await navigator.clipboard.writeText(url);
      alert("Product link copied!");
    }
  };

  const checkShipping = async () => {
    if (pincode.length !== 6) return setStatusMsg("Enter a valid 6-digit pincode.");
    setStatusMsg("Checking live delivery charge...");
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      if (!apiUrl) {
        setDeliveryCharge(60);
        setStatusMsg("Estimated delivery: ₹60 (connect Cloud Run API for live Shiprocket rates).");
        return;
      }
      const res = await fetch(`${apiUrl}/api/shipping-rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pickupPincode, deliveryPincode: pincode, weightGrams }),
      });
      const data = await res.json();
      setDeliveryCharge(data.deliveryCharge ?? 60);
      setStatusMsg(`Delivery available via ${data.courierName || "Courier"}: ₹${data.deliveryCharge ?? 60}`);
    } catch {
      setStatusMsg("Could not fetch delivery rate right now.");
    }
  };

  const total = deliveryCharge !== null ? sellerPrice + deliveryCharge : sellerPrice;

  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-4">
      <div className="flex gap-2">
        <button
          onClick={handleLike}
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 py-2 text-sm font-medium text-white hover:border-rose-500"
        >
          {liked ? "♥ Liked" : "♡ Like"} ({likes})
        </button>
        <button
          onClick={handleShare}
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 py-2 text-sm font-medium text-white hover:border-violet-500"
        >
          Share Link
        </button>
      </div>

      <div className="space-y-2">
        <label className="text-xs text-slate-400">Check Delivery Charge (Enter Pincode)</label>
        <div className="flex gap-2">
          <input
            type="text"
            maxLength={6}
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
            placeholder="e.g. 492001"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <button
            onClick={checkShipping}
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
          >
            Check
          </button>
        </div>
        {statusMsg && <p className="text-xs text-emerald-400">{statusMsg}</p>}
      </div>

      <div className="border-t border-slate-800 pt-3 text-sm">
        <div className="flex justify-between text-slate-300">
          <span>Item Price</span>
          <span>₹{sellerPrice}</span>
        </div>
        <div className="flex justify-between text-slate-300">
          <span>Delivery Charge</span>
          <span>{deliveryCharge !== null ? `₹${deliveryCharge}` : "Enter pincode"}</span>
        </div>
        <div className="mt-2 flex justify-between text-base font-bold text-white">
          <span>Total Price</span>
          <span>₹{total}</span>
        </div>
      </div>

      <button
        onClick={() => alert("Connect Razorpay Checkout in Phase 2 using /api/orders/create")}
        className="w-full rounded-xl bg-violet-600 py-3 text-sm font-bold text-white hover:bg-violet-500"
      >
        {listingType === "auction" ? "Place Live Bid" : `Buy Now — ₹${total}`}
      </button>
    </div>
  );
}
