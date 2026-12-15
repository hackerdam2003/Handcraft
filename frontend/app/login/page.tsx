"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"customer" | "seller">("customer");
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
          role,
        });
      }
      setMsg("Account created! Please check your email or log in.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return setMsg(error.message);
      window.location.href = role === "seller" ? "/seller" : "/";
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <h1 className="mb-4 text-xl font-bold text-white">
        {isSignup ? "Create Account" : "Login to WishCraft"}
      </h1>
      <form onSubmit={handleSubmit} className="space-y-3">
        {isSignup && (
          <>
            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRole("customer")}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold ${
                  role === "customer" ? "bg-violet-600 text-white" : "bg-slate-800 text-slate-300"
                }`}
              >
                Customer Account
              </button>
              <button
                type="button"
                onClick={() => setRole("seller")}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold ${
                  role === "seller" ? "bg-violet-600 text-white" : "bg-slate-800 text-slate-300"
                }`}
              >
                Seller Account
              </button>
            </div>
          </>
        )}
        <input
          type="email"
          placeholder="Email Address"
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
          className="w-full rounded-lg bg-violet-600 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
        >
          {isSignup ? "Sign Up" : "Login"}
        </button>
      </form>
      <button
        onClick={() => setIsSignup(!isSignup)}
        className="mt-4 w-full text-center text-xs text-slate-400 hover:text-violet-400"
      >
        {isSignup ? "Already have an account? Login" : "New here? Create an account"}
      </button>
    </div>
  );
}
