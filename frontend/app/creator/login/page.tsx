"use client";
import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { ShieldCheckIcon, SparkleIcon } from "@/components/Icons";

export default function CreatorLoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [agreedRules, setAgreedRules] = useState(false);
  const [passedGate, setPassedGate] = useState(false);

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
        const cleanName = artistName.trim() || email.split("@")[0];
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: cleanName } },
        });
        if (error) throw error;
        if (!data.session) {
          setMsg("Account created! Please check your email inbox to confirm, then sign in.");
          setMode("login");
          return;
        }
        if (data.user) {
          await supabase.from("users").upsert({
            id: data.user.id,
            email,
            full_name: cleanName,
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

  // Mandatory Rules & Agreement Gate BEFORE Creator Signup
  if (mode === "signup" && !passedGate) {
    return (
      <div className="mx-auto max-w-2xl py-4">
        <div className="sakura-card rounded-[2rem] p-6 sm:p-8 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-extrabold accent-text shadow-sm">
                <ShieldCheckIcon className="w-3.5 h-3.5" />
                Creator Guidelines & Agreement
              </span>
              <h1 className="text-2xl font-extrabold text-[#1b1124]">Read Before Creating Your Artist Account</h1>
              <p className="text-xs text-[#655273]">
                To keep WishCraft trusted and 100% authentic, every artist must agree to these rules before joining.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMode("login")}
              className="shrink-0 rounded-full border border-white/90 bg-white/80 px-3.5 py-1.5 text-xs font-bold accent-text"
            >
              Already Registered?
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto rounded-2xl border border-white/90 bg-white/75 p-5 space-y-4 text-xs leading-relaxed text-[#3f2c4d]">
            <div className="space-y-1.5">
              <h2 className="text-sm font-extrabold text-emerald-700">✓ What You CAN Do (Allowed)</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>100% Handmade Crafts, Drawings & Paintings:</strong> Upload physical crafts, clay miniatures, resin keychains, crochet/plushies, sketches, watercolor/acrylic paintings, and fan-inspired handmade art created personally by you.</li>
                <li><strong>Set Your Own Fair Value:</strong> You are free to price your work (e.g., ₹100, ₹499, or any amount you choose), release a <strong>Free Gift Drop</strong> (₹0 item + fan pays courier & handling), or display items as <strong>Portfolio Showcase</strong> for your CV.</li>
                <li><strong>7-Day Verification & Payout Hold:</strong> After an order is verified and delivered, payments stay securely on hold for <strong>7 days (1 week)</strong> for buyer protection and authenticity checks, then are settled directly to your account.</li>
                <li><strong>Verified Star / Blue Tick (Coming Soon):</strong> Optional government ID verification will be introduced in a future update to award verified artists a trusted Star / Blue Tick badge.</li>
              </ul>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-sm font-extrabold text-rose-600">✕ What is STRICTLY Prohibited (Not Allowed)</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>NO AI-Generated Art:</strong> Uploading AI-generated images, AI prints, or machine-generated designs is strictly banned.</li>
                <li><strong>NO Buying & Reselling:</strong> You may NEVER buy factory-made or market-bought products and upload them as handmade. Only your own handcrafted creations are allowed.</li>
                <li><strong>NO Gallery / Stock Photos:</strong> Every creation must be verified via <strong>Live Camera Capture</strong> directly from your device.</li>
                <li><strong>NO Off-Platform Contact / Bypass:</strong> Sharing phone numbers, WhatsApp, Instagram handles, or external payment links in bios or descriptions is prohibited.</li>
                <li><strong>NO Counterfeit Logos or Stolen Art:</strong> Mass-produced bootlegs or copying another artist&apos;s work will lead to immediate removal and account suspension.</li>
              </ul>
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-2xl border border-white/90 bg-white/75 p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={agreedRules}
              onChange={(e) => setAgreedRules(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-pink-600 shrink-0"
            />
            <span className="text-xs font-semibold text-[#3f2c4d]">
              I confirm that I will only upload 100% handmade / hand-drawn creations (no AI art, no reselling), accept the 7-day verification & payout hold, and agree to the{" "}
              <Link href="/terms" target="_blank" className="accent-text underline">Terms & Conditions</Link>,{" "}
              <Link href="/ip-policy" target="_blank" className="accent-text underline">Community Art & IP Policy</Link>, and{" "}
              <Link href="/privacy" target="_blank" className="accent-text underline">Privacy Policy</Link>.
            </span>
          </label>

          <button
            type="button"
            disabled={!agreedRules}
            onClick={() => setPassedGate(true)}
            className="sakura-btn w-full rounded-2xl py-3 text-sm font-extrabold disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Agree & Continue to Create Artist Account →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="sakura-card rounded-[2rem] p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-[11px] font-extrabold accent-text shadow-sm">
            <SparkleIcon className="w-3 h-3" /> Artist & Creator Portal
          </span>
          <h1 className="text-2xl font-extrabold text-[#1b1124]">
            {mode === "login" ? "Artist Studio Sign In" : "Create Artist Account"}
          </h1>
          <p className="text-xs text-[#655273]">
            Build your CV-ready portfolio & publish handmade crafts, drawings, and paintings.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          className="w-full rounded-2xl border border-white/90 bg-white/85 py-2.5 text-sm font-bold text-[#1b1124] hover:bg-white transition shadow-sm"
        >
          Continue with Google
        </button>

        <div className="flex items-center gap-3 text-[11px] text-[#8d799c]">
          <div className="h-px flex-1 bg-white/80" />
          <span>or with email</span>
          <div className="h-px flex-1 bg-white/80" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "signup" && (
            <input
              type="text"
              required
              placeholder="Artist / Studio Display Name"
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

        <div className="flex items-center justify-between text-xs text-[#655273]">
          <button
            onClick={() => {
              const next = mode === "login" ? "signup" : "login";
              setMode(next);
              if (next === "signup") setPassedGate(false);
            }}
            className="font-bold accent-text hover:underline"
          >
            {mode === "login" ? "New Artist? Read Rules & Join" : "Already registered? Sign in"}
          </button>
          <Link href="/login" className="font-semibold hover:text-[#1b1124]">
            Fan Sign In →
          </Link>
        </div>
      </div>
    </div>
  );
}
