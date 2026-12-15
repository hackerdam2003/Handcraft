"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { CloseIcon, MenuIcon, SparkleIcon } from "./Icons";

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  return (
    <header className="ios-glass-bar sticky top-0 z-40">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 shrink-0 group">
          <span className="sakura-btn flex h-8 w-8 items-center justify-center rounded-xl">
            <SparkleIcon className="w-4 h-4 text-white" />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-[#1b1124]">
            Wish<span className="accent-text">Craft</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-5 text-sm font-semibold text-[#544063]">
          <Link href="/" className="hover:text-[#1b1124] transition-colors">Drops</Link>
          <Link href="/artists" className="hover:text-[#1b1124] transition-colors">Artists</Link>
          <Link href="/creator" className="hover:text-[#1b1124] transition-colors">Creator Studio</Link>
          {user ? (
            <>
              <Link href="/profile" className="hover:text-[#1b1124] transition-colors">My Profile</Link>
              <button
                onClick={handleLogout}
                className="rounded-full border border-white/80 bg-white/75 px-4 py-1.5 text-xs font-bold accent-text hover:bg-white transition"
              >
                Sign Out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/creator/login"
                className="rounded-full border border-white/90 bg-white/80 px-4 py-1.5 text-xs font-bold text-[#3f2c4d] hover:bg-white transition shadow-sm"
              >
                Artist Portal
              </Link>
              <Link href="/login" className="sakura-btn rounded-full px-4 py-1.5 text-xs font-bold">
                Fan Sign In
              </Link>
            </div>
          )}
        </nav>

        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle Menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/80 bg-white/75 text-[#3f2c4d] shadow-sm"
          >
            {menuOpen ? <CloseIcon className="w-4 h-4" /> : <MenuIcon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-white/60 bg-white/85 backdrop-blur-xl px-4 py-4 flex flex-col gap-3 text-sm font-semibold text-[#3f2c4d]">
          <Link href="/" onClick={() => setMenuOpen(false)} className="py-1">Explore Drops</Link>
          <Link href="/artists" onClick={() => setMenuOpen(false)} className="py-1">Artists & Portfolios</Link>
          <Link href="/creator" onClick={() => setMenuOpen(false)} className="py-1">Creator Studio</Link>
          {user ? (
            <>
              <Link href="/profile" onClick={() => setMenuOpen(false)} className="py-1">My Profile</Link>
              <button
                onClick={handleLogout}
                className="mt-1 w-full rounded-xl border border-pink-200 bg-white py-2.5 text-xs font-bold accent-text"
              >
                Sign Out
              </button>
            </>
          ) : (
            <div className="mt-1 grid grid-cols-2 gap-2.5">
              <Link
                href="/creator/login"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl border border-pink-200 bg-white py-2.5 text-center text-xs font-bold text-[#3f2c4d]"
              >
                Artist Portal
              </Link>
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="sakura-btn rounded-xl py-2.5 text-center text-xs font-bold"
              >
                Fan Sign In
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
