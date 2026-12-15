import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
});

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#ffffff",
};

export const metadata: Metadata = {
  title: "WishCraft — Handmade Crafts, Drawings & Anime Art",
  description: "Verified handmade crafts, drawings, paintings & free gift drops from indie artists.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light">
      <body className={`${nunito.className} flex min-h-screen flex-col bg-[#fcf9fb] text-[#1b1421]`}>
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-4 py-4">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
