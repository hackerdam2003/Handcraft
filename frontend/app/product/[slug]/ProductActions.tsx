"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

const HANDLING_FEE = 29;

export default function ProductActions({
  productId,
  title,
  initialLikes,
  sellerPrice,
  pickupPincode,
  listingMode,
}: {
  productId: string;
  title: string;
  initialLikes: number;
  sellerPrice: number;
  pickupPincode: string;
  listingMode: string;
}) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(false);
  const [pincode, setPincode] = useState("");
  const [deliveryFee, setDeliveryFee] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState("");

  async function toggleLike() {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      window.location.href = "/login";
      return;
    }
    if (!liked) {
      await supabase.from("product_likes").insert({ product_id: productId, user_id: auth.user.id });
      setLikes((l) => l + 1);
      setLiked(true);
    }
  }

  async function checkDelivery() {
    if (pincode.length !== 6) {
      setStatusMsg("Enter a valid 6-digit pincode.");
      return;
    }
    setStatusMsg("Checking courier rate...");
    const api = process.env.NEXT_PUBLIC_API_URL;
    if (api) {
      try {
        const res = await fetch(`${api}/api/shipping/rate?pickup=${pickupPincode}&delivery=${pincode}`);
        const data = await res.json();
        setDeliveryFee(Number(data.shipping_charge || 79));
        setStatusMsg("");
        return;
      } catch {
        // Fallback estimate if backend not yet deployed
      }
    }
    setDeliveryFee(79);
    setStatusMsg("Estimated pan-India courier charge shown.");
  }

  function shareCreation() {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title, url });
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${title} — ${url}`)}`, "_blank");
    }
  }

  const total = (listingMode === "free_gift" ? 0 : sellerPrice) + (deliveryFee ?? 0) + (deliveryFee !== null ? HANDLING_FEE : 0);

  return (
    <div className="space-y-4">
      {listingMode !== "showcase" && (
        <div className="rounded-2xl border border-pink-100 bg-pink-50/40 p-4 space-y-3">
          <div className="flex gap-2">
            <input
              maxLength={6}
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
              placeholder="Enter delivery pincode"
              className="sakura-input flex-1 rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={checkDelivery}
              className="rounded-xl bg-pink-600 px-4 py-2 text-xs font-bold text-white hover:bg-pink-700"
            >
              Check Delivery
            </button>
          </div>
          {statusMsg && <p className="text-[11px] text-[#7c668a]">{statusMsg}</p>}
          {deliveryFee !== null && (
            <div className="space-y-1 text-xs text-[#4d3b59] border-t border-pink-100 pt-2">
              <div className="flex justify-between">
                <span>{listingMode === "free_gift" ? "Fan Gift Creation" : "Creation Price"}</span>
                <span className="font-bold">{listingMode === "free_gift" ? "₹0 (Free)" : `₹${sellerPrice}`}</span>
              </div>
              <div className="flex justify-between">
                <span>Courier Delivery</span>
                <span className="font-bold">₹{deliveryFee}</span>
              </div>
              <div className="flex justify-between">
                <span>Platform & Packaging Care</span>
                <span className="font-bold">₹{HANDLING_FEE}</span>
              </div>
              <div className="flex justify-between border-t border-pink-200 pt-1.5 text-sm font-extrabold text-pink-600">
                <span>Total Payable</span>
                <span>₹{total}</span>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={toggleLike}
          className="flex-1 rounded-full border border-pink-200 bg-white py-2.5 text-xs font-bold text-pink-600 hover:bg-pink-50"
        >
          {liked ? "♥ Liked" : "♡ Like"} ({likes})
        </button>
        <button
          type="button"
          onClick={shareCreation}
          className="flex-1 sakura-btn rounded-full py-2.5 text-xs font-bold"
        >
          Share Drop
        </button>
      </div>
    </div>
  );
}
