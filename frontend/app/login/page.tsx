"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { playSfx } from "@/lib/soundEngine";
import {
  checkPasswordStrength,
  friendlyAuthError,
  validateEmail,
  validateFullName,
  validateIndianPhone,
} from "@/lib/authValidation";

function FanLoginInner() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [msg, setMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const pw = checkPasswordStrength(password);

  async function handleGoogle() {
    setMsg("");
    setInfoMsg("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}${nextPath}` },
    });
    if (error) setMsg(friendlyAuthError(error.message));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setInfoMsg("");

    const emailErr = validateEmail(email);
    if (emailErr) {
      setMsg(emailErr);
      return;
    }

    if (mode === "signup") {
      const nameErr = validateFullName(fullName);
      if (nameErr) {
        setMsg(nameErr);
        return;
      }
      const phoneErr = validateIndianPhone(phone);
      if (phoneErr) {
        setMsg(phoneErr);
        return;
      }
      if (!pw.isStrong) {
        setMsg("Please create a strong password (8+ chars, 1 uppercase, 1 number & 1 symbol).");
        return;
      }
      if (password !== confirmPassword) {
        setMsg("Passwords do not match.");
        return;
      }
    }

    setBusy(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (mode === "signup") {
        const cleanName = fullName.trim();
        const cleanPhone = phone.replace(/\D/g, "");
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: cleanName,
              phone: cleanPhone,
            },
          },
        });
        if (error) throw error;

        if (!data.session) {
          setInfoMsg("Account created! Please check your email inbox to verify your email, then sign in.");
          setMode("login");
          return;
        }

        if (data.user) {
          await supabase.from("users").upsert({
            id: data.user.id,
            email: cleanEmail,
            full_name: cleanName,
            phone: cleanPhone,
            role: "customer",
          });
        }
        window.location.href = nextPath;
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;

        if (data.user) {
          const fallbackName = data.user.user_metadata?.full_name || cleanEmail.split("@")[0];
          const fallbackPhone = data.user.user_metadata?.phone || null;
          const { data: existing } = await supabase
            .from("users")
            .select("id")
            .eq("id", data.user.id)
            .maybeSingle();
          if (!existing) {
            await supabase.from("users").upsert({
              id: data.user.id,
              email: cleanEmail,
              full_name: fallbackName,
              phone: fallbackPhone,
              role: "customer",
            });
          }
        }
        window.location.href = nextPath;
      }
    } catch (err: any) {
      setMsg(friendlyAuthError(err.message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="store-card rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="space-y-1">
          <span className="inline-block rounded-full bg-[#fff0f6] px-3 py-1 text-[11px] font-extrabold accent-text">
            Fan & Collector Account
          </span>
          <h1 className="text-xl font-black text-[#18131d]">
            {mode === "login" ? "Sign In to WishCraft" : "Create Your Fan Account"}
          </h1>
          <p className="text-xs text-[#665c70]">
            Save your delivery address, track orders, like handmade art & leave verified star reviews.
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
          <span>or with email</span>
          <div className="h-px flex-1 bg-[#eee6ef]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "signup" && (
            <>
              <div>
                <label className="block text-[11px] font-extrabold text-[#4a3e54] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aarav Sharma"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-[#4a3e54] mb-1">Mobile Number (+91) *</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-[11px] font-extrabold text-[#4a3e54] mb-1">Email Address *</label>
            <input
              type="email"
              required
              placeholder="you@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-extrabold text-[#4a3e54]">Password *</label>
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="text-[11px] font-bold accent-text"
              >
                {showPass ? "Hide" : "Show"}
              </button>
            </div>
            <input
              type={showPass ? "text" : "password"}
              required
              minLength={mode === "signup" ? 8 : 6}
              placeholder={mode === "signup" ? "Strong password (8+ chars)" : "Enter your password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
            {mode === "signup" && password.length > 0 && (
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className={`h-1.5 flex-1 rounded-full ${pw.score >= n ? pw.color : "bg-[#f1e6ee]"}`}
                    />
                  ))}
                  <span className="text-[10px] font-extrabold text-[#4a3e54]">{pw.label}</span>
                </div>
                <div className="grid grid-cols-2 gap-1 text-[10px] font-bold text-[#6c6178]">
                  <span className={pw.hasLength ? "text-emerald-700" : ""}>{pw.hasLength ? "✓" : "•"} 8+ characters</span>
                  <span className={pw.hasUpper ? "text-emerald-700" : ""}>{pw.hasUpper ? "✓" : "•"} 1 Uppercase (A-Z)</span>
                  <span className={pw.hasNumber ? "text-emerald-700" : ""}>{pw.hasNumber ? "✓" : "•"} 1 Number (0-9)</span>
                  <span className={pw.hasSpecial ? "text-emerald-700" : ""}>{pw.hasSpecial ? "✓" : "•"} 1 Symbol (@#$!)</span>
                </div>
              </div>
            )}
          </div>

          {mode === "signup" && (
            <div>
              <label className="block text-[11px] font-extrabold text-[#4a3e54] mb-1">Confirm Password *</label>
              <input
                type={showPass ? "text" : "password"}
                required
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {infoMsg && (
            <p className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-700">
              {infoMsg}
            </p>
          )}
          {msg && (
            <p className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700">
              {msg}
            </p>
          )}

          <button disabled={busy} className="sakura-btn w-full rounded-full py-3 text-sm font-extrabold disabled:opacity-60">
            {busy ? "Please wait..." : mode === "login" ? "Sign In & Continue" : "Create Fan Account"}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-[#665c70]">
          <button
            type="button"
            onClick={() => {
              setMsg("");
              setInfoMsg("");
              setMode(mode === "login" ? "signup" : "login");
            }}
            className="font-bold accent-text hover:underline"
          >
            {mode === "login" ? "New here? Create Account" : "Already have an account? Sign In"}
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
