"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

function FanLoginInner() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleGoogle() {
    setMsg("");
    setInfoMsg("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}${nextPath}` },
    });
    if (error) setMsg(error.message);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setInfoMsg("");
    try {
      if (mode === "signup") {
        const cleanName = fullName.trim() || email.split("@")[0];
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: cleanName } },
        });
        if (error) throw error;

        if (!data.session) {
          setInfoMsg("Account created! Please check your email inbox to confirm your email, then sign in.");
          setMode("login");
          return;
        }

        if (data.user) {
          await supabase.from("users").upsert({
            id: data.user.id,
            email,
            full_name: cleanName,
            role: "customer",
          });
        }
        window.location.href = nextPath;
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (data.user) {
          const fallbackName = data.user.user_metadata?.full_name || email.split("@")[0];
          const { data: existing } = await supabase.from("users").select("id").eq("id", data.user.id).maybeSingle();
          if (!existing) {
            await supabase.from("users").upsert({
              id: data.user.id,
              email,
              full_name: fallbackName,
              role: "customer",
            });
          }
        }
        window.location.href = nextPath;
      }
    } catch (err: any) {
      setMsg(err.message || "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="store-card rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="space-y-1">
          <h1 className="text-xl font-black text-[#18131d]">
            {mode === "login" ? "Fan Sign In" : "Create Fan Account"}
          </h1>
          <p className="text-xs text-[#665c70]">
            Sign in to save your delivery address, track orders, like crafts & review artists.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          className="w-full rounded-full border border-[#eee6ef] bg-white py-2.5 text-sm font-bold text-[#18131d] hover:bg-[#faf8fa] transition"
        >
          Continue with Google
        </button>

        <div className="flex items-center gap-3 text-[11px] text-[#8e8299]">
          <div className="h-px flex-1 bg-[#eee6ef]" />
          <span>or email</span>
          <div className="h-px flex-1 bg-[#eee6ef]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "signup" && (
            <input
              type="text"
              required
              placeholder="Your Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          )}
          <input
            type="email"
            required
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
          />
          {infoMsg && (
            <p className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-700">
              {infoMsg}
            </p>
          )}
          {msg && <p className="text-xs font-bold text-rose-600">{msg}</p>}
          <button disabled={busy} className="sakura-btn w-full rounded-full py-2.5 text-sm font-extrabold disabled:opacity-60">
            {busy ? "Please wait..." : mode === "login" ? "Sign In & Continue" : "Create Account & Continue"}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-[#665c70]">
          <button onClick={() => { setMsg(""); setInfoMsg(""); setMode(mode === "login" ? "signup" : "login"); }} className="font-bold accent-text hover:underline">
            {mode === "login" ? "New here? Sign up" : "Already have an account?"}
          </button>
          <Link href="/creator/login" className="font-semibold hover:text-[#18131d]">
            Artist Portal →
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function FanLoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md py-12 text-center text-xs text-[#665c70]">Loading...</div>}>
      <FanLoginInner />
    </Suspense>
  );
}
