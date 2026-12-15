"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Navbar() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (data.user) {
        setUserEmail(data.user.email || null);
        const { data: profile } = await supabase
          .from("users")
          .select("role")
          .eq("id", data.user.id)
          .single();
        setRole(profile?.role || "customer");
      }
    });
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-xl font-bold tracking-tight text-violet-400">
          WishCraft
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/" className="text-slate-200 hover:text-violet-300">
            Explore
          </Link>
          {role === "seller" ? (
            <Link href="/seller" className="text-emerald-400 hover:text-emerald-300">
              Seller Studio
            </Link>
          ) : (
            <Link href="/seller/login" className="text-slate-300 hover:text-violet-300">
              Sell Crafts
            </Link>
          )}
          {userEmail ? (
            <button
              onClick={handleLogout}
              className="rounded-lg bg-slate-800 px-3 py-1.5 text-slate-200 hover:bg-slate-700"
            >
              Logout
            </button>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-violet-600 px-3 py-1.5 font-medium text-white hover:bg-violet-500"
            >
              Customer Login
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
