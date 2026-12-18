"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { SparkleIcon } from "./Icons";

export default function Footer() {
  const [settings, setSettings] = useState<any>(null);

  useEffect(() => {
    supabase
      .from("site_settings")
      .select("contact_email, youtube_url, instagram_url, discord_url")
      .eq("id", "main")
      .maybeSingle()
      .then(({ data }) => {
        if (data) setSettings(data);
      });
  }, []);

  const socials = [
    settings?.youtube_url && { label: "YouTube", href: settings.youtube_url },
    settings?.instagram_url && { label: "Instagram", href: settings.instagram_url },
    settings?.discord_url && { label: "Discord", href: settings.discord_url },
    settings?.contact_email && { label: "Email", href: `mailto:${settings.contact_email}` },
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  return (
    <footer className="mt-12 bg-[#4a1230] text-pink-50">
      <div className="mx-auto max-w-6xl px-5 py-6 space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-black text-white">
            <SparkleIcon className="w-3.5 h-3.5 text-pink-300" />
            <span>WishCraft</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 font-bold text-pink-100">
            <Link href="/" className="hover:text-white">Drops</Link>
            <Link href="/artists" className="hover:text-white">Artists</Link>
            <Link href="/creator/login" className="hover:text-white">Artist Portal</Link>
            <Link href="/contact" className="hover:text-white">Contact Us</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <Link href="/ip-policy" className="hover:text-white">IP Policy</Link>
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
          </div>

          <div className="text-[11px] text-pink-200/80">© 2026 WishCraft</div>
        </div>

        {socials.length > 0 && (
          <div className="border-t border-pink-200/15 pt-3 flex flex-wrap items-center justify-center gap-2.5">
            {socials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target={s.href.startsWith("mailto:") ? undefined : "_blank"}
                rel="noopener noreferrer"
                className="rounded-full bg-white/10 hover:bg-white/20 px-3.5 py-1 text-[11px] font-bold text-pink-100 transition"
              >
                {s.label} ↗
              </a>
            ))}
          </div>
        )}
      </div>
    </footer>
  );
}
