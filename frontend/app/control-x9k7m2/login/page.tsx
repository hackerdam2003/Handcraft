"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SecretAdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) throw error;
      if (!data.user) throw new Error("Authentication failed.");

      const { data: u } = await supabase
        .from("users")
        .select("role")
        .eq("id", data.user.id)
        .maybeSingle();

      if (u?.role !== "admin") {
        await supabase.auth.signOut();
        setMsg("Access denied. This account does not have Admin privileges.");
        return;
      }
      window.location.href = "/control-x9k7m2";
    } catch (err: any) {
      setMsg(err.message || "Invalid admin credentials.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b1020] px-4 py-10 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#11182d] p-7 shadow-2xl space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 rounded-lg bg-indigo-500/15 border border-indigo-500/30 px-3 py-1 text-[11px] font-extrabold text-indigo-300 uppercase tracking-wider">
            Restricted Console
          </div>
          <h1 className="text-2xl font-black text-white">WishCraft Admin Portal</h1>
          <p className="text-xs text-slate-400">
            Authorized administrators only. Completely isolated from the public storefront.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1.5">Admin Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@domain.com"
              className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-300">Password</label>
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300"
              >
                {showPass ? "Hide" : "Show"}
              </button>
            </div>
            <input
              type={showPass ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
            />
          </div>

          {msg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-bold text-rose-300">
              {msg}
            </div>
          )}

          <button
            disabled={busy}
            className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 py-3 text-sm font-extrabold text-white transition disabled:opacity-60"
          >
            {busy ? "Verifying..." : "Sign In to Admin Console"}
          </button>
        </form>
      </div>
    </div>
  );
}
