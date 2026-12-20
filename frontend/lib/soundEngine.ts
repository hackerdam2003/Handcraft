"use client";

const SOUND_KEY = "wishcraft_sfx_enabled";
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!isSoundEnabled()) return null;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  const val = localStorage.getItem(SOUND_KEY);
  return val === null ? true : val === "1";
}

export function setSoundEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  localStorage.setItem(SOUND_KEY, enabled ? "1" : "0");
  window.dispatchEvent(new Event("wishcraft-sfx-changed"));
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = "sine",
  peakGain = 0.08,
  slideToFreq?: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideToFreq) {
    osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

// 1. Soft Genshin-style crystalline menu tap
export function playTap() {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 880, 0, 0.075, "sine", 0.055, 1175);
  playTone(ctx, 1320, 0.015, 0.06, "triangle", 0.03);
}

// 2. Cute funny squishy boing-pop (Random icon / fun toggle)
export function playBoing() {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 340, 0, 0.14, "sine", 0.09, 780);
  playTone(ctx, 680, 0.07, 0.12, "triangle", 0.06, 1040);
}

// 3. Genshin Wish / Primogem-inspired sparkle chime + cute pop (Like!)
export function playLike() {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 783.99, 0, 0.16, "sine", 0.07);      // G5
  playTone(ctx, 1046.5, 0.055, 0.18, "sine", 0.075); // C6
  playTone(ctx, 1318.5, 0.11, 0.24, "triangle", 0.065); // E6
  playTone(ctx, 1567.98, 0.16, 0.28, "sine", 0.05);  // G6 shimmer
}

// 4. Magical Gacha Wish-style ascending harp chord (Collect Piece / Claim Now!)
export function playCollect() {
  const ctx = getCtx();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]; // C5 E5 G5 C6 E6
  notes.forEach((n, i) => {
    playTone(ctx, n, i * 0.045, 0.28, i % 2 === 0 ? "sine" : "triangle", 0.06);
  });
}

// 5. Soft airy bubble whoosh (Open Bag / Menu Drawer)
export function playDrawer() {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 420, 0, 0.11, "sine", 0.05, 740);
}

// 6. Quest-complete fanfare chime (Follow Artist / Order Confirmed / Saved)
export function playSuccess() {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 587.33, 0, 0.14, "sine", 0.07);       // D5
  playTone(ctx, 880.0, 0.08, 0.16, "sine", 0.07);     // A5
  playTone(ctx, 1174.66, 0.16, 0.3, "triangle", 0.075); // D6
}

export function playSfx(kind?: string | null) {
  switch (kind) {
    case "like":
      return playLike();
    case "collect":
      return playCollect();
    case "boing":
      return playBoing();
    case "drawer":
      return playDrawer();
    case "success":
      return playSuccess();
    default:
      return playTap();
  }
}
