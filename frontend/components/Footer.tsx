import Link from "next/link";
import { SparkleIcon } from "./Icons";

export default function Footer() {
  return (
    <footer className="mt-16 bg-[#4a1230] text-pink-50">
      <div className="mx-auto max-w-6xl px-5 py-10 grid sm:grid-cols-3 gap-8 text-xs">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-base font-extrabold text-white">
            <SparkleIcon className="w-4 h-4 text-pink-300" />
            <span>WishCraft</span>
          </div>
          <p className="text-pink-200/90 leading-relaxed">
            Curated handmade crafts, original drawings, paintings, and CV-ready indie artist portfolios.
          </p>
        </div>

        <div className="space-y-2">
          <div className="font-extrabold uppercase tracking-wider text-pink-300 text-[11px]">Explore</div>
          <div className="flex flex-col gap-1.5 text-pink-100">
            <Link href="/" className="hover:text-white">All Drops</Link>
            <Link href="/artists" className="hover:text-white">Verified Artists</Link>
            <Link href="/creator/login" className="hover:text-white">Artist & Creator Portal</Link>
          </div>
        </div>

        <div className="space-y-2">
          <div className="font-extrabold uppercase tracking-wider text-pink-300 text-[11px]">Policies & Trust</div>
          <div className="flex flex-col gap-1.5 text-pink-100">
            <Link href="/terms" className="hover:text-white">Terms & Conditions</Link>
            <Link href="/ip-policy" className="hover:text-white">Community Art & IP Policy</Link>
            <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 px-5 text-center text-[11px] text-pink-200/80">
        © 2026 WishCraft • 100% Handmade & Human-Created Community Marketplace
      </div>
    </footer>
  );
}
