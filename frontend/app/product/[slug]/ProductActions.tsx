"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { addToBag } from "@/lib/cart";
import { BagIcon, HeartIcon } from "@/components/Icons";

const HANDLING_FEE = 29;

export default function ProductActions({
  productId,
  slug,
  title,
  image,
  artistName,
  initialLikes,
  sellerPrice,
  pickupPincode,
  listingMode,
}: {
  productId: string;
  slug: string;
  title: string;
  image: string;
  artistName: string;
  initialLikes: number;
  sellerPrice: number;
  pickupPincode: string;
  listingMode: string;
}) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(false);
  const [added, setAdded] = useState(false);
  const [pincode, setPincode] = useState("");
  const [deliveryFee, setDeliveryFee] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState("");

  function handleAddToBag() {
    addToBag({
      id: productId,
      slug,
      title,
      price: listingMode === "free_gift" ? 0 : sellerPrice,
      listing_mode: listingMode,
      image,
      artist_name: artistName,
      pickup_pincode: pickupPincode,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  async function handleBuyNow() {
    handleAddToBag();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      window.location.href = `/login?next=${encodeURIComponent("/checkout")}`;
      return;
    }
    window.location.href = "/checkout";
  }

  async function toggleLike() {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      window.location.href = `/login?next=${encodeURIComponent(`/product/${slug}`)}`;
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
    setStatusMsg("Checking delivery...");
    const api = process.env.NEXT_PUBLIC_API_URL;
    if (api) {
      try {
        const res = await fetch(`${api}/api/shipping/rate?pickup=${pickupPincode}&delivery=${pincode}`);
        const data = await res.json();
        setDeliveryFee(Number(data.shipping_charge || 79));
        setStatusMsg("");
        return;
      } catch {}
    }
    setDeliveryFee(79);
    setStatusMsg("Estimated pan-India courier fee shown.");
  }

  const total = (listingMode === "free_gift" ? 0 : sellerPrice) + (deliveryFee ?? 0) + (deliveryFee !== null ? HANDLING_FEE : 0);

  return (
    <div className="space-y-4">
      {listingMode !== "showcase" && (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleAddToBag}
              className="flex items-center justify-center gap-2 rounded-xl border border-pink-300 bg-[#fff0f6] py-3 text-xs font-extrabold accent-text hover:bg-[#ffe2ef] transition"
            >
              <BagIcon className="w-4 h-4" />
              <span>{added ? "Added to Bag ✓" : "Add to Bag"}</span>
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              className="sakura-btn rounded-xl py-3 text-xs font-extrabold"
            >
              {listingMode === "free_gift" ? "Claim Free Gift" : "Buy Now"}
            </button>
          </div>

          <div className="rounded-xl border border-[#eee6ef] bg-[#faf8fa] p-3.5 space-y-2.5">
            <div className="flex gap-2">
              <input
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                placeholder="Check delivery pincode"
                className="sakura-input flex-1 rounded-xl px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={checkDelivery}
                className="rounded-xl bg-[#18131d] px-4 py-2 text-xs font-bold text-white"
              >
                Check
              </button>
            </div>
            {statusMsg && <p className="text-[11px] text-[#665c70]">{statusMsg}</p>}
            {deliveryFee !== null && (
              <div className="space-y-1 text-xs text-[#3f3548] border-t border-[#eee6ef] pt-2">
                <div className="flex justify-between">
                  <span>{listingMode === "free_gift" ? "Free Gift Creation" : "Creation Price"}</span>
                  <span className="font-bold">{listingMode === "free_gift" ? "₹0" : `₹${sellerPrice}`}</span>
                </div>
                <div className="flex justify-between">
                  <span>Courier Delivery</span>
                  <span className="font-bold">₹{deliveryFee}</span>
                </div>
                <div className="flex justify-between">
                  <span>Handling & Care</span>
                  <span className="font-bold">₹{HANDLING_FEE}</span>
                </div>
                <div className="flex justify-between border-t border-[#eee6ef] pt-1.5 text-sm font-extrabold accent-text">
                  <span>Total</span>
                  <span>₹{total}</span>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <button
        type="button"
        onClick={toggleLike}
        className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-[#eee6ef] bg-white py-2.5 text-xs font-bold text-[#4a3e54] hover:border-pink-300"
      >
        <HeartIcon filled={liked} className="w-4 h-4 accent-text" />
        <span>{liked ? "Saved to Likes" : "Save / Like"} ({likes})</span>
      </button>
    </div>
  );
}
