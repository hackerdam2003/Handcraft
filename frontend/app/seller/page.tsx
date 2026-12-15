"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { validateCleanText } from "@/lib/moderation";
import LiveCameraCapture from "@/components/LiveCameraCapture";

export default function SellerStudioPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [seller, setSeller] = useState<any>(null);
  const [storeName, setStoreName] = useState("");
  const [bio, setBio] = useState("");
  const [pincode, setPincode] = useState("");

  // Product form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [weight, setWeight] = useState("500");
  const [stock, setStock] = useState("1");
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setUserId(data.user.id);
      const { data: s } = await supabase.from("sellers").select("*").eq("user_id", data.user.id).single();
      if (s) setSeller(s);
    });
  }, []);

  const handleRegisterSeller = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    for (const field of [storeName, bio]) {
      const check = validateCleanText(field);
      if (!check.valid) return setMsg(`Blocked: ${check.reason}`);
    }
    const storeSlug = storeName.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Math.floor(Math.random() * 999);
    const { data, error } = await supabase
      .from("sellers")
      .insert({ user_id: userId, store_name: storeName, store_slug: storeSlug, bio, pickup_pincode: pincode })
      .select()
      .single();
    if (error) return setMsg(error.message);
    setSeller(data);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    if (mediaUrls.length === 0) return setMsg("Please capture at least 1 live photo or video.");
    for (const field of [title, description]) {
      const check = validateCleanText(field);
      if (!check.valid) return setMsg(`Blocked: ${check.reason}`);
    }
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString().slice(-4);
    const { error } = await supabase.from("products").insert({
      seller_id: seller.id,
      slug,
      title,
      description,
      seller_price: Number(price),
      weight_grams: Number(weight),
      stock: Number(stock),
      media_urls: mediaUrls,
      status: "pending_review",
    });
    if (error) return setMsg(error.message);
    setTitle("");
    setDescription("");
    setPrice("");
    setMediaUrls([]);
    setMsg("Product submitted for Admin verification!");
  };

  if (!userId) return <div className="p-8 text-center text-slate-400">Please login first to access Seller Studio.</div>;

  if (!seller) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="mb-4 text-xl font-bold text-white">Seller KYC &amp; Store Setup</h1>
        <form onSubmit={handleRegisterSeller} className="space-y-3">
          <input
            type="text"
            placeholder="Store Name (No links or @handles)"
            value={storeName}
            onChange={(e) => setStoreName(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <textarea
            placeholder="About your crafts (No phone numbers or social media)"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <input
            type="text"
            maxLength={6}
            placeholder="Pickup Pincode (6 digits)"
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          {msg && <p className="text-xs text-rose-400">{msg}</p>}
          <button className="w-full rounded-lg bg-violet-600 py-2.5 text-sm font-semibold text-white">
            Submit Seller Application
          </button>
        </form>
      </div>
    );
  }

  if (seller.kyc_status !== "approved") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-amber-800/50 bg-slate-900 p-6 text-center">
        <h1 className="text-lg font-bold text-amber-400">KYC Status: {seller.kyc_status.toUpperCase()}</h1>
        <p className="mt-2 text-sm text-slate-300">
          Your store ({seller.store_name}) is awaiting Admin approval. Once approved, you can upload live craft listings.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="text-xl font-bold text-white">Add New Craft ({seller.store_name})</h1>
        <p className="mb-4 text-xs text-slate-400">
          Platform Commission: {seller.commission_percent}% | Pickup Pincode: {seller.pickup_pincode}
        </p>

        <LiveCameraCapture
          sellerId={seller.id}
          onUploaded={(url) => setMediaUrls((prev) => [...prev, url])}
        />

        {mediaUrls.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {mediaUrls.map((u, i) => (
              <span key={i} className="rounded bg-emerald-900/50 px-2 py-1 text-xs text-emerald-300">
                Captured Media #{i + 1} ✓
              </span>
            ))}
          </div>
        )}

        <form onSubmit={handleCreateProduct} className="mt-4 space-y-3">
          <input
            type="text"
            placeholder="Product Title (e.g. Handmade Clay Chibi Doll)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <textarea
            placeholder="Description (Social handles, links & phone numbers are strictly blocked)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              placeholder="Your Rate (₹)"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="number"
              placeholder="Weight (grams)"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              required
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="number"
              placeholder="Stock Qty"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              required
              className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
          </div>
          {msg && <p className="text-xs text-amber-400">{msg}</p>}
          <button className="w-full rounded-lg bg-violet-600 py-2.5 text-sm font-bold text-white hover:bg-violet-500">
            Submit for Admin Approval
          </button>
        </form>
      </div>
    </div>
  );
}
