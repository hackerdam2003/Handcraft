import type { Metadata, Viewport } from "next";
import "./globals.css";
import AppShell from "@/components/AppShell";
import { supabase } from "@/lib/supabase";

export const viewport: Viewport = {
  colorScheme: "only light",
  themeColor: "#ffffff",
};

export async function generateMetadata(): Promise<Metadata> {
  let googleToken = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "";
  try {
    const { data } = await supabase
      .from("site_settings")
      .select("google_site_verification")
      .eq("id", "main")
      .maybeSingle();
    if (data?.google_site_verification) {
      googleToken = data.google_site_verification.trim();
    }
  } catch {
    // Fallback gracefully if site_settings table is not yet created
  }

  return {
    title: "WishCraft — Handmade Crafts, Drawings & Anime Art",
    description: "Verified handmade crafts, drawings, paintings & free gift drops from indie artists.",
    verification: googleToken ? { google: googleToken } : undefined,
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="light">
      <head>
        <meta name="color-scheme" content="only light" />
        <meta name="supported-color-schemes" content="light only" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Nunito:wght@500;600;700;800;900&display=swap"
        />
      </head>
      <body style={{ fontFamily: "'Nunito', ui-rounded, system-ui, -apple-system, sans-serif" }}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
