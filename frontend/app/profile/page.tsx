"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { PRESET_AVATARS } from "@/lib/categories";

export default function FanProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState("🌸");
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
        setAvatar(u.avatar_url || "🌸");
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
    const { error } = await supabase.from("users").upsert({
      id: user.id,
      email: user.email,
      full_name: fullName.trim() || user.email?.split("@")[0],
      bio: bio.trim(),
      avatar_url: avatar,
    });
    setMsg(error ? error.message : "✓ Profile updated!");
  }

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <form onSubmit={save} className="sakura-card rounded-3xl p-6 space-y-4">
        <h1 className="text-xl font-extrabold text-[#1e1326]">My Fan Profile</h1>
        <div className="flex flex-wrap gap-2">
          {PRESET_AVATARS.map((emo) => (
            <button
              type="button"
              key={emo}
              onClick={() => setAvatar(emo)}
              className={`h-10 w-10 rounded-full text-xl transition ${
                avatar === emo ? "bg-pink-500 ring-2 ring-pink-300 scale-110" : "bg-pink-50"
              }`}
            >
              {emo}
            </button>
          ))}
        </div>
        <div>
          <label className="block text-xs font-bold text-[#5b4668] mb-1">Display Name</label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#5b4668] mb-1">Short Bio</label>
          <textarea
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Anime fan, collector & art lover..."
            className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
          />
        </div>
        {msg && <p className="text-xs font-bold text-pink-600">{msg}</p>}
        <button className="sakura-btn rounded-full px-6 py-2 text-xs font-bold">Save Profile</button>
      </form>

      <div className="sakura-card rounded-3xl p-6 space-y-4">
        <h2 className="text-lg font-extrabold text-[#1e1326]">Artists I Follow ({followed.length})</h2>
        {followed.length === 0 ? (
          <div className="text-xs text-[#6b5876] space-y-2">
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
                className="flex items-center gap-3 rounded-2xl border border-pink-100 bg-white/80 p-3 hover:border-pink-300"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-pink-100 text-lg">
                  {a.avatar_url || "🌸"}
                </span>
                <div>
                  <div className="text-sm font-bold text-[#1e1326]">{a.store_name}</div>
                  <div className="text-[11px] text-[#7c668a]">{a.specialty}</div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
