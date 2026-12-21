import type { Metadata, Viewport } from "next";
import "./globals.css";
import AppShell from "@/components/AppShell";
import { supabase } from "@/lib/supabase";

export const viewport: Viewport = {
  colorScheme: "only light",
  themeColor: "#fcf9fb",
};

// Cache Google verification token in Worker memory (5 min TTL) so route transitions never wait on Supabase
let cachedGoogleToken: string | null = null;
let cachedAt = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

async function getGoogleVerificationToken(): Promise<string> {
  const now = Date.now();
  if (cachedGoogleToken !== null && now - cachedAt < CACHE_TTL_MS) {
    return cachedGoogleToken;
  }
  const fallback = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "";
  try {
    const query = supabase
      .from("site_settings")
      .select("google_site_verification")
      .eq("id", "main")
      .maybeSingle();
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 350));
    const res: any = await Promise.race([query, timeout]);
    const token = res?.data?.google_site_verification?.trim() || fallback;
    cachedGoogleToken = token;
    cachedAt = now;
    return token;
  } catch {
    return cachedGoogleToken ?? fallback;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const googleToken = await getGoogleVerificationToken();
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
