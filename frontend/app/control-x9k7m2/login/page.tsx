"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SecretAdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setMsg("Access denied.");
    const { data: u } = await supabase.from("users").select("role").eq("id", data.user.id).single();
    if (u?.role !== "admin") {
      await supabase.auth.signOut();
      return setMsg("Unauthorized account.");
    }
    window.location.href = "/control-x9k7m2";
  };

  return (
    <div className="mx-auto max-w-sm rounded-2xl border border-amber-900/50 bg-slate-900 p-6">
      <h1 className="mb-4 text-lg font-bold text-amber-400">Restricted Access</h1>
      <form onSubmit={handleLogin} className="space-y-3">
        <input
          type="email"
          placeholder="Admin Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        {msg && <p className="text-xs text-rose-400">{msg}</p>}
        <button className="w-full rounded-lg bg-amber-500 py-2.5 text-sm font-bold text-slate-950">
          Sign In
        </button>
      </form>
    </div>
  );
}
