import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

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
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Nunito:wght@500;600;700;800;900&display=swap"
        />
      </head>
      <body
        style={{ fontFamily: "'Nunito', ui-rounded, system-ui, -apple-system, sans-serif" }}
        className="flex min-h-screen flex-col bg-[#fcf9fb] text-[#1b1421]"
      >
        <Navbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-3 sm:px-4 py-4">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
