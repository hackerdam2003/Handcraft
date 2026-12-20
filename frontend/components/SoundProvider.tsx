"use client";
import { useEffect } from "react";
import { playSfx } from "@/lib/soundEngine";

export default function SoundProvider() {
  useEffect(() => {
    function handlePointerDown(e: MouseEvent) {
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

      const clickable = target.closest("button, a, [role='button'], label");
      if (clickable) {
        playSfx("tap");
      }
    }

    document.addEventListener("click", handlePointerDown, { passive: true });
    return () => document.removeEventListener("click", handlePointerDown);
  }, []);

  return null;
}
