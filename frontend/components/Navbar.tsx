"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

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
    <header className="sticky top-0 z-40 border-b border-pink-100/90 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link
          href="/"
          className="flex items-center gap-1.5 text-xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-pink-500 via-rose-500 to-purple-500 shrink-0"
        >
          <span>✦</span>
          <span>WishCraft</span>
        </Link>

        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#5b4668]">
          <Link href="/" className="hover:text-pink-600 transition-colors">Drops</Link>
          <Link href="/artists" className="hover:text-pink-600 transition-colors">Artists</Link>
          <Link href="/creator" className="hover:text-pink-600 transition-colors">Creator Studio</Link>
          {user ? (
            <>
              <Link href="/profile" className="hover:text-pink-600 transition-colors">My Profile</Link>
              <button
                onClick={handleLogout}
                className="rounded-full border border-pink-200 bg-pink-50 px-4 py-1.5 text-xs font-bold text-pink-600 hover:bg-pink-100 transition"
              >
                Sign Out
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/creator/login"
                className="rounded-full border border-pink-200 bg-white px-4 py-1.5 text-xs font-bold text-pink-600 hover:bg-pink-50 transition"
              >
                Artist Portal
              </Link>
              <Link
                href="/login"
                className="sakura-btn rounded-full px-4 py-1.5 text-xs font-bold"
              >
                Fan Sign In
              </Link>
            </div>
          )}
        </nav>

        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle Menu"
          className="md:hidden rounded-xl border border-pink-200 bg-pink-50/80 px-3 py-1.5 text-xs font-bold text-pink-600"
        >
          {menuOpen ? "✕ Close" : "☰ Menu"}
        </button>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-pink-100 bg-white/95 px-4 py-3 flex flex-col gap-2.5 text-sm font-semibold text-[#473354]">
          <Link href="/" onClick={() => setMenuOpen(false)} className="py-1 hover:text-pink-600">✦ Explore Drops</Link>
          <Link href="/artists" onClick={() => setMenuOpen(false)} className="py-1 hover:text-pink-600">🎨 Artists & Portfolios</Link>
          <Link href="/creator" onClick={() => setMenuOpen(false)} className="py-1 hover:text-pink-600">🌸 Creator Studio</Link>
          {user ? (
            <>
              <Link href="/profile" onClick={() => setMenuOpen(false)} className="py-1 hover:text-pink-600">👤 My Profile</Link>
              <button
                onClick={handleLogout}
                className="mt-1 w-full rounded-xl border border-pink-200 bg-pink-50 py-2 text-xs font-bold text-pink-600"
              >
                Sign Out
              </button>
            </>
          ) : (
            <div className="mt-1 grid grid-cols-2 gap-2">
              <Link
                href="/creator/login"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl border border-pink-200 bg-white py-2 text-center text-xs font-bold text-pink-600"
              >
                Artist Portal
              </Link>
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="sakura-btn rounded-xl py-2 text-center text-xs font-bold"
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
