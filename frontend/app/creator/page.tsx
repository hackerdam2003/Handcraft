"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { validateNoExternalContact } from "@/lib/moderation";
import { PRESET_AVATARS, UPLOAD_CATEGORIES } from "@/lib/categories";
import LiveCameraCapture from "@/components/LiveCameraCapture";

export default function CreatorStudioPage() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [myItems, setMyItems] = useState<any[]>([]);
  const [tab, setTab] = useState<"profile" | "upload" | "items">("profile");

  // Profile fields
  const [artistName, setArtistName] = useState("");
  const [slug, setSlug] = useState("");
  const [specialty, setSpecialty] = useState("Anime & Gacha Crafts");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("🌸");
  const [pincode, setPincode] = useState("");
  const [profileMsg, setProfileMsg] = useState("");

  // Creation upload fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(UPLOAD_CATEGORIES[0]);
  const [listingMode, setListingMode] = useState<"paid" | "free_gift" | "showcase">("paid");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("1");
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [uploadMsg, setUploadMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function init() {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        window.location.href = "/creator/login";
        return;
      }
      setUser(auth.user);

      // Ensure user row exists
      await supabase.from("users").upsert({
        id: auth.user.id,
        email: auth.user.email,
        full_name: auth.user.user_metadata?.full_name || auth.user.email?.split("@")[0] || "Artist",
        role: "seller",
      });

      const { data: s } = await supabase
        .from("sellers")
        .select("*")
        .eq("user_id", auth.user.id)
        .maybeSingle();

      if (s) {
        setProfile(s);
        setArtistName(s.store_name || "");
        setSlug(s.store_slug || "");
        setSpecialty(s.specialty || "Anime & Gacha Crafts");
        setBio(s.bio || "");
        setAvatar(s.avatar_url || "🌸");
        setPincode(s.pickup_pincode || "");

        const { data: prods } = await supabase
          .from("products")
          .select("*")
          .eq("seller_id", s.id)
          .order("created_at", { ascending: false });
        setMyItems(prods || []);
      }
    }
    init();
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg("");
    const check = validateNoExternalContact(`${artistName} ${bio}`);
    if (!check.ok) {
      setProfileMsg(check.reason || "External links/handles are not allowed.");
      return;
    }
    const cleanSlug = (slug || artistName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!cleanSlug) {
      setProfileMsg("Please enter a valid artist name.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        user_id: user.id,
        store_name: artistName.trim(),
        store_slug: cleanSlug,
        specialty,
        bio: bio.trim(),
        avatar_url: avatar,
        pickup_pincode: pincode.trim(),
      };
      if (profile) {
        const { data, error } = await supabase
          .from("sellers")
          .update(payload)
          .eq("id", profile.id)
          .select()
          .single();
        if (error) throw error;
        setProfile(data);
        setSlug(data.store_slug);
      } else {
        const { data, error } = await supabase
          .from("sellers")
          .insert({ ...payload, kyc_status: "pending" })
          .select()
          .single();
        if (error) throw error;
        setProfile(data);
        setSlug(data.store_slug);
      }
      setProfileMsg("✓ Artist profile saved!");
    } catch (err: any) {
      setProfileMsg(err.message || "Could not save profile.");
    } finally {
      setSaving(false);
    }
  }

  async function submitCreation(e: React.FormEvent) {
    e.preventDefault();
    setUploadMsg("");
    if (!profile) {
      setUploadMsg("Please save your Artist Profile first.");
      return;
    }
    const check = validateNoExternalContact(`${title} ${description}`);
    if (!check.ok) {
      setUploadMsg(check.reason || "External contact details are blocked.");
      return;
    }
    if (mediaUrls.length === 0) {
      setUploadMsg("Please capture at least 1 live camera photo of your handmade craft.");
      return;
    }
    setSaving(true);
    try {
      const itemSlug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Date.now().toString(36)}`;
      const numericPrice = listingMode === "paid" ? Math.max(1, Number(price || 0)) : 0;

      const { data, error } = await supabase
        .from("products")
        .insert({
          seller_id: profile.id,
          title: title.trim(),
          slug: itemSlug,
          description: description.trim(),
          category,
          listing_mode: listingMode,
          seller_price: numericPrice,
          stock_qty: listingMode === "showcase" ? 0 : Math.max(1, Number(stock || 1)),
          media_urls: mediaUrls,
          status: "pending",
          sale_type: "direct",
        })
        .select()
        .single();

      if (error) throw error;
      setMyItems([data, ...myItems]);
      setTitle("");
      setDescription("");
      setPrice("");
      setMediaUrls([]);
      setUploadMsg("✓ Submitted! Your creation will go live after quick verification.");
      setTab("items");
    } catch (err: any) {
      setUploadMsg(err.message || "Upload failed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1e1326]">Creator Studio</h1>
          <p className="text-xs text-[#6b5876]">Manage your CV-ready artist portfolio & publish live-captured fan-made crafts.</p>
        </div>
        {profile && (
          <Link
            href={`/artist/${profile.store_slug}`}
            className="rounded-full border border-pink-300 bg-white px-4 py-2 text-xs font-bold text-pink-600 hover:bg-pink-50"
          >
            View Public Portfolio ↗
          </Link>
        )}
      </div>

      {/* Studio Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          ["profile", "1. Artist Profile (CV)"],
          ["upload", "2. Upload Creation"],
          ["items", `3. My Creations (${myItems.length})`],
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k as any)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
              tab === k ? "sakura-btn" : "border border-pink-200 bg-white text-[#5b4668]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: Profile Setup */}
      {tab === "profile" && (
        <form onSubmit={saveProfile} className="sakura-card rounded-3xl p-6 space-y-4 max-w-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold">Your Public Artist Profile</h2>
            {profile && (
              <span className="rounded-full bg-pink-100 px-3 py-0.5 text-[11px] font-bold text-pink-600">
                Status: {profile.kyc_status}
              </span>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5b4668] mb-1.5">Pick Profile Icon</label>
            <div className="flex flex-wrap gap-2">
              {PRESET_AVATARS.map((emo) => (
                <button
                  type="button"
                  key={emo}
                  onClick={() => setAvatar(emo)}
                  className={`h-10 w-10 rounded-full text-xl transition ${
                    avatar === emo ? "bg-pink-500 ring-2 ring-pink-300 scale-110" : "bg-pink-50 hover:bg-pink-100"
                  }`}
                >
                  {emo}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#5b4668] mb-1">Artist / Studio Name</label>
              <input
                required
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                placeholder="e.g. Sakura Clay Studio"
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5b4668] mb-1">Portfolio URL Slug (for CV)</label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="sakura-clay-studio"
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#5b4668] mb-1">Primary Specialty</label>
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {UPLOAD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5b4668] mb-1">Pickup Pincode (for Shipping)</label>
              <input
                required
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="e.g. 492001"
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5b4668] mb-1">Artist Bio (No phone / Instagram handles)</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell fans about your handmade anime & gacha art style..."
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {profileMsg && <p className="text-xs font-bold text-pink-600">{profileMsg}</p>}
          <button disabled={saving} className="sakura-btn rounded-full px-6 py-2.5 text-sm font-bold">
            {saving ? "Saving..." : "Save Artist Profile"}
          </button>
        </form>
      )}

      {/* TAB 2: Upload Creation */}
      {tab === "upload" && (
        <form onSubmit={submitCreation} className="sakura-card rounded-3xl p-6 space-y-4 max-w-2xl">
          <h2 className="text-base font-extrabold">Publish Live-Captured Creation</h2>

          <div>
            <label className="block text-xs font-bold text-[#5b4668] mb-1.5">Listing Type</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                ["paid", "✦ Fan-Made Drop", "Set price in ₹"],
                ["free_gift", "🎁 Free Gift Drop", "₹0 + Delivery Fee"],
                ["showcase", "🖼️ Showcase Only", "CV Portfolio only"],
              ].map(([k, label, sub]) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => setListingMode(k as any)}
                  className={`rounded-2xl border p-3 text-left transition ${
                    listingMode === k
                      ? "border-pink-500 bg-pink-50"
                      : "border-pink-100 bg-white hover:border-pink-300"
                  }`}
                >
                  <div className="text-xs font-extrabold text-[#1e1326]">{label}</div>
                  <div className="text-[10px] text-[#7c668a]">{sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#5b4668] mb-1">Creation Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Handmade Sakura Chibi Keychain"
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#5b4668] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              >
                {UPLOAD_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          {listingMode !== "showcase" && (
            <div className="grid grid-cols-2 gap-3">
              {listingMode === "paid" ? (
                <div>
                  <label className="block text-xs font-bold text-[#5b4668] mb-1">Your Rate (₹)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="499"
                    className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              ) : (
                <div className="rounded-xl bg-pink-50 border border-pink-200 px-3.5 py-2.5 text-xs text-pink-700 font-semibold flex items-center">
                  🎁 Item Price: ₹0 (Fan pays delivery & handling)
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-[#5b4668] mb-1">Pieces Available</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#5b4668] mb-1">Description (Materials, Size, Craft Details)</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Hand-sculpted polymer clay, glossy UV resin coat, 6cm tall..."
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <LiveCameraCapture onUploaded={(url) => setMediaUrls((prev) => [...prev, url])} />

          {mediaUrls.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {mediaUrls.map((u, i) => (
                <img key={i} src={u} alt="Captured craft" className="h-16 w-16 rounded-xl object-cover border border-pink-200" />
              ))}
            </div>
          )}

          {uploadMsg && <p className="text-xs font-bold text-pink-600">{uploadMsg}</p>}
          <button disabled={saving} className="sakura-btn rounded-full px-6 py-2.5 text-sm font-bold">
            {saving ? "Publishing..." : "Submit for Verification"}
          </button>
        </form>
      )}

      {/* TAB 3: My Creations */}
      {tab === "items" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {myItems.length === 0 ? (
            <div className="sakura-card col-span-full rounded-3xl p-8 text-center text-xs text-[#6b5876]">
              You haven&apos;t uploaded any creations yet.
            </div>
          ) : (
            myItems.map((p) => (
              <div key={p.id} className="sakura-card rounded-2xl p-4 flex gap-3 items-center">
                <div className="h-16 w-16 rounded-xl bg-pink-50 overflow-hidden shrink-0">
                  {p.media_urls?.[0] && <img src={p.media_urls[0]} alt={p.title} className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="truncate text-sm font-bold">{p.title}</div>
                  <div className="text-xs text-pink-600 font-bold">
                    {p.listing_mode === "free_gift" ? "🎁 Free Gift" : p.listing_mode === "showcase" ? "✦ Showcase" : `₹${p.seller_price}`}
                  </div>
                  <span className="inline-block rounded-full bg-pink-100 px-2.5 py-0.5 text-[10px] font-bold text-pink-700">
                    {p.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
