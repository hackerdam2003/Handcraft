"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { validateNoExternalContact } from "@/lib/moderation";
import { PRESET_AVATARS, UPLOAD_CATEGORIES } from "@/lib/categories";
import LiveCameraCapture from "@/components/LiveCameraCapture";
import GpsLocationPicker from "@/components/GpsLocationPicker";
import ArtistAvatar from "@/components/ArtistAvatar";

export default function CreatorStudioPage() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [myItems, setMyItems] = useState<any[]>([]);
  const [tab, setTab] = useState<"profile" | "upload" | "items">("profile");

  // Profile & Private Pickup fields
  const [artistName, setArtistName] = useState("");
  const [slug, setSlug] = useState("");
  const [specialty, setSpecialty] = useState<string>(UPLOAD_CATEGORIES[0]);
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("🌸");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [phone, setPhone] = useState("");
  const [pickupAddress, setPickupAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [gpsLat, setGpsLat] = useState<number | null>(null);
  const [gpsLng, setGpsLng] = useState<number | null>(null);
  const [profileMsg, setProfileMsg] = useState("");

  // Creation upload fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(UPLOAD_CATEGORIES[0]);
  const [listingMode, setListingMode] = useState<"paid" | "free_gift" | "showcase">("paid");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("1");
  const [materials, setMaterials] = useState("");
  const [dimensions, setDimensions] = useState("");
  const [dispatchDays, setDispatchDays] = useState("3");
  const [weightGrams, setWeightGrams] = useState("250");
  const [careInstructions, setCareInstructions] = useState("");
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
        setSpecialty(s.specialty || UPLOAD_CATEGORIES[0]);
        setBio(s.bio || "");
        setAvatar(s.avatar_url || "🌸");
        setPhone(s.phone || "");
        setPickupAddress(s.pickup_address || "");
        setCity(s.city || "");
        setStateName(s.state || "");
        setPincode(s.pickup_pincode || "");
        setGpsLat(s.gps_lat ?? null);
        setGpsLng(s.gps_lng ?? null);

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

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploadingAvatar(true);
    setProfileMsg("");
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `avatars/${user.id}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("craft-media").upload(path, file, { upsert: true });
      if (error) throw error;
      const { data: pub } = supabase.storage.from("craft-media").getPublicUrl(path);
      setAvatar(pub.publicUrl);
      setProfileMsg("✓ Profile photo uploaded! Click Save Profile below.");
    } catch (err: any) {
      setProfileMsg(err.message || "Could not upload profile photo.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  function pickRandomCuteIcon() {
    const pool = PRESET_AVATARS.filter((x) => x !== avatar);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || PRESET_AVATARS[0];
    setAvatar(chosen);
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg("");
    const check = validateNoExternalContact(`${artistName} ${bio}`);
    if (!check.ok) {
      setProfileMsg(check.reason || "External links/handles are not allowed in public bio.");
      return;
    }
    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone.length !== 10) {
      setProfileMsg("Please enter a valid 10-digit Indian mobile number.");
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
        phone: cleanPhone,
        pickup_address: pickupAddress.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pickup_pincode: pincode.trim(),
        gps_lat: gpsLat,
        gps_lng: gpsLng,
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
      setProfileMsg("✓ Artist profile, mobile number & GPS pickup location saved!");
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
      setUploadMsg("Please save your Artist Profile, Mobile Number & Pickup Location first.");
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
          <h1 className="text-2xl font-extrabold text-[#1b1124]">Creator Studio</h1>
          <p className="text-xs text-[#655273]">Manage your CV-ready artist portfolio, private pickup details & live-captured creations.</p>
        </div>
        {profile && (
          <Link
            href={`/artist/${profile.store_slug}`}
            className="rounded-full border border-white/90 bg-white/85 px-4 py-2 text-xs font-bold accent-text shadow-sm"
          >
            View Public Portfolio ↗
          </Link>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          ["profile", "1. Profile, Mobile & GPS"],
          ["upload", "2. Upload Creation"],
          ["items", `3. My Creations (${myItems.length})`],
        ].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k as any)}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
              tab === k ? "sakura-btn" : "border border-white/85 bg-white/75 text-[#544063]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        <form onSubmit={saveProfile} className="sakura-card rounded-[2rem] p-6 space-y-4 max-w-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold">Artist Profile & Private Pickup Details</h2>
            {profile && (
              <span className="rounded-full bg-white/90 px-3 py-0.5 text-[11px] font-bold accent-text">
                Status: {profile.kyc_status}
              </span>
            )}
          </div>

          <div className="rounded-2xl border border-[#f1e6ee] bg-white/75 p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-3.5">
              <ArtistAvatar avatarUrl={avatar} name={artistName || "Artist"} size="lg" />
              <div className="space-y-1.5">
                <div className="text-xs font-extrabold text-[#1b1124]">Artist Profile Photo or Cute Icon</div>
                <div className="flex flex-wrap gap-2">
                  <label className="cursor-pointer rounded-full border border-pink-300 bg-[#fff0f6] px-3.5 py-1.5 text-[11px] font-extrabold accent-text hover:bg-[#ffe2ef] transition">
                    {uploadingAvatar ? "Uploading..." : "📷 Upload Own Photo"}
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} disabled={uploadingAvatar} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={pickRandomCuteIcon}
                    className="rounded-full border border-purple-200 bg-purple-50 px-3.5 py-1.5 text-[11px] font-extrabold text-purple-700 hover:bg-purple-100 transition"
                  >
                    🎲 Random Cute Icon
                  </button>
                </div>
              </div>
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#655273] mb-1.5">Or pick a cute icon:</div>
              <div className="flex flex-wrap gap-2">
                {PRESET_AVATARS.map((emo) => (
                  <button
                    type="button"
                    key={emo}
                    onClick={() => setAvatar(emo)}
                    className={`h-9 w-9 rounded-full text-lg flex items-center justify-center transition ${
                      avatar === emo ? "sakura-btn scale-110 ring-2 ring-pink-300" : "bg-white border border-[#f1e6ee] hover:border-pink-300"
                    }`}
                  >
                    {emo}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Artist / Studio Name *</label>
              <input
                required
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                placeholder="e.g. Sakura Clay Studio"
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Portfolio URL Slug (for CV)</label>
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
              <label className="block text-xs font-bold text-[#544063] mb-1">Primary Specialty</label>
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
              <label className="block text-xs font-bold text-[#544063] mb-1">Mobile Number (Private — +91) *</label>
              <input
                required
                type="tel"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                placeholder="10-digit mobile number"
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#544063] mb-1">Public Artist Bio (No phone / Instagram handles)</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell collectors about your handmade crafts, drawings & paintings..."
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          {/* Live GPS Location Picker */}
          <GpsLocationPicker
            lat={gpsLat}
            lng={gpsLng}
            label="Detect Pickup GPS"
            onDetected={(loc) => {
              setGpsLat(loc.lat);
              setGpsLng(loc.lng);
              if (loc.address) setPickupAddress(loc.address);
              if (loc.city) setCity(loc.city);
              if (loc.state) setStateName(loc.state);
              if (loc.pincode) setPincode(loc.pincode);
            }}
          />

          <div>
            <label className="block text-xs font-bold text-[#544063] mb-1">Full Pickup Address (Private — Courier Pickup Only) *</label>
            <input
              required
              value={pickupAddress}
              onChange={(e) => setPickupAddress(e.target.value)}
              placeholder="House/Flat no., Street, Landmark"
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">City *</label>
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="sakura-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">State *</label>
              <input
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="State"
                className="sakura-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Pincode *</label>
              <input
                required
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                placeholder="492001"
                className="sakura-input w-full rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          {profileMsg && <p className="text-xs font-bold accent-text">{profileMsg}</p>}
          <button disabled={saving} className="sakura-btn rounded-full px-6 py-2.5 text-sm font-bold">
            {saving ? "Saving..." : "Save Artist Profile & Location"}
          </button>
        </form>
      )}

      {tab === "upload" && (
        <form onSubmit={submitCreation} className="sakura-card rounded-[2rem] p-6 space-y-4 max-w-2xl">
          <h2 className="text-base font-extrabold">Publish Live-Captured Creation</h2>

          <div>
            <label className="block text-xs font-bold text-[#544063] mb-1.5">Listing Type</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                ["paid", "Paid Drop", "Set your value (₹)"],
                ["free_gift", "Free Gift Drop", "₹0 + Delivery Fee"],
                ["showcase", "Showcase Only", "CV Portfolio only"],
              ].map(([k, label, sub]) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => setListingMode(k as any)}
                  className={`rounded-2xl border p-3 text-left transition ${
                    listingMode === k
                      ? "border-pink-400 bg-white shadow-sm"
                      : "border-white/80 bg-white/55 hover:bg-white/80"
                  }`}
                >
                  <div className="text-xs font-extrabold text-[#1b1124]">{label}</div>
                  <div className="text-[10px] text-[#655273]">{sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Creation Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Handmade Watercolor Anime Portrait"
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Category</label>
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
                  <label className="block text-xs font-bold text-[#544063] mb-1">Your Value (₹)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="100"
                    className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
              ) : (
                <div className="rounded-xl bg-white/85 border border-white px-3.5 py-2.5 text-xs accent-text font-semibold flex items-center">
                  Item Price: ₹0 (Fan pays delivery & handling)
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-[#544063] mb-1">Pieces Available</label>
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
            <label className="block text-xs font-bold text-[#544063] mb-1">Description (Materials, Size, Craft Details)</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="100% hand-painted on 300gsm watercolor paper, A4 size..."
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="rounded-2xl border border-[#f1e6ee] bg-[#fcf9fb] p-4 space-y-3">
                <div className="text-xs font-black text-[#1b1421]">Craft Specifications (Shown on Product Page)</div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#544063] mb-1">Materials Used</label>
                    <input
                      value={materials}
                      onChange={(e) => setMaterials(e.target.value)}
                      placeholder="e.g. Acrylic on 300gsm paper, Polymer clay"
                      className="sakura-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#544063] mb-1">Size / Dimensions</label>
                    <input
                      value={dimensions}
                      onChange={(e) => setDimensions(e.target.value)}
                      placeholder="e.g. A4 (21×30 cm) or 8 cm keychain"
                      className="sakura-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#544063] mb-1">Dispatch Time (Days)</label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={dispatchDays}
                      onChange={(e) => setDispatchDays(e.target.value)}
                      className="sakura-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#544063] mb-1">Approx. Weight (Grams)</label>
                    <input
                      type="number"
                      min={10}
                      max={10000}
                      value={weightGrams}
                      onChange={(e) => setWeightGrams(e.target.value)}
                      className="sakura-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#544063] mb-1">Handmade Care Instructions</label>
                  <input
                    value={careInstructions}
                    onChange={(e) => setCareInstructions(e.target.value)}
                    placeholder="e.g. Keep away from direct water; wipe gently with dry cloth"
                    className="sakura-input w-full rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <LiveCameraCapture onUploaded={(url) => setMediaUrls((prev) => [...prev, url])} />

          {mediaUrls.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {mediaUrls.map((u, i) => (
                <img key={i} src={u} alt="Captured craft" className="h-16 w-16 rounded-xl object-cover border border-white shadow-sm" />
              ))}
            </div>
          )}

          {uploadMsg && <p className="text-xs font-bold accent-text">{uploadMsg}</p>}
          <button disabled={saving} className="sakura-btn rounded-full px-6 py-2.5 text-sm font-bold">
            {saving ? "Publishing..." : "Submit for Verification"}
          </button>
        </form>
      )}

      {tab === "items" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {myItems.length === 0 ? (
            <div className="sakura-card col-span-full rounded-3xl p-8 text-center text-xs text-[#655273]">
              You haven&apos;t uploaded any creations yet.
            </div>
          ) : (
            myItems.map((p) => (
              <div key={p.id} className="sakura-card rounded-2xl p-4 flex gap-3 items-center">
                <div className="h-16 w-16 rounded-xl bg-white/70 overflow-hidden shrink-0">
                  {p.media_urls?.[0] && <img src={p.media_urls[0]} alt={p.title} className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="truncate text-sm font-bold">{p.title}</div>
                  <div className="text-xs accent-text font-bold">
                    {p.listing_mode === "free_gift" ? "Free Gift" : p.listing_mode === "showcase" ? "Showcase" : `₹${p.seller_price}`}
                  </div>
                  <span className="inline-block rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[#544063]">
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
