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

function tone(
  ctx: AudioContext,
  freq: number,
  offset: number,
  duration: number,
  type: OscillatorType = "sine",
  peakGain = 0.07,
  slideToFreq?: number
) {
  const now = ctx.currentTime + offset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideToFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideToFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.025);
}

// 1. Crisp glass-wood UI tap (default buttons)
export function playTap() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 820, 0, 0.055, "sine", 0.045, 980);
}

// 2. Airy silk two-tone glide (navigation links)
export function playNav() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 520, 0, 0.07, "sine", 0.04, 660);
  tone(ctx, 780, 0.035, 0.08, "triangle", 0.03);
}

// 3. Light kalimba/bamboo pluck (category pills & studio tabs)
export function playTab() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 640, 0, 0.065, "triangle", 0.055, 720);
  tone(ctx, 1280, 0, 0.035, "sine", 0.02);
}

// 4. Soft velvet card select chime (opening a creation card)
export function playCard() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 587.33, 0, 0.09, "sine", 0.045);
  tone(ctx, 880, 0.03, 0.11, "triangle", 0.035);
}

// 5. Genshin Primogem / Wish-style 4-note ascending crystal sparkle (Like!)
export function playLike() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 783.99, 0, 0.14, "sine", 0.065);      // G5
  tone(ctx, 1046.5, 0.05, 0.16, "sine", 0.07);    // C6
  tone(ctx, 1318.5, 0.1, 0.2, "triangle", 0.06);  // E6
  tone(ctx, 1567.98, 0.15, 0.25, "sine", 0.045);  // G6
}

// 6. Gentle descending soft-pop (Unlike / Unfollow)
export function playUnlike() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 620, 0, 0.09, "sine", 0.05, 440);
  tone(ctx, 420, 0.05, 0.1, "triangle", 0.035, 320);
}

// 7. Magical Gacha Wish 5-note harp shimmer (Collect Piece / Claim Now!)
export function playCollect() {
  const ctx = getCtx();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((n, i) => {
    tone(ctx, n, i * 0.042, 0.26, i % 2 === 0 ? "sine" : "triangle", 0.058);
  });
}

// 8. Cute upward marimba tick (Bag +)
export function playQtyUp() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 660, 0, 0.07, "triangle", 0.06, 880);
}

// 9. Cute downward marimba tick (Bag -)
export function playQtyDown() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 660, 0, 0.07, "triangle", 0.055, 480);
}

// 10. Soft whoosh-drop (Remove item from bag)
export function playRemove() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 500, 0, 0.13, "sine", 0.055, 220);
}

// 11. Smooth rising breeze whoosh (Open Drawer / Bag)
export function playDrawer() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 380, 0, 0.11, "sine", 0.048, 740);
}

// 12. Gentle falling soft-close (Close Drawer / Bag)
export function playClose() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 620, 0, 0.095, "sine", 0.045, 310);
}

// 13. Bright shimmering bell ping (Share Artist Portfolio)
export function playShare() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 1174.66, 0, 0.16, "sine", 0.06);
  tone(ctx, 1760, 0.05, 0.22, "triangle", 0.045);
}

// 14. Cute funny squishy boing-pop (Random Cute Icon / Kawaii Avatar pick)
export function playBoing() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 320, 0, 0.13, "sine", 0.085, 790);
  tone(ctx, 660, 0.065, 0.12, "triangle", 0.055, 1060);
}

// 15. Celebratory 4-note anime quest-complete fanfare (Saved / Order Confirmed / Follow)
export function playSuccess() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 587.33, 0, 0.12, "sine", 0.065);      // D5
  tone(ctx, 739.99, 0.07, 0.14, "sine", 0.065);   // F#5
  tone(ctx, 880.0, 0.14, 0.16, "sine", 0.07);     // A5
  tone(ctx, 1174.66, 0.21, 0.3, "triangle", 0.075); // D6
}

// 16. Distinct Wrong / Error double-bonk (Validation error, wrong password, failed submit)
export function playError() {
  const ctx = getCtx();
  if (!ctx) return;
  tone(ctx, 260, 0, 0.12, "sawtooth", 0.05, 210);
  tone(ctx, 200, 0.13, 0.18, "sawtooth", 0.055, 145);
}

export function playSfx(kind?: string | null) {
  switch (kind) {
    case "nav":
      return playNav();
    case "tab":
      return playTab();
    case "card":
      return playCard();
    case "like":
      return playLike();
    case "unlike":
      return playUnlike();
    case "collect":
      return playCollect();
    case "qty_up":
      return playQtyUp();
    case "qty_down":
      return playQtyDown();
    case "remove":
      return playRemove();
    case "drawer":
      return playDrawer();
    case "close":
      return playClose();
    case "share":
      return playShare();
    case "boing":
      return playBoing();
    case "success":
      return playSuccess();
    case "error":
      return playError();
    default:
      return playTap();
  }
}
