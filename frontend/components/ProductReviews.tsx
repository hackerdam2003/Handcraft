"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function ProductReviews({ productId, slug }: { productId: string; slug: string }) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [hasBought, setHasBought] = useState(false);
  const [alreadyReviewed, setAlreadyReviewed] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadAll() {
    const { data: list } = await supabase
      .from("product_reviews")
      .select("id, rating, comment, created_at, user_id, users(full_name)")
      .eq("product_id", productId)
      .order("created_at", { ascending: false });

    const rows = list || [];
    setReviews(rows);

    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    setUser(auth.user);

    if (rows.some((r) => r.user_id === auth.user?.id)) {
      setAlreadyReviewed(true);
    }

    // Check if this user actually bought this product
    const { data: myOrders } = await supabase
      .from("orders")
      .select("id")
      .eq("buyer_id", auth.user.id);

    const orderIds = (myOrders || []).map((o) => o.id);
    if (orderIds.length > 0) {
      const { data: bought } = await supabase
        .from("order_items")
        .select("id")
        .in("order_id", orderIds)
        .eq("product_id", productId)
        .limit(1);
      setHasBought((bought || []).length > 0);
    }
  }

  useEffect(() => {
    loadAll();
  }, [productId]);

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      window.location.href = `/login?next=${encodeURIComponent(`/product/${slug}`)}`;
      return;
    }
    setBusy(true);
    setMsg("");
    try {
      const { error } = await supabase.from("product_reviews").insert({
        product_id: productId,
        user_id: user.id,
        rating,
        comment: comment.trim(),
      });
      if (error) {
        if (error.code === "23505") {
          setMsg("You have already submitted your 1-time star review for this item.");
        } else {
          throw error;
        }
      } else {
        setAlreadyReviewed(true);
        setComment("");
        setMsg("✓ Thank you! Your verified buyer review is live.");
        await loadAll();
      }
    } catch (err: any) {
      setMsg(err.message || "Could not submit review.");
    } finally {
      setBusy(false);
    }
  }

  const avg = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null;

  return (
    <section className="store-card rounded-3xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-black text-[#1b1421]">Verified Buyer Star Reviews</h2>
          <p className="text-xs text-[#6c6178]">
            {avg ? `★ ${avg} out of 5 (${reviews.length} verified ${reviews.length === 1 ? "review" : "reviews"})` : "No buyer reviews yet"}
          </p>
        </div>
        {!user && (
          <a
            href={`/login?next=${encodeURIComponent(`/product/${slug}`)}`}
            className="rounded-full border border-[#f1e6ee] bg-[#fcf9fb] px-4 py-1.5 text-xs font-extrabold accent-text"
          >
            Sign in to review
          </a>
        )}
      </div>

      {/* Review Form — Strictly ONLY for Logged-In Verified Buyers who haven't reviewed yet! */}
      {user && hasBought && !alreadyReviewed && (
        <form onSubmit={submitReview} className="rounded-2xl border border-pink-100 bg-[#fff8fb] p-4 space-y-3">
          <div className="text-xs font-extrabold text-[#1b1421]">Rate your purchase (1-time review)</div>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                type="button"
                key={star}
                onClick={() => setRating(star)}
                className={`text-2xl transition ${star <= rating ? "text-amber-400 scale-110" : "text-gray-300"}`}
              >
                ★
              </button>
            ))}
            <span className="ml-2 text-xs font-bold text-[#6c6178]">{rating} / 5</span>
          </div>
          <textarea
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share how the handmade craft quality & packaging looked..."
            className="sakura-input w-full rounded-xl px-3.5 py-2 text-xs"
          />
          {msg && <p className="text-xs font-bold accent-text">{msg}</p>}
          <button disabled={busy} className="sakura-btn rounded-full px-5 py-2 text-xs font-extrabold disabled:opacity-50">
            {busy ? "Submitting..." : "Submit Star Review"}
          </button>
        </form>
      )}

      {user && !hasBought && !alreadyReviewed && (
        <p className="rounded-2xl bg-[#fcf9fb] border border-[#f1e6ee] px-4 py-3 text-xs text-[#6c6178]">
          Only verified buyers who have ordered this creation can submit a star review (1 review per buyer).
        </p>
      )}

      {alreadyReviewed && (
        <p className="rounded-2xl bg-emerald-50 border border-emerald-100 px-4 py-2.5 text-xs font-bold text-emerald-700">
          ✓ You have already submitted your verified star review for this item.
        </p>
      )}

      {/* Existing Reviews List */}
      {reviews.length > 0 && (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="rounded-2xl border border-[#f1e6ee] p-3.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#1b1421]">
                  {r.users?.full_name || "Verified Fan"}
                </span>
                <span className="text-xs font-bold text-amber-500">
                  {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}
                </span>
              </div>
              {r.comment && <p className="text-xs text-[#4a3e54]">{r.comment}</p>}
              <div className="text-[10px] text-[#8e8299]">{new Date(r.created_at).toLocaleDateString()}</div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
