import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  title: "WishCraft — Handmade Crafts, Drawings & Anime Art Store",
  description:
    "Shop verified handmade crafts, original drawings, paintings, and free gift drops directly from independent artists.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light">
      <body className="flex min-h-screen flex-col bg-[#faf8fa] text-[#18131d]">
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-4 py-4">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
