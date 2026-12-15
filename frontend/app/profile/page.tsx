"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { PRESET_AVATARS } from "@/lib/categories";
import GpsLocationPicker from "@/components/GpsLocationPicker";

export default function FanProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("✦");
  const [phone, setPhone] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [gpsLat, setGpsLat] = useState<number | null>(null);
  const [gpsLng, setGpsLng] = useState<number | null>(null);
  const [followed, setFollowed] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    async function load() {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        window.location.href = "/login";
        return;
      }
      setUser(auth.user);

      const { data: u } = await supabase.from("users").select("*").eq("id", auth.user.id).maybeSingle();
      if (u) {
        setFullName(u.full_name || "");
        setBio(u.bio || "");
        setAvatar(u.avatar_url || "✦");
        setPhone(u.phone || "");
        setAddressLine(u.address_line || "");
        setCity(u.city || "");
        setStateName(u.state || "");
        setPincode(u.pincode || "");
        setGpsLat(u.gps_lat ?? null);
        setGpsLng(u.gps_lng ?? null);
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
    const cleanPhone = phone.replace(/\D/g, "");
    if (cleanPhone && cleanPhone.length !== 10) {
      setMsg("Please enter a valid 10-digit mobile number.");
      return;
    }
    const { error } = await supabase.from("users").upsert({
      id: user.id,
      email: user.email,
      full_name: fullName.trim() || user.email?.split("@")[0],
      bio: bio.trim(),
      avatar_url: avatar,
      phone: cleanPhone || null,
      address_line: addressLine.trim() || null,
      city: city.trim() || null,
      state: stateName.trim() || null,
      pincode: pincode.trim() || null,
      gps_lat: gpsLat,
      gps_lng: gpsLng,
    });
    setMsg(error ? error.message : "✓ Profile, mobile number & GPS delivery location saved!");
  }

  return (
    <div className="grid lg:grid-cols-2 gap-6 items-start">
      <form onSubmit={save} className="sakura-card rounded-[2rem] p-6 space-y-4">
        <h1 className="text-xl font-extrabold text-[#1b1124]">My Fan Profile & Delivery Details</h1>
        <div className="flex flex-wrap gap-2">
          {PRESET_AVATARS.map((emo) => (
            <button
              type="button"
              key={emo}
              onClick={() => setAvatar(emo)}
              className={`h-9 w-9 rounded-full text-base font-bold transition ${
                avatar === emo ? "sakura-btn scale-110" : "bg-white/80 text-[#544063]"
              }`}
            >
              {emo}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#544063] mb-1">Display Name</label>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#544063] mb-1">Mobile Number (+91)</label>
            <input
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
          label="Detect Delivery GPS"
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
          <label className="block text-xs font-bold text-[#544063] mb-1">Delivery Address</label>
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
            maxLength={6}
            value={pincode}
            onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
            placeholder="Pincode"
            className="sakura-input rounded-xl px-3 py-2 text-sm"
          />
        </div>

        {msg && <p className="text-xs font-bold accent-text">{msg}</p>}
        <button className="sakura-btn rounded-full px-6 py-2.5 text-xs font-bold">Save Profile & Location</button>
      </form>

      <div className="sakura-card rounded-[2rem] p-6 space-y-4">
        <h2 className="text-lg font-extrabold text-[#1b1124]">Artists I Follow ({followed.length})</h2>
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
                className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/75 p-3 hover:bg-white transition"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sm font-extrabold accent-text shadow-sm">
                  {(a.store_name || "A").slice(0, 2).toUpperCase()}
                </span>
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
  );
}
