import Link from "next/link";
import { SparkleIcon } from "./Icons";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-white/70 bg-white/55 backdrop-blur-xl">
      <div className="mx-auto max-w-6xl px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#655273]">
        <div className="flex items-center gap-2">
          <SparkleIcon className="w-3.5 h-3.5 accent-text" />
          <span className="font-extrabold text-[#1b1124]">WishCraft</span>
          <span className="text-pink-300">|</span>
          <span>Curated Handmade Art, Drawings & Artist Portfolios</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-5 font-semibold">
          <Link href="/artists" className="hover:text-[#1b1124]">Artists</Link>
          <Link href="/terms" className="hover:text-[#1b1124]">Terms & Conditions</Link>
          <Link href="/ip-policy" className="hover:text-[#1b1124]">Community Art & IP Policy</Link>
          <Link href="/privacy" className="hover:text-[#1b1124]">Privacy Policy</Link>
        </div>
      </div>
    </footer>
  );
}
