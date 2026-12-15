"use client";
import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function CreatorLoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [artistName, setArtistName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleGoogle() {
    setMsg("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/creator` },
    });
    if (error) setMsg(error.message);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        if (data.user) {
          await supabase.from("users").upsert({
            id: data.user.id,
            email,
            full_name: artistName || email.split("@")[0],
            role: "seller",
          });
        }
        window.location.href = "/creator";
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        window.location.href = "/creator";
      }
    } catch (err: any) {
      setMsg(err.message || "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="sakura-card rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1">
          <span className="inline-block rounded-full bg-purple-100 px-3 py-0.5 text-[11px] font-bold text-purple-700">
            🎨 Artist & Creator Portal
          </span>
          <h1 className="text-2xl font-extrabold text-[#1e1326]">
            {mode === "login" ? "Artist Studio Sign In" : "Create Artist Portfolio"}
          </h1>
          <p className="text-xs text-[#6b5876]">
            Showcase fan-made crafts, publish drops or free gifts, and share your CV-ready link.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          className="w-full rounded-2xl border border-pink-200 bg-white py-2.5 text-sm font-bold text-[#1e1326] hover:bg-pink-50 transition"
        >
          Continue with Google
        </button>

        <div className="flex items-center gap-3 text-[11px] text-[#9b86a8]">
          <div className="h-px flex-1 bg-pink-100" />
          <span>or with email</span>
          <div className="h-px flex-1 bg-pink-100" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "signup" && (
            <input
              type="text"
              required
              placeholder="Artist / Creator Display Name"
              value={artistName}
              onChange={(e) => setArtistName(e.target.value)}
              className="sakura-input w-full rounded-xl px-4 py-2.5 text-sm"
            />
          )}
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="sakura-input w-full rounded-xl px-4 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="sakura-input w-full rounded-xl px-4 py-2.5 text-sm"
          />
          {msg && <p className="text-xs font-semibold text-rose-600">{msg}</p>}
          <button disabled={busy} className="sakura-btn w-full rounded-xl py-2.5 text-sm font-bold disabled:opacity-60">
            {busy ? "Please wait..." : mode === "login" ? "Open Creator Studio" : "Create Artist Account"}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-[#6b5876]">
          <button onClick={() => setMode(mode === "login" ? "signup" : "login")} className="font-bold text-pink-600 hover:underline">
            {mode === "login" ? "New Artist? Register" : "Already registered? Sign in"}
          </button>
          <Link href="/login" className="font-semibold hover:text-pink-600">
            Fan Sign In →
          </Link>
        </div>
      </div>
    </div>
  );
}
