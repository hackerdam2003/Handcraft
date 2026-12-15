import Link from "next/link";
import { SparkleIcon } from "./Icons";

export default function Footer() {
  return (
    <footer className="mt-12 bg-[#4a1230] text-pink-50">
      <div className="mx-auto max-w-6xl px-5 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 font-black text-white">
          <SparkleIcon className="w-3.5 h-3.5 text-pink-300" />
          <span>WishCraft</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-bold text-pink-100">
          <Link href="/" className="hover:text-white">Drops</Link>
          <Link href="/artists" className="hover:text-white">Artists</Link>
          <Link href="/creator/login" className="hover:text-white">Artist Portal</Link>
          <Link href="/terms" className="hover:text-white">Terms</Link>
          <Link href="/ip-policy" className="hover:text-white">IP Policy</Link>
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
        </div>

        <div className="text-[11px] text-pink-200/80">© 2026 WishCraft</div>
      </div>
    </footer>
  );
}
