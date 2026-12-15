"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SellerLoginPage() {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");

    if (isSignup) {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return setMsg(error.message);
      if (data.user) {
        await supabase.from("users").upsert({
          id: data.user.id,
          name: name || email.split("@")[0],
          email,
          role: "seller",
        });
      }
      setMsg("Seller account created! Please log in to complete your KYC.");
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return setMsg(error.message);
      const { data: u } = await supabase.from("users").select("role").eq("id", data.user.id).single();
      if (u?.role !== "seller") {
        await supabase.auth.signOut();
        return setMsg("This portal is for Seller accounts only.");
      }
      window.location.href = "/seller";
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-emerald-900/50 bg-slate-900 p-6">
      <h1 className="mb-1 text-xl font-bold text-emerald-400">
        {isSignup ? "Register Seller Account" : "Seller Studio Login"}
      </h1>
      <p className="mb-4 text-xs text-slate-400">Dedicated portal for verified handmade craft sellers.</p>
      <form onSubmit={handleSubmit} className="space-y-3">
        {isSignup && (
          <input
            type="text"
            placeholder="Your Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
          />
        )}
        <input
          type="email"
          placeholder="Seller Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        <input
          type="password"
          placeholder="Password (min 6 chars)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
        />
        {msg && <p className="text-xs text-amber-400">{msg}</p>}
        <button
          type="submit"
          className="w-full rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500"
        >
          {isSignup ? "Create Seller Account" : "Login to Seller Studio"}
        </button>
      </form>
      <button
        onClick={() => setIsSignup(!isSignup)}
        className="mt-4 w-full text-center text-xs text-slate-400 hover:text-emerald-400"
      >
        {isSignup ? "Already a seller? Login" : "Want to sell crafts? Register here"}
      </button>
    </div>
  );
}
