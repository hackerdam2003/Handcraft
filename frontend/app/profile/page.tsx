"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { PRESET_AVATARS } from "@/lib/categories";
import GpsLocationPicker from "@/components/GpsLocationPicker";
import ArtistAvatar from "@/components/ArtistAvatar";
import PhoneInput, { isValidIntlPhone } from "@/components/PhoneInput";
import { isSoundEnabled, playSfx, setSoundEnabled } from "@/lib/soundEngine";

export default function FanProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState("customer");
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("kawaii:sakura");
  const [sfxOn, setSfxOn] = useState(true);
  const [phone, setPhone] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [gpsLat, setGpsLat] = useState<number | null>(null);
  const [gpsLng, setGpsLng] = useState<number | null>(null);
  const [hasSeller, setHasSeller] = useState(false);
  const [followed, setFollowed] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSfxOn(isSoundEnabled());
    async function load() {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        window.location.href = "/login?next=/profile";
        return;
      }
      setUser(auth.user);
      const fallbackName =
        auth.user.user_metadata?.full_name ||
        auth.user.user_metadata?.name ||
        auth.user.email?.split("@")[0] ||
        "";

      const [{ data: u }, { data: s }] = await Promise.all([
        supabase.from("users").select("*").eq("id", auth.user.id).maybeSingle(),
        supabase.from("sellers").select("*").eq("user_id", auth.user.id).maybeSingle(),
      ]);

      if (s) setHasSeller(true);
      if (u || s) {
        setRole(u?.role || (s ? "seller" : "customer"));
        setFullName(u?.full_name || fallbackName);
        setBio(u?.bio || "");
        setAvatar(u?.avatar_url || s?.avatar_url || "kawaii:sakura");
        setPhone(u?.phone || s?.phone || "");
        setAddressLine(u?.address_line || s?.pickup_address || "");
        setCity(u?.city || s?.city || "");
        setStateName(u?.state || s?.state || "");
        setPincode(u?.pincode || s?.pickup_pincode || "");
        setGpsLat(u?.gps_lat ?? s?.gps_lat ?? null);
        setGpsLng(u?.gps_lng ?? s?.gps_lng ?? null);
      } else {
        setFullName(fallbackName);
      }

      const { data: f } = await supabase
        .from("seller_follows")
        .select("sellers(id, store_name, store_slug, avatar_url, specialty)")
        .eq("user_id", auth.user.id);
      setFollowed((f || []).map((row: any) => row.sellers).filter(Boolean));
    }
    load();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setMsg("");
    const trimmedPhone = phone.trim();
    if (trimmedPhone && !isValidIntlPhone(trimmedPhone)) {
      playSfx("error");
      setMsg("Please enter a valid phone number with country code (7–15 digits).");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("users").upsert({
      id: user.id,
      email: user.email,
      full_name: fullName.trim() || user.email?.split("@")[0],
      bio: bio.trim(),
      avatar_url: avatar,
      phone: trimmedPhone || null,
      address_line: addressLine.trim() || null,
      city: city.trim() || null,
      state: stateName.trim() || null,
      pincode: pincode.trim() || null,
      gps_lat: gpsLat,
      gps_lng: gpsLng,
    });

    // 2-Way Sync: keep Creator Studio pickup address & phone synced with Account Settings
    if (!error && hasSeller) {
      await supabase
        .from("sellers")
        .update({
          phone: trimmedPhone || null,
          pickup_address: addressLine.trim() || null,
          city: city.trim() || null,
          state: stateName.trim() || null,
          pickup_pincode: pincode.trim() || null,
          gps_lat: gpsLat,
          gps_lng: gpsLng,
        })
        .eq("user_id", user.id);
    }

    setSaving(false);
    playSfx(error ? "error" : "success");
    setMsg(
      error
        ? `Error: ${error.message}`
        : hasSeller
        ? "✓ Profile, phone & address saved (also synced with Creator Studio)!"
        : "✓ Profile, phone & delivery address saved!"
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Profile Summary Banner */}
      {user && (
        <div className="store-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <ArtistAvatar avatarUrl={avatar} name={fullName || "User"} size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-black text-[#1b1124] truncate">{fullName || "My Account"}</h1>
                <span className="rounded-full bg-[#fff0f6] px-2.5 py-0.5 text-[10px] font-extrabold accent-text">
                  {role === "seller" ? "Artist / Creator" : "Fan Account"}
                </span>
              </div>
              <p className="text-xs text-[#6c6178] truncate">{user.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/orders" className="sakura-btn rounded-full px-4 py-2 text-xs font-extrabold">
              My Orders
            </Link>
            {role === "seller" && (
              <Link href="/creator" className="rounded-full border border-pink-200 bg-[#fff0f6] px-4 py-2 text-xs font-extrabold accent-text">
                Creator Studio
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <form onSubmit={save} className="store-card rounded-3xl p-6 space-y-4">
          <h2 className="text-base font-black text-[#1b1124]">Profile & Default Address</h2>
          <div className="flex flex-wrap gap-2">
            {PRESET_AVATARS.map((iconId) => (
              <button
                type="button"
                key={iconId}
                data-sfx="boing"
                onClick={() => setAvatar(iconId)}
                className={`rounded-full p-0.5 transition active:scale-90 ${
                  avatar === iconId ? "ring-2 ring-pink-500 scale-110 shadow-sm" : "opacity-85 hover:opacity-100"
                }`}
              >
                <ArtistAvatar avatarUrl={iconId} name="Icon" size="sm" />
              </button>
            ))}
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Display Name</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#544063] mb-1">Phone Number (International)</label>
              <PhoneInput value={phone} onChange={setPhone} placeholder="Phone number" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#544063] mb-1">Short Bio</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Art collector & handmade craft lover..."
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <GpsLocationPicker
            lat={gpsLat}
            lng={gpsLng}
            label="Detect GPS Address"
            onDetected={(loc) => {
              setGpsLat(loc.lat);
              setGpsLng(loc.lng);
              if (loc.address) setAddressLine(loc.address);
              if (loc.city) setCity(loc.city);
              if (loc.state) setStateName(loc.state);
              if (loc.pincode) setPincode(loc.pincode);
            }}
          />

          <div>
            <label className="block text-xs font-bold text-[#544063] mb-1">
              Address {hasSeller ? "(Synced with Creator Studio)" : ""}
            </label>
            <input
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
              placeholder="House/Flat no., Street, Landmark"
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="sakura-input rounded-xl px-3 py-2 text-sm"
            />
            <input
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              placeholder="State"
              className="sakura-input rounded-xl px-3 py-2 text-sm"
            />
            <input
              maxLength={10}
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/[^a-zA-Z0-9 -]/g, ""))}
              placeholder="Postal / PIN"
              className="sakura-input rounded-xl px-3 py-2 text-sm"
            />
          </div>

          {msg && <p className={`text-xs font-bold ${msg.startsWith("Error") || msg.startsWith("Please") ? "text-rose-600" : "text-emerald-700"}`}>{msg}</p>}
          <button disabled={saving} className="sakura-btn rounded-full px-6 py-2.5 text-xs font-extrabold disabled:opacity-60">
            {saving ? "Saving..." : "Save Profile & Address"}
          </button>
        </form>

        <div className="space-y-5">
          {/* App Sound Settings */}
          <div className="store-card rounded-3xl p-5 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-black text-[#1b1124]">Sound Effects</h2>
              <p className="text-[11px] text-[#6c6178]">Cute chimes & click sounds across the site</p>
            </div>
            <button
              type="button"
              data-sfx="none"
              onClick={() => {
                const next = !sfxOn;
                setSfxOn(next);
                setSoundEnabled(next);
                if (next) playSfx("like");
              }}
              aria-pressed={sfxOn}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                sfxOn ? "bg-[#ff3b82]" : "bg-[#d8ced9]"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  sfxOn ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {/* Saved Delivery Address Preview */}
          <div className="store-card rounded-3xl p-6 space-y-2">
            <h2 className="text-base font-black text-[#1b1124]">Saved Address</h2>
            {addressLine || city || pincode ? (
              <div className="rounded-2xl bg-[#fcf9fb] border border-[#f1e6ee] p-3.5 text-xs text-[#3f2c4d] space-y-1">
                <div className="font-extrabold text-[#1b1124]">{fullName || "Recipient"}</div>
                {phone && <div className="font-bold">Phone: {phone}</div>}
                <div>{addressLine}</div>
                <div>{[city, stateName, pincode].filter(Boolean).join(", ")}</div>
                {gpsLat && gpsLng && (
                  <div className="text-[11px] font-bold text-emerald-700">✓ Live GPS Pin Attached</div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#6c6178]">No address saved yet. Add your address on the left so checkout & Creator Studio auto-fill it.</p>
            )}
          </div>

          {/* Followed Artists */}
          <div className="store-card rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-black text-[#1b1124]">Artists I Follow ({followed.length})</h2>
            {followed.length === 0 ? (
              <div className="text-xs text-[#655273] space-y-2">
                <p>You aren&apos;t following any artists yet.</p>
                <Link href="/artists" className="sakura-btn inline-block rounded-full px-4 py-2 text-xs font-bold">
                  Discover Artists
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {followed.map((a) => (
                  <Link
                    key={a.id}
                    href={`/artist/${a.store_slug}`}
                    className="flex items-center gap-3 rounded-2xl border border-[#f1e6ee] bg-[#fcf9fb] p-3 hover:bg-[#fff0f6] transition"
                  >
                    <ArtistAvatar avatarUrl={a.avatar_url} name={a.store_name} size="md" />
                    <div>
                      <div className="text-sm font-bold text-[#1b1124]">{a.store_name}</div>
                      <div className="text-[11px] text-[#655273]">{a.specialty}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
