"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { addToBag, getBag } from "@/lib/cart";
import { BagIcon, HeartIcon } from "@/components/Icons";
import { playSfx } from "@/lib/soundEngine";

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
  stockQty,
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
  stockQty: number;
}) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(false);
  const [likeErr, setLikeErr] = useState("");
  const [inBag, setInBag] = useState(false);
  const [pincode, setPincode] = useState("");
  const [deliveryFee, setDeliveryFee] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState("");

  const isOutOfStock = listingMode !== "showcase" && stockQty <= 0;

  useEffect(() => {
    const checkBag = () => setInBag(getBag().some((x) => x.id === productId));
    checkBag();
    window.addEventListener("wishcraft-bag-updated", checkBag);
    return () => window.removeEventListener("wishcraft-bag-updated", checkBag);
  }, [productId]);

  useEffect(() => {
    async function syncLikes() {
      const [{ count }, { data: auth }] = await Promise.all([
        supabase.from("product_likes").select("*", { count: "exact", head: true }).eq("product_id", productId),
        supabase.auth.getUser(),
      ]);
      if (typeof count === "number") {
        setLikes(count);
      }
      if (auth.user) {
        const { data: existing } = await supabase
          .from("product_likes")
          .select("id")
          .eq("product_id", productId)
          .eq("user_id", auth.user.id)
          .maybeSingle();
        setLiked(!!existing);
      }
    }
    syncLikes();
  }, [productId]);

  function handleAddToBag() {
    if (isOutOfStock) return;
    addToBag({
      id: productId,
      slug,
      title,
      price: listingMode === "free_gift" ? 0 : sellerPrice,
      listing_mode: listingMode,
      image,
      artist_name: artistName,
      pickup_pincode: pickupPincode,
      stock_qty: stockQty,
    });
    setInBag(true);
  }

  async function handleBuyNow() {
    if (isOutOfStock) return;
    handleAddToBag();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      window.location.href = `/login?next=${encodeURIComponent("/checkout")}`;
      return;
    }
    window.location.href = "/checkout";
  }

  async function toggleLike() {
    setLikeErr("");
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      window.location.href = `/login?next=${encodeURIComponent(`/product/${slug}`)}`;
      return;
    }
    if (liked) {
      const { error } = await supabase
        .from("product_likes")
        .delete()
        .eq("product_id", productId)
        .eq("user_id", auth.user.id);
      if (error) {
        playSfx("error"); setLikeErr(error.message);
        return;
      }
      setLiked(false);
    } else {
      const { error } = await supabase
        .from("product_likes")
        .insert({ product_id: productId, user_id: auth.user.id });
      if (error && !error.message.toLowerCase().includes("duplicate")) {
        playSfx("error"); setLikeErr(error.message);
        return;
      }
      setLiked(true);
    }
    const { count } = await supabase
      .from("product_likes")
      .select("*", { count: "exact", head: true })
      .eq("product_id", productId);
    if (typeof count === "number") setLikes(count);
  }

  async function checkDelivery() {
    if (pincode.trim().length < 4 || pincode.trim().length > 10) {
      playSfx("error"); setStatusMsg("Enter a valid postal / PIN code (4–10 characters).");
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
        <div className="flex items-center gap-2">
          {isOutOfStock ? (
            <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-extrabold text-rose-700">
              Sold Out
            </span>
          ) : stockQty <= 3 ? (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
              Only {stockQty} {stockQty === 1 ? "piece" : "pieces"} left in stock
            </span>
          ) : (
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-700">
              In Stock ({stockQty} available)
            </span>
          )}
        </div>
      )}

      {listingMode !== "showcase" && (
        <>
          {inBag && !isOutOfStock ? (
            <button
              type="button"
              data-sfx="collect"
              onClick={handleBuyNow}
              className="sakura-btn w-full rounded-full py-3.5 text-sm font-extrabold shadow-md"
            >
              Proceed to Claim →
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isOutOfStock}
                data-sfx="collect"
                onClick={handleAddToBag}
                className="flex items-center justify-center gap-2 rounded-full border border-pink-300 bg-[#fff0f6] py-3 text-xs font-extrabold accent-text hover:bg-[#ffe2ef] transition disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <BagIcon className="w-4 h-4" />
                <span>{isOutOfStock ? "Sold Out" : listingMode === "free_gift" ? "Collect Gift" : "Collect Piece"}</span>
              </button>
              <button
                type="button"
                disabled={isOutOfStock}
                data-sfx="collect"
              onClick={handleBuyNow}
                className="sakura-btn rounded-full py-3 text-xs font-extrabold disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {isOutOfStock ? "Sold Out" : listingMode === "free_gift" ? "Claim Free Gift" : "Claim Now"}
              </button>
            </div>
          )}

          <div className="rounded-2xl border border-[#f1e6ee] bg-[#fcf9fb] p-3.5 space-y-2.5">
            <div className="flex gap-2">
              <input
                maxLength={10}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/[^a-zA-Z0-9 -]/g, ""))}
                placeholder="Check delivery postal / PIN"
                className="sakura-input flex-1 rounded-full px-3.5 py-2 text-xs"
              />
              <button type="button" onClick={checkDelivery} className="rounded-full bg-[#1b1421] px-4 py-2 text-xs font-bold text-white">
                Check
              </button>
            </div>
            {statusMsg && <p className="text-[11px] text-[#6c6178]">{statusMsg}</p>}
            {deliveryFee !== null && (
              <div className="space-y-1 text-xs text-[#3f3548] border-t border-[#f1e6ee] pt-2">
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
                <div className="flex justify-between border-t border-[#f1e6ee] pt-1.5 text-sm font-extrabold accent-text">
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
        data-sfx={liked ? "unlike" : "like"}
        onClick={toggleLike}
        className="w-full flex items-center justify-center gap-2 rounded-full border border-[#f1e6ee] bg-white py-2.5 text-xs font-extrabold text-[#4a3e54] hover:border-pink-300 transition"
      >
        <HeartIcon filled={liked} className="w-4 h-4 accent-text" />
        <span>{liked ? "Liked" : "Like Creation"} ({likes})</span>
      </button>
      {likeErr && <p className="text-center text-[11px] font-bold text-rose-600">{likeErr}</p>}
    </div>
  );
}
