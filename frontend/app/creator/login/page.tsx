"use client";
import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { ShieldCheckIcon, SparkleIcon } from "@/components/Icons";
import PhoneInput, { isValidIntlPhone } from "@/components/PhoneInput";
import { playSfx } from "@/lib/soundEngine";
import {
  checkPasswordStrength,
  friendlyAuthError,
  validateEmail,
  validateFullName,
} from "@/lib/authValidation";

export default function CreatorLoginPage() {
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email");
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [agreedRules, setAgreedRules] = useState(false);
  const [passedGate, setPassedGate] = useState(false);

  const [artistName, setArtistName] = useState("");
  const [phone, setPhone] = useState("");
  const [otpPhone, setOtpPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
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
      options: { redirectTo: `${window.location.origin}/creator` },
    });
    if (error) {
      playSfx("error");
      setMsg(friendlyAuthError(error.message));
    }
  }

  async function handleForgotPassword() {
    setMsg("");
    setInfoMsg("");
    const emailErr = validateEmail(email);
    if (emailErr) {
      playSfx("error");
      setMsg("Enter your registered artist email address first, then click Forgot Password.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${window.location.origin}/profile`,
      });
      if (error) throw error;
      playSfx("success");
      setInfoMsg("✓ Password reset link sent! Check your email inbox (and Spam folder).");
    } catch (err: any) {
      playSfx("error");
      setMsg(friendlyAuthError(err.message));
    } finally {
      setBusy(false);
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setInfoMsg("");
    if (!isValidIntlPhone(otpPhone)) {
      playSfx("error");
      setMsg("Please enter a valid phone number with country code (7–15 digits).");
      return;
    }
    const e164 = otpPhone.replace(/\s+/g, "");
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({ phone: e164 });
      if (error) throw error;
      setOtpSent(true);
      playSfx("success");
      setInfoMsg(`✓ 6-digit OTP sent to ${e164}. Enter it below to open Creator Studio.`);
    } catch (err: any) {
      playSfx("error");
      setMsg(err.message || "Could not send SMS OTP. Make sure Phone Provider (Twilio) is enabled in Supabase.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const e164 = otpPhone.replace(/\s+/g, "");
    if (otpCode.trim().length < 6) {
      playSfx("error");
      setMsg("Please enter the 6-digit OTP code.");
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        phone: e164,
        token: otpCode.trim(),
        type: "sms",
      });
      if (error) throw error;
      if (data.user) {
        await supabase.from("users").upsert({
          id: data.user.id,
          email: data.user.email || `${e164.replace(/\D/g, "")}@phone.wishcraft`,
          full_name: artistName.trim() || `Artist ${e164.slice(-4)}`,
          phone: otpPhone.trim(),
          role: "seller",
        });
      }
      playSfx("success");
      window.location.href = "/creator";
    } catch (err: any) {
      playSfx("error");
      setMsg(err.message || "Invalid or expired OTP.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setInfoMsg("");

    const emailErr = validateEmail(email);
    if (emailErr) {
      playSfx("error");
      setMsg(emailErr);
      return;
    }

    if (mode === "signup") {
      const nameErr = validateFullName(artistName);
      if (nameErr) {
        playSfx("error");
        setMsg(nameErr);
        return;
      }
      if (!isValidIntlPhone(phone)) {
        playSfx("error");
        setMsg("Please enter a valid phone number with country code (7–15 digits).");
        return;
      }
      if (!pw.isStrong) {
        playSfx("error");
        setMsg("Please create a strong password (8+ chars, 1 uppercase, 1 number & 1 symbol).");
        return;
      }
      if (password !== confirmPassword) {
        playSfx("error");
        setMsg("Passwords do not match.");
        return;
      }
    }

    setBusy(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (mode === "signup") {
        const cleanName = artistName.trim();
        const cleanPhone = phone.trim();
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { full_name: cleanName, phone: cleanPhone } },
        });
        if (error) throw error;
        if (!data.session) {
          playSfx("success");
          setInfoMsg("Artist account created! Please verify your email from your inbox, then sign in.");
          setMode("login");
          return;
        }
        if (data.user) {
          await supabase.from("users").upsert({
            id: data.user.id,
            email: cleanEmail,
            full_name: cleanName,
            phone: cleanPhone,
            role: "seller",
          });
        }
        playSfx("success");
        window.location.href = "/creator";
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        playSfx("success");
        window.location.href = "/creator";
      }
    } catch (err: any) {
      playSfx("error");
      setMsg(friendlyAuthError(err.message));
    } finally {
      setBusy(false);
    }
  }

  if (mode === "signup" && !passedGate) {
    return (
      <div className="mx-auto max-w-2xl py-4">
        <div className="store-card rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff0f6] px-3 py-1 text-[11px] font-extrabold accent-text">
                <ShieldCheckIcon className="w-3.5 h-3.5" />
                Creator Guidelines & Agreement
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-[#1b1124]">Read Before Creating Your Artist Account</h1>
              <p className="text-xs text-[#655273]">
                Every artist on WishCraft must agree to these authenticity rules before joining.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMode("login")}
              className="shrink-0 rounded-full border border-pink-200 bg-[#fff0f6] px-3.5 py-1.5 text-xs font-extrabold accent-text"
            >
              Already Registered?
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto rounded-2xl border border-[#f1e6ee] bg-[#fcf9fb] p-5 space-y-4 text-xs leading-relaxed text-[#3f2c4d]">
            <div className="space-y-1.5">
              <h2 className="text-sm font-black text-emerald-700">✓ What You CAN Do (Allowed)</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>100% Handmade Crafts, Drawings & Paintings:</strong> Upload physical crafts, clay miniatures, resin keychains, crochet/plushies, sketches, watercolor/acrylic paintings, and fan-inspired handmade art created personally by you.</li>
                <li><strong>Set Your Own Fair Value:</strong> Price your work freely (₹100+), release a <strong>Free Gift Drop</strong> (₹0 item + fan pays courier & handling), or display items as <strong>CV Portfolio Showcase</strong>.</li>
                <li><strong>7-Day Verification & Payout Hold:</strong> After verified delivery, payouts stay securely on hold for <strong>7 days (1 week)</strong> for buyer protection, then settle directly to your account.</li>
                <li><strong>Verified Star / Blue Tick (Coming Soon):</strong> Optional government ID verification will award verified artists a trusted badge.</li>
              </ul>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-sm font-black text-rose-600">✕ What is STRICTLY Prohibited (Not Allowed)</h2>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>NO AI-Generated Art:</strong> Uploading AI-generated images, AI prints, or machine-generated designs is strictly banned.</li>
                <li><strong>NO Buying & Reselling:</strong> Never buy factory-made or market-bought products and upload them as handmade.</li>
                <li><strong>NO Gallery / Stock Photos:</strong> Every creation must be verified via <strong>Live Camera Capture</strong> directly from your device.</li>
                <li><strong>NO Off-Platform Contact / Bypass:</strong> Sharing phone numbers, WhatsApp, Instagram handles, or external payment links in public bios or descriptions is prohibited.</li>
                <li><strong>NO Counterfeit Logos or Stolen Art:</strong> Copying another artist&apos;s work leads to immediate removal and account suspension.</li>
              </ul>
            </div>
          </div>

          <label className="flex items-start gap-3 rounded-2xl border border-[#f1e6ee] bg-[#fcf9fb] p-4 cursor-pointer">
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
            className="sakura-btn w-full rounded-full py-3 text-sm font-extrabold disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Agree & Continue to Create Artist Account →
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="store-card rounded-3xl p-6 sm:p-7 space-y-5">
        <div className="text-center space-y-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#fff0f6] px-3 py-1 text-[11px] font-extrabold accent-text">
            <SparkleIcon className="w-3 h-3" /> Artist & Creator Portal
          </span>
          <h1 className="text-xl font-black text-[#1b1124]">
            {mode === "login" ? "Artist Studio Sign In" : "Create Artist Account"}
          </h1>
          <p className="text-xs text-[#655273]">
            Build your CV-ready portfolio & publish handmade crafts, drawings, and paintings.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          className="w-full rounded-full border border-[#eee6ef] bg-white py-2.5 text-sm font-bold text-[#1b1124] hover:bg-[#faf8fa] transition"
        >
          Continue with Google
        </button>

        {/* Email vs Phone OTP Switcher */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#fcf9fb] p-1 border border-[#f1e6ee]">
          <button
            type="button"
            data-sfx="tab"
            onClick={() => { setAuthMethod("email"); setMsg(""); setInfoMsg(""); }}
            className={`rounded-xl py-2 text-xs font-extrabold transition ${
              authMethod === "email" ? "sakura-btn" : "text-[#665c70]"
            }`}
          >
            ✉ Email Login
          </button>
          <button
            type="button"
            data-sfx="tab"
            onClick={() => { setAuthMethod("phone"); setMsg(""); setInfoMsg(""); }}
            className={`rounded-xl py-2 text-xs font-extrabold transition ${
              authMethod === "phone" ? "sakura-btn" : "text-[#665c70]"
            }`}
          >
            📱 Phone OTP
          </button>
        </div>

        {authMethod === "phone" ? (
          <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="space-y-3">
            <div>
              <label className="block text-[11px] font-extrabold text-[#4a3e54] mb-1">Artist / Studio Name</label>
              <input
                type="text"
                placeholder="e.g. Meera Crafts Studio"
                value={artistName}
                onChange={(e) => setArtistName(e.target.value)}
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold text-[#4a3e54] mb-1">Phone Number (International) *</label>
              <PhoneInput required value={otpPhone} onChange={setOtpPhone} placeholder="Mobile number" />
            </div>
            {otpSent && (
              <div>
                <label className="block text-[11px] font-extrabold text-[#4a3e54] mb-1">Enter 6-Digit SMS OTP *</label>
                <input
                  required
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-center text-base font-black tracking-widest"
                />
              </div>
            )}
            {infoMsg && (
              <p className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-700">{infoMsg}</p>
            )}
            {msg && (
              <p className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700">{msg}</p>
            )}
            <button disabled={busy} className="sakura-btn w-full rounded-full py-3 text-sm font-extrabold disabled:opacity-60">
              {busy ? "Please wait..." : otpSent ? "Verify OTP & Open Studio" : "Send SMS OTP"}
            </button>
            {otpSent && (
              <button
                type="button"
                onClick={() => { setOtpSent(false); setOtpCode(""); setMsg(""); }}
                className="w-full text-center text-xs font-bold accent-text hover:underline"
              >
                Change phone number / Resend OTP
              </button>
            )}
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "signup" && (
              <>
                <div>
                  <label className="block text-[11px] font-extrabold text-[#4a3e54] mb-1">Artist / Studio Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Meera Crafts Studio"
                    value={artistName}
                    onChange={(e) => setArtistName(e.target.value)}
                    className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold text-[#4a3e54] mb-1">Phone Number (International, Private) *</label>
                  <PhoneInput required value={phone} onChange={setPhone} placeholder="Phone number" />
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-extrabold text-[#4a3e54] mb-1">Email Address *</label>
              <input
                type="email"
                required
                placeholder="artist@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-extrabold text-[#4a3e54]">Password *</label>
                <div className="flex items-center gap-3">
                  {mode === "login" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleForgotPassword}
                      className="text-[11px] font-bold text-[#655273] hover:underline"
                    >
                      Forgot Password?
                    </button>
                  )}
                  <button type="button" onClick={() => setShowPass(!showPass)} className="text-[11px] font-bold accent-text">
                    {showPass ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
              <input
                type={showPass ? "text" : "password"}
                required
                minLength={mode === "signup" ? 8 : 6}
                placeholder={mode === "signup" ? "Strong password (8+ chars)" : "Enter password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="sakura-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              />
              {mode === "signup" && password.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4].map((n) => (
                      <div key={n} className={`h-1.5 flex-1 rounded-full ${pw.score >= n ? pw.color : "bg-[#f1e6ee]"}`} />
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
              <p className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-700">{infoMsg}</p>
            )}
            {msg && (
              <p className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-bold text-rose-700">{msg}</p>
            )}

            <button disabled={busy} className="sakura-btn w-full rounded-full py-3 text-sm font-extrabold disabled:opacity-60">
              {busy ? "Please wait..." : mode === "login" ? "Open Creator Studio" : "Create Artist Account"}
            </button>
          </form>
        )}

        <div className="flex items-center justify-between text-xs text-[#655273]">
          {authMethod === "email" ? (
            <button
              type="button"
              onClick={() => {
                const next = mode === "login" ? "signup" : "login";
                setMsg("");
                setInfoMsg("");
                setMode(next);
                if (next === "signup") setPassedGate(false);
              }}
              className="font-bold accent-text hover:underline"
            >
              {mode === "login" ? "New Artist? Read Rules & Join" : "Already registered? Sign in"}
            </button>
          ) : (
            <span className="text-[11px] text-[#8e8299]">SMS OTP for Artists</span>
          )}
          <Link href="/login" className="font-semibold hover:text-[#1b1124]">
            Fan Sign In →
          </Link>
        </div>
      </div>
    </div>
  );
}
