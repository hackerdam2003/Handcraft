"use client";

const CUTE_FALLBACKS = ["🌸", "🎨", "🐱", "🦊", "🐰", "🦋", "✨", "🌙", "🎀", "🍓", "🧸", "🖌️"];

const BG_GRADIENTS = [
  "from-pink-100 to-rose-200",
  "from-fuchsia-100 to-pink-200",
  "from-purple-100 to-pink-200",
  "from-amber-100 to-rose-200",
  "from-sky-100 to-purple-200",
  "from-rose-100 to-orange-100",
];

function hashName(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

export default function ArtistAvatar({
  avatarUrl,
  name = "Artist",
  size = "sm",
  className = "",
}: {
  avatarUrl?: string | null;
  name?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const safeName = name || "Artist";
  const h = hashName(safeName);
  const gradient = BG_GRADIENTS[h % BG_GRADIENTS.length];
  const fallbackEmoji = CUTE_FALLBACKS[h % CUTE_FALLBACKS.length];

  const sizeClasses: Record<string, string> = {
    xs: "h-5 w-5 text-[11px] border border-pink-200/80",
    sm: "h-7 w-7 text-xs border border-pink-200",
    md: "h-11 w-11 text-xl border-2 border-white shadow-xs",
    lg: "h-14 w-14 text-2xl border-2 border-white shadow-sm",
    xl: "h-24 w-24 text-4xl border-4 border-white shadow-md",
  };

  const isUrl = typeof avatarUrl === "string" && (avatarUrl.startsWith("http://") || avatarUrl.startsWith("https://"));
  const displayIcon = !isUrl && avatarUrl && avatarUrl.trim() && avatarUrl !== "✦" ? avatarUrl.trim() : fallbackEmoji;

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-gradient-to-br ${gradient} overflow-hidden shrink-0 select-none ${sizeClasses[size]} ${className}`}
      aria-label={safeName}
    >
      {isUrl ? (
        <img src={avatarUrl!} alt={safeName} className="h-full w-full object-cover" />
      ) : (
        <span className="leading-none">{displayIcon}</span>
      )}
    </span>
  );
}
