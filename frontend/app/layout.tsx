import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "WishCraft — Handmade Anime & Gacha Fan-Art Drops & Artist Portfolios",
  description:
    "Explore verified fan-made anime & gacha crafts, free gift drops, and indie artist portfolios. Follow creators, collect unique handmade art, and share your CV-ready artist profile.",
  keywords: [
    "anime handmade crafts India",
    "gacha fan art store",
    "indie anime artist portfolio",
    "handmade anime keychains",
    "fan made crafts",
    "WishCraft",
  ],
  openGraph: {
    title: "WishCraft — Handmade Anime & Gacha Fan-Art Drops",
    description:
      "Discover verified fan-made crafts, free gift drops & CV-ready indie artist portfolios.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
