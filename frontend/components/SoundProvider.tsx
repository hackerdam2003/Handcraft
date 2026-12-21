"use client";
import { useEffect } from "react";
import { playSfx } from "@/lib/soundEngine";

export default function SoundProvider() {
  useEffect(() => {
    let lastErrorTs = 0;

    function handleClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      // Keep hidden Admin console silent
      if (window.location.pathname.startsWith("/control-x9k7m2")) return;

      const sfxEl = target.closest("[data-sfx]") as HTMLElement | null;
      if (sfxEl) {
        const kind = sfxEl.getAttribute("data-sfx");
        if (kind === "none") return;
        playSfx(kind);
        return;
      }

      // Disabled buttons give a subtle error bonk if tapped
      const btn = target.closest("button") as HTMLButtonElement | null;
      if (btn) {
        if (btn.disabled) {
          playSfx("error");
        } else {
          playSfx("tap");
        }
        return;
      }

      // Links get an airy navigation glide sound
      const link = target.closest("a");
      if (link) {
        playSfx("nav");
        return;
      }

      // Select dropdowns get a crisp tab pluck
      const sel = target.closest("select");
      if (sel) {
        playSfx("tab");
      }
    }

    // Automatically play distinct Error sound whenever any form validation fails!
    function handleInvalid() {
      if (window.location.pathname.startsWith("/control-x9k7m2")) return;
      const now = Date.now();
      if (now - lastErrorTs > 250) {
        lastErrorTs = now;
        playSfx("error");
      }
    }

    document.addEventListener("click", handleClick, { passive: true });
    document.addEventListener("invalid", handleInvalid, true);
    return () => {
      document.removeEventListener("click", handleClick);
      document.removeEventListener("invalid", handleInvalid, true);
    };
  }, []);

  return null;
}
