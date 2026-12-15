import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-pink-100 bg-white/70 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6b5876]">
        <div>
          <span className="font-extrabold text-pink-600">✦ WishCraft</span>
          <span className="mx-2 text-pink-200">|</span>
          <span>Independent Anime & Gacha Fan-Art Craft Showcase</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-4 font-semibold">
          <Link href="/artists" className="hover:text-pink-600">Artists</Link>
          <Link href="/terms" className="hover:text-pink-600">Terms & Conditions</Link>
          <Link href="/ip-policy" className="hover:text-pink-600">Fan-Art & IP Policy</Link>
          <Link href="/privacy" className="hover:text-pink-600">Privacy</Link>
        </div>
      </div>
    </footer>
  );
}
