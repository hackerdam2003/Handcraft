"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { BagItem, getBag, removeFromBag, syncBagStocks, updateBagQty } from "@/lib/cart";
import { isSoundEnabled, playSfx, setSoundEnabled } from "@/lib/soundEngine";
import { BagIcon, CloseIcon, HeartIcon, MenuIcon, SparkleIcon, UserIcon } from "./Icons";

export default function Navbar() {
  const [user, setUser] = useState<any>(null);
  const [role, setRole] = useState<string>("customer");
  const [displayName, setDisplayName] = useState<string>("");
  const [avatar, setAvatar] = useState<string>("");
  const [artistSlug, setArtistSlug] = useState<string>("");
  const [bagItems, setBagItems] = useState<BagItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);

  useEffect(() => {
    setSfxOn(isSoundEnabled());
    const syncBag = () => setBagItems(getBag());
    syncBag();
    window.addEventListener("wishcraft-bag-updated", syncBag);

    async function loadUser(u: any) {
      setUser(u);
      if (!u) {
        setRole("customer");
        setDisplayName("");
        setAvatar("");
        setArtistSlug("");
        return;
      }

      const fallbackName =
        u.user_metadata?.full_name ||
        u.user_metadata?.name ||
        u.email?.split("@")[0] ||
        "Member";

      let { data: row } = await supabase
        .from("users")
        .select("full_name, role, avatar_url")
        .eq("id", u.id)
        .maybeSingle();

      // Auto-create public.users profile row if missing (e.g. first Google OAuth sign-in)
      if (!row) {
        const { data: created } = await supabase
          .from("users")
          .upsert({
            id: u.id,
            email: u.email,
            full_name: fallbackName,
            role: "customer",
          })
          .select("full_name, role, avatar_url")
          .maybeSingle();
        row = created;
      }

      const r = row?.role || "customer";
      setRole(r);
      setDisplayName(row?.full_name || fallbackName);
      setAvatar(row?.avatar_url || "");

      if (r === "seller") {
        const { data: s } = await supabase
          .from("sellers")
          .select("store_slug")
          .eq("user_id", u.id)
          .maybeSingle();
        setArtistSlug(s?.store_slug || "");
      } else {
        setArtistSlug("");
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
  const initials = (displayName || "U").slice(0, 2).toUpperCase();

  return (
    <>
      <div className="bg-[#ffe8f1] text-center py-1.5 px-3 text-[11px] font-extrabold text-[#9d174d] tracking-wide">
        ✦ Handmade Crafts, Drawings & Free Gift Drops ✦
      </div>

      <header className="ios-glass-bar sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <span className="sakura-btn flex h-8 w-8 items-center justify-center rounded-full">
              <SparkleIcon className="w-4 h-4 text-white" />
            </span>
            <span className="text-xl font-black tracking-tight text-[#1b1421]">
              Wish<span className="accent-text">Craft</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {user ? (
              <Link
                href={role === "seller" ? "/creator" : "/profile"}
                aria-label="My Profile"
                className="relative flex items-center gap-2 rounded-full border border-pink-200 bg-[#fff0f6] pl-1 pr-3 py-1 text-xs font-extrabold text-[#1b1421] hover:border-pink-400 transition"
              >
                <span className="sakura-btn flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-black">
                  {avatar && avatar.length <= 2 ? avatar : initials}
                </span>
                <span className="max-w-[78px] truncate">{displayName}</span>
                <span className="absolute -top-0.5 left-6 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
              </Link>
            ) : (
              <Link
                href="/login"
                aria-label="Sign In"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#f1e6ee] bg-white text-[#1b1421] hover:border-pink-300 transition"
              >
                <UserIcon className="w-4 h-4" />
              </Link>
            )}

            <Link
              href="/artists"
              aria-label="Artists"
              className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full border border-[#f1e6ee] bg-white text-[#1b1421] hover:border-pink-300 transition"
            >
              <HeartIcon className="w-4 h-4" />
            </Link>

            <button
              type="button"
              data-sfx="none"
              onClick={() => {
                const next = !sfxOn;
                setSfxOn(next);
                setSoundEnabled(next);
                if (next) playSfx("like");
              }}
              aria-label={sfxOn ? "Mute Sound Effects" : "Enable Sound Effects"}
              title={sfxOn ? "Sound Effects ON" : "Sound Effects OFF"}
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition active:scale-90 ${
                sfxOn
                  ? "border-pink-200 bg-[#fff0f6] accent-text"
                  : "border-[#f1e6ee] bg-white text-[#8e8299]"
              }`}
            >
              {sfxOn ? (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              )}
            </button>

            <button
              type="button"
              data-sfx="drawer"
              onClick={() => {
                setBagOpen(true);
                const cur = getBag();
                if (cur.length > 0) {
                  supabase.from("products").select("id, stock_qty").in("id", cur.map((x) => x.id)).then(({ data }) => {
                    if (data) {
                      const map: Record<string, number> = {};
                      data.forEach((p: any) => { map[p.id] = Number(p.stock_qty ?? 1); });
                      setBagItems(syncBagStocks(map));
                    }
                  });
                }
              }}
              aria-label="My Bag"
              className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#f1e6ee] bg-white text-[#1b1421] hover:border-pink-300 transition"
            >
              <BagIcon className="w-4 h-4" />
              {bagCount > 0 && (
                <span className="sakura-btn absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold">
                  {bagCount}
                </span>
              )}
            </button>

            <button
              type="button"
              data-sfx="drawer"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open Menu"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#f1e6ee] bg-white text-[#1b1421] hover:border-pink-300 transition"
            >
              <MenuIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-Out My Bag Drawer */}
      {bagOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="wc-backdrop-fade fixed inset-0 bg-black/35 backdrop-blur-xs" onClick={() => setBagOpen(false)} />
          <aside className="wc-drawer-slide relative z-10 flex h-full w-80 max-w-[88vw] flex-col bg-white shadow-2xl rounded-l-3xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#f1e6ee] px-5 py-4">
              <div>
                <h2 className="text-base font-black accent-text">My Bag</h2>
                {bagCount > 0 && (
                  <p className="text-[11px] text-[#6c6178]">
                    Subtotal ({bagCount} items): <strong>₹{bagSubtotal}</strong>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fcf9fb] text-[#1b1421]"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {bagItems.length === 0 ? (
                <div className="py-20 text-center space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fff0f6] accent-text">
                    <BagIcon className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-black text-[#1b1421]">Your bag is empty</p>
                  <p className="text-xs text-[#6c6178]">Add handmade crafts or free gift drops here.</p>
                  <button
                    type="button"
                    onClick={() => setBagOpen(false)}
                    className="sakura-btn rounded-full px-6 py-2.5 text-xs font-extrabold"
                  >
                    Explore Drops
                  </button>
                </div>
              ) : (
                bagItems.map((item) => (
                  <div key={item.id} className="flex gap-3 rounded-2xl border border-[#f1e6ee] p-2.5">
                    <div className="h-14 w-14 rounded-xl bg-[#f5f0f6] overflow-hidden shrink-0">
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
                        <button type="button" onClick={() => updateBagQty(item.id, -1)} className="h-6 w-6 rounded-full bg-[#fcf9fb] border border-[#f1e6ee] text-xs font-bold">-</button>
                        <span className="text-xs font-bold">{item.qty}</span>
                        <button
                          type="button"
                          disabled={item.qty >= Math.max(1, Number(item.stock_qty ?? 1))}
                          onClick={() => updateBagQty(item.id, 1)}
                          className="h-6 w-6 rounded-full bg-[#fcf9fb] border border-[#f1e6ee] text-xs font-bold disabled:opacity-35 disabled:cursor-not-allowed"
                        >+</button>
                        {item.qty >= Math.max(1, Number(item.stock_qty ?? 1)) && (
                          <span className="text-[10px] font-bold text-amber-700">Max {Math.max(1, Number(item.stock_qty ?? 1))}</span>
                        )}
                        <button type="button" onClick={() => removeFromBag(item.id)} className="ml-auto text-[10px] font-bold text-[#8e8299]">Remove</button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {bagItems.length > 0 && (
              <div className="border-t border-[#f1e6ee] p-4 space-y-2">
                <button
                  type="button"
                  onClick={handleCheckout}
                  className="sakura-btn w-full rounded-full py-3 text-xs font-extrabold tracking-wide"
                >
                  Proceed to Claim • ₹{bagSubtotal}
                </button>
                <button
                  type="button"
                  onClick={() => setBagOpen(false)}
                  className="w-full rounded-full border border-[#f1e6ee] py-2.5 text-xs font-bold text-[#6c6178]"
                >
                  Keep Exploring
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Right-Side 3-Line Account & Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="wc-backdrop-fade fixed inset-0 bg-black/35 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />
          <aside className="wc-drawer-slide relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl rounded-l-3xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#f1e6ee] px-5 py-4">
              {user ? (
                <div className="flex items-center gap-3 min-w-0">
                  <div className="sakura-btn flex h-10 w-10 items-center justify-center rounded-full text-sm font-extrabold shrink-0">
                    {avatar && avatar.length <= 2 ? avatar : initials}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-extrabold text-[#1b1421]">{displayName}</div>
                    <div className="truncate text-[11px] text-[#6c6178]">{user.email}</div>
                    <div className="truncate text-[10px] font-extrabold accent-text">
                      {role === "seller" ? "Artist / Creator" : "Fan Account"}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-base font-black text-[#1b1421]">
                  Wish<span className="accent-text">Craft</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fcf9fb] text-[#1b1421]"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 text-sm font-bold text-[#2d2436]">
              {!user ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <Link href="/login" onClick={() => setDrawerOpen(false)} className="sakura-btn rounded-full py-2.5 text-center text-xs font-extrabold">
                      Fan Sign In
                    </Link>
                    <Link href="/creator/login" onClick={() => setDrawerOpen(false)} className="rounded-full border border-[#f1e6ee] bg-[#fcf9fb] py-2.5 text-center text-xs font-extrabold text-[#1b1421]">
                      Artist Portal
                    </Link>
                  </div>
                  <div className="space-y-1">
                    <Link href="/" onClick={() => setDrawerOpen(false)} className="block rounded-2xl px-3.5 py-2.5 hover:bg-[#fff0f6]">Explore Drops</Link>
                    <Link href="/artists" onClick={() => setDrawerOpen(false)} className="block rounded-2xl px-3.5 py-2.5 hover:bg-[#fff0f6]">Artists</Link>
                    <Link href="/bag" onClick={() => setDrawerOpen(false)} className="block rounded-2xl px-3.5 py-2.5 hover:bg-[#fff0f6]">My Bag ({bagCount})</Link>
                  </div>
                </>
              ) : role === "seller" ? (
                <div className="space-y-1">
                  <Link href="/creator" onClick={() => setDrawerOpen(false)} className="block rounded-2xl px-3.5 py-2.5 hover:bg-[#fff0f6]">Creator Studio</Link>
                  {artistSlug && (
                    <Link href={`/artist/${artistSlug}`} onClick={() => setDrawerOpen(false)} className="block rounded-2xl px-3.5 py-2.5 hover:bg-[#fff0f6]">My Public Portfolio</Link>
                  )}
                  <Link href="/" onClick={() => setDrawerOpen(false)} className="block rounded-2xl px-3.5 py-2.5 hover:bg-[#fff0f6]">Explore Drops</Link>
                  <Link href="/orders" onClick={() => setDrawerOpen(false)} className="block rounded-2xl px-3.5 py-2.5 hover:bg-[#fff0f6]">My Orders & Addresses</Link>
                  <Link href="/profile" onClick={() => setDrawerOpen(false)} className="block rounded-2xl px-3.5 py-2.5 hover:bg-[#fff0f6]">Settings (Phone & GPS)</Link>
                </div>
              ) : (
                <div className="space-y-1">
                  <Link href="/profile" onClick={() => setDrawerOpen(false)} className="block rounded-2xl px-3.5 py-2.5 hover:bg-[#fff0f6]">My Profile & Saved Address</Link>
                  <Link href="/orders" onClick={() => setDrawerOpen(false)} className="block rounded-2xl px-3.5 py-2.5 hover:bg-[#fff0f6]">Order History & Tracking</Link>
                  <Link href="/bag" onClick={() => setDrawerOpen(false)} className="block rounded-2xl px-3.5 py-2.5 hover:bg-[#fff0f6]">My Bag ({bagCount})</Link>
                  <Link href="/artists" onClick={() => setDrawerOpen(false)} className="block rounded-2xl px-3.5 py-2.5 hover:bg-[#fff0f6]">Artists</Link>
                  <div className="pt-2">
                    <Link href="/creator/login" onClick={() => setDrawerOpen(false)} className="block rounded-2xl border border-pink-200 bg-[#fff0f6] px-3.5 py-2.5 text-xs font-extrabold accent-text">
                      Artist Portal →
                    </Link>
                  </div>
                </div>
              )}

              <div className="border-t border-[#f1e6ee] pt-3 space-y-1 text-xs text-[#6c6178]">
                <Link href="/terms" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3.5 py-1.5 hover:bg-[#fcf9fb]">Terms & Conditions</Link>
                <Link href="/ip-policy" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3.5 py-1.5 hover:bg-[#fcf9fb]">Community Art & IP Policy</Link>
                <Link href="/privacy" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3.5 py-1.5 hover:bg-[#fcf9fb]">Privacy Policy</Link>
                <Link href="/contact" onClick={() => setDrawerOpen(false)} className="block rounded-xl px-3.5 py-1.5 hover:bg-[#fcf9fb] font-extrabold accent-text">Contact Us & Help</Link>
              </div>
            </div>

            {user && (
              <div className="border-t border-[#f1e6ee] p-4">
                <button type="button" onClick={handleLogout} className="w-full rounded-full border border-pink-200 bg-[#fff0f6] py-2.5 text-xs font-extrabold accent-text">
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
