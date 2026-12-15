"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { BagItem, getBag, removeFromBag, updateBagQty } from "@/lib/cart";
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, SparkleIcon, UserIcon } from "./Icons";

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<string>("customer");
  const [displayName, setDisplayName] = useState<string>("");
  const [artistSlug, setArtistSlug] = useState<string>("");
  const [bagItems, setBagItems] = useState<BagItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);

  useEffect(() => {
    const syncBag = () => setBagItems(getBag());
    syncBag();
    window.addEventListener("wishcraft-bag-updated", syncBag);

    async function loadUser(u: any) {
      setUser(u);
      if (!u) {
        setRole("customer");
        setDisplayName("");
        setArtistSlug("");
        return;
      }
      const { data: row } = await supabase
        .from("users")
        .select("full_name, role")
        .eq("id", u.id)
        .maybeSingle();

      const r = row?.role || "customer";
      setRole(r);
      setDisplayName(row?.full_name || u.email?.split("@")[0] || "Member");

      if (r === "seller") {
        const { data: s } = await supabase
          .from("sellers")
          .select("store_slug")
          .eq("user_id", u.id)
          .maybeSingle();
        setArtistSlug(s?.store_slug || "");
      }
    }

    supabase.auth.getUser().then(({ data }) => loadUser(data.user));
    const { data: listener } = supabase.auth.onAuthStateChange((_e, session) => {
      loadUser(session?.user ?? null);
    });

    return () => {
      window.removeEventListener("wishcraft-bag-updated", syncBag);
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    setDrawerOpen(false);
    window.location.href = "/";
  }

  function handleCheckout() {
    setBagOpen(false);
    if (!user) {
      window.location.href = `/login?next=${encodeURIComponent("/checkout")}`;
      return;
    }
    window.location.href = "/checkout";
  }

  const bagCount = bagItems.reduce((s, x) => s + x.qty, 0);
  const bagSubtotal = bagItems.reduce((s, x) => s + x.price * x.qty, 0);

  return (
    <>
      {/* Subtle Top Announcement Strip */}
      <div className="bg-[#ffe8f1] text-center py-1.5 px-3 text-[11px] font-bold text-[#9d174d]">
        100% Handmade Crafts, Drawings & Anime Art • Verified Creators Only
      </div>

      {/* Main Clean Store Header */}
      <header className="ios-glass-bar sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <span className="sakura-btn flex h-8 w-8 items-center justify-center rounded-xl">
              <SparkleIcon className="w-4 h-4 text-white" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-[#1b1421]">
              Wish<span className="accent-text">Craft</span>
            </span>
          </Link>

          {/* Right Header Icons (Account + Likes + Bag Drawer + 3-Line Menu) */}
          <div className="flex items-center gap-2">
            <Link
              href={user ? (role === "seller" ? "/creator" : "/profile") : "/login"}
              aria-label="Account"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#f1e6ee] bg-white text-[#1b1421] hover:border-pink-300 transition"
            >
              <UserIcon className="w-4 h-4" />
            </Link>

            <Link
              href="/artists"
              aria-label="Artists"
              className="hidden sm:flex h-9 w-9 items-center justify-center rounded-xl border border-[#f1e6ee] bg-white text-[#1b1421] hover:border-pink-300 transition"
            >
              <HeartIcon className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={() => setBagOpen(true)}
              aria-label="Shopping Bag"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#f1e6ee] bg-white text-[#1b1421] hover:border-pink-300 transition"
            >
              <BagIcon className="w-4 h-4" />
              <span className="sakura-btn absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold">
                {bagCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open Menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#f1e6ee] bg-white text-[#1b1421] hover:border-pink-300 transition"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-Out Shopping Bag Drawer (Blippo-style, Bright & Clean) */}
      {bagOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-black/35 backdrop-blur-xs" onClick={() => setBagOpen(false)} />
          <aside className="relative z-10 flex h-full w-80 max-w-[88vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#f1e6ee] px-5 py-4">
              <div>
                <h2 className="text-base font-extrabold accent-text">Shopping Bag</h2>
                <p className="text-[11px] text-[#6c6178]">Subtotal ({bagCount} items): <strong>₹{bagSubtotal}</strong></p>
              </div>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fcf9fb] text-[#1b1421]"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {bagItems.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <p className="text-sm font-extrabold text-[#1b1421]">YOUR BAG IS EMPTY</p>
                  <p className="text-xs text-[#6c6178]">Explore handmade crafts, drawings & free gift drops.</p>
                  <button
                    type="button"
                    onClick={() => setBagOpen(false)}
                    className="sakura-btn rounded-full px-5 py-2 text-xs font-bold"
                  >
                    Browse Drops
                  </button>
                </div>
              ) : (
                bagItems.map((item) => (
                  <div key={item.id} className="flex gap-3 rounded-xl border border-[#f1e6ee] p-2.5">
                    <div className="h-14 w-14 rounded-lg bg-[#f5f0f6] overflow-hidden shrink-0">
                      {item.image && <img src={item.image} alt={item.title} className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={() => setBagOpen(false)}
                        className="truncate block text-xs font-bold text-[#1b1421]"
                      >
                        {item.title}
                      </Link>
                      <div className="text-[11px] font-extrabold accent-text mt-0.5">
                        {item.price === 0 ? "₹0 (Free Gift)" : `₹${item.price}`}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <button type="button" onClick={() => updateBagQty(item.id, -1)} className="h-6 w-6 rounded bg-[#fcf9fb] border border-[#f1e6ee] text-xs font-bold">-</button>
                        <span className="text-xs font-bold">{item.qty}</span>
                        <button type="button" onClick={() => updateBagQty(item.id, 1)} className="h-6 w-6 rounded bg-[#fcf9fb] border border-[#f1e6ee] text-xs font-bold">+</button>
                        <button type="button" onClick={() => removeFromBag(item.id)} className="ml-auto text-[10px] font-bold text-[#8e8299]">Remove</button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-[#f1e6ee] p-4 space-y-2">
              <button
                type="button"
                disabled={bagItems.length === 0}
                onClick={handleCheckout}
                className="sakura-btn w-full rounded-xl py-3 text-xs font-extrabold uppercase tracking-wide disabled:opacity-45"
              >
                Checkout • ₹{bagSubtotal}
              </button>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                className="w-full rounded-xl border border-[#f1e6ee] py-2.5 text-xs font-bold text-[#6c6178]"
              >
                Continue Shopping
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Right-Side 3-Line Account & Store Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-black/35 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#f1e6ee] px-5 py-4">
              {user ? (
                <div className="flex items-center gap-3 min-w-0">
                  <div className="sakura-btn flex h-10 w-10 items-center justify-center rounded-full text-sm font-extrabold shrink-0">
                    {(displayName || "U").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-extrabold text-[#1b1421]">{displayName}</div>
                    <div className="truncate text-[11px] font-semibold accent-text">
                      {role === "seller" ? "Artist / Creator Account" : "Fan Account"}
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-sm font-extrabold text-[#1b1421]">WishCraft Menu</div>
                  <div className="text-[11px] text-[#6c6178]">Handmade Drops & Artist Portfolios</div>
                </div>
              )}
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fcf9fb] text-[#1b1421]"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 text-sm font-semibold text-[#2d2436]">
              {!user ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <Link href="/login" onClick={() => setDrawerOpen(false)} className="sakura-btn rounded-xl py-2.5 text-center text-xs font-bold">
                      Fan Sign In
                    </Link>
                    <Link href="/creator/login" onClick={() => setDrawerOpen(false)} className="rounded-xl border border-[#f1e6ee] bg-[#fcf9fb] py-2.5 text-center text-xs font-bold text-[#1b1421]">
                      Artist Portal
                    </Link>
                  </div>
                  <div className="space-y-1">
                    <Link href="/" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-[#fff0f6]">Storefront</Link>
                    <Link href="/artists" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-[#fff0f6]">Verified Artists</Link>
                    <Link href="/bag" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-[#fff0f6]">My Bag ({bagCount})</Link>
                  </div>
                </>
              ) : role === "seller" ? (
                <div className="space-y-1">
                  <div className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-[#9c8ea9]">Artist Studio</div>
                  <Link href="/creator" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-[#fff0f6]">Creator Dashboard</Link>
                  {artistSlug && (
                    <Link href={`/artist/${artistSlug}`} onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-[#fff0f6]">Public CV Portfolio</Link>
                  )}
                  <Link href="/" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-[#fff0f6]">Browse Store</Link>
                  <Link href="/orders" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-[#fff0f6]">My Orders</Link>
                  <Link href="/profile" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-[#fff0f6]">Settings (Phone & GPS)</Link>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-[#9c8ea9]">My Fan Account</div>
                  <Link href="/profile" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-[#fff0f6]">My Profile & Followed Artists</Link>
                  <Link href="/orders" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-[#fff0f6]">Order History</Link>
                  <Link href="/bag" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-[#fff0f6]">My Bag ({bagCount})</Link>
                  <Link href="/profile" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3 py-2.5 hover:bg-[#fff0f6]">Settings (Mobile, GPS & Address)</Link>
                  <div className="pt-2">
                    <Link href="/creator/login" onClick={() => setDrawerOpen(false)} className="block rounded-xl border border-pink-200 bg-[#fff0f6] px-3 py-2.5 text-xs font-bold accent-text">
                      Publish your crafts? Artist Portal →
                    </Link>
                  </div>
                </div>
              )}

              <div className="border-t border-[#f1e6ee] pt-3 space-y-1 text-xs text-[#6c6178]">
                <Link href="/terms" onClick={() => setDrawerOpen(false)} className="block rounded-lg px-3 py-1.5 hover:bg-[#fcf9fb]">Terms & Conditions</Link>
                <Link href="/ip-policy" onClick={() => setDrawerOpen(false)} className="block rounded-lg px-3 py-1.5 hover:bg-[#fcf9fb]">Community Art & IP Policy</Link>
                <Link href="/privacy" onClick={() => setDrawerOpen(false)} className="block rounded-lg px-3 py-1.5 hover:bg-[#fcf9fb]">Privacy Policy</Link>
              </div>
            </div>

            {user && (
              <div className="border-t border-[#f1e6ee] p-4">
                <button type="button" onClick={handleLogout} className="w-full rounded-xl border border-pink-200 bg-[#fff0f6] py-2.5 text-xs font-extrabold accent-text">
                  Sign Out
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
