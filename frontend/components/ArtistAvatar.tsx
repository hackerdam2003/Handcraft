"use client";

export const KAWAII_AVATARS = [
  { id: "kawaii:sakura", label: "Sakura", bg: "from-pink-100 to-rose-200" },
  { id: "kawaii:kitty", label: "Mochi Cat", bg: "from-orange-100 to-pink-200" },
  { id: "kawaii:bunny", label: "Berry Bunny", bg: "from-rose-100 to-purple-200" },
  { id: "kawaii:star", label: "Wish Star", bg: "from-amber-100 to-yellow-200" },
  { id: "kawaii:ghost", label: "Boo Ghost", bg: "from-indigo-100 to-pink-200" },
  { id: "kawaii:fox", label: "Kitsune Fox", bg: "from-amber-100 to-orange-200" },
  { id: "kawaii:panda", label: "Boba Panda", bg: "from-emerald-100 to-teal-100" },
  { id: "kawaii:cloud", label: "Dream Cloud", bg: "from-sky-100 to-indigo-100" },
  { id: "kawaii:berry", label: "Sweet Berry", bg: "from-rose-100 to-pink-200" },
  { id: "kawaii:moon", label: "Luna Moon", bg: "from-violet-100 to-fuchsia-200" },
  { id: "kawaii:palette", label: "Art Palette", bg: "from-pink-100 to-amber-100" },
  { id: "kawaii:crown", label: "Chibi Crown", bg: "from-yellow-100 to-pink-200" },
] as const;

const LEGACY_MAP: Record<string, string> = {
  "🌸": "kawaii:sakura",
  "🐱": "kawaii:kitty",
  "🐰": "kawaii:bunny",
  "✨": "kawaii:star",
  "🦊": "kawaii:fox",
  "🧸": "kawaii:panda",
  "🦋": "kawaii:cloud",
  "🍓": "kawaii:berry",
  "🌙": "kawaii:moon",
  "🎨": "kawaii:palette",
  "🖌️": "kawaii:palette",
  "🎀": "kawaii:crown",
  "✦": "kawaii:star",
  "✿": "kawaii:sakura",
};

function hashName(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return h;
}

function renderKawaiiSvg(id: string) {
  switch (id) {
    case "kawaii:kitty":
      return (
        <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
          <path d="M16 26 L14 12 L26 20 Z" fill="#ffb8d1" stroke="#3b2236" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M48 26 L50 12 L38 20 Z" fill="#ffb8d1" stroke="#3b2236" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="32" cy="36" r="19" fill="#fff7fb" stroke="#3b2236" strokeWidth="2.5" />
          <circle cx="24.5" cy="35" r="2.6" fill="#3b2236" />
          <circle cx="39.5" cy="35" r="2.6" fill="#3b2236" />
          <circle cx="25.3" cy="34.1" r="0.9" fill="#fff" />
          <circle cx="40.3" cy="34.1" r="0.9" fill="#fff" />
          <ellipse cx="20" cy="40" rx="3.2" ry="1.8" fill="#ff8ab5" opacity="0.7" />
          <ellipse cx="44" cy="40" rx="3.2" ry="1.8" fill="#ff8ab5" opacity="0.7" />
          <path d="M29 40 Q32 43 35 40" fill="none" stroke="#3b2236" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "kawaii:bunny":
      return (
        <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
          <ellipse cx="23" cy="18" rx="5.5" ry="12" fill="#fff7fb" stroke="#3b2236" strokeWidth="2.5" />
          <ellipse cx="41" cy="18" rx="5.5" ry="12" fill="#fff7fb" stroke="#3b2236" strokeWidth="2.5" />
          <ellipse cx="23" cy="18" rx="2.4" ry="7" fill="#ff9ec4" />
          <ellipse cx="41" cy="18" rx="2.4" ry="7" fill="#ff9ec4" />
          <circle cx="32" cy="39" r="17" fill="#fff7fb" stroke="#3b2236" strokeWidth="2.5" />
          <circle cx="25.5" cy="38" r="2.5" fill="#3b2236" />
          <circle cx="38.5" cy="38" r="2.5" fill="#3b2236" />
          <ellipse cx="21" cy="42.5" rx="3" ry="1.6" fill="#ff8ab5" opacity="0.75" />
          <ellipse cx="43" cy="42.5" rx="3" ry="1.6" fill="#ff8ab5" opacity="0.75" />
          <path d="M30 42 Q32 44.5 34 42" fill="none" stroke="#3b2236" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "kawaii:star":
      return (
        <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
          <path
            d="M32 8 L39 23 L55 25 L43 36 L46 53 L32 45 L18 53 L21 36 L9 25 L25 23 Z"
            fill="#ffe066"
            stroke="#593a1a"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="26.5" cy="33" r="2.3" fill="#593a1a" />
          <circle cx="37.5" cy="33" r="2.3" fill="#593a1a" />
          <ellipse cx="22.5" cy="37" rx="2.6" ry="1.4" fill="#ff85a2" opacity="0.7" />
          <ellipse cx="41.5" cy="37" rx="2.6" ry="1.4" fill="#ff85a2" opacity="0.7" />
          <path d="M29.5 37.5 Q32 40 34.5 37.5" fill="none" stroke="#593a1a" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "kawaii:ghost":
      return (
        <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
          <path
            d="M16 49 V31 C16 19 23 13 32 13 C41 13 48 19 48 31 V49 Q43 44 38 49 Q32 44 26 49 Q21 44 16 49 Z"
            fill="#ffffff"
            stroke="#3b2236"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="26" cy="31" r="2.6" fill="#3b2236" />
          <circle cx="38" cy="31" r="2.6" fill="#3b2236" />
          <ellipse cx="21.5" cy="36" rx="3" ry="1.7" fill="#ff85b3" opacity="0.75" />
          <ellipse cx="42.5" cy="36" rx="3" ry="1.7" fill="#ff85b3" opacity="0.75" />
          <circle cx="32" cy="37" r="2.2" fill="#ff5c93" />
        </svg>
      );
    case "kawaii:fox":
      return (
        <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
          <path d="M15 26 L13 11 L27 20 Z" fill="#ff944d" stroke="#4a2415" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M49 26 L51 11 L37 20 Z" fill="#ff944d" stroke="#4a2415" strokeWidth="2.5" strokeLinejoin="round" />
          <ellipse cx="32" cy="37" rx="19" ry="16" fill="#ff944d" stroke="#4a2415" strokeWidth="2.5" />
          <path d="M16 41 Q24 34 32 46 Q40 34 48 41 Q41 53 32 53 Q23 53 16 41 Z" fill="#fff7f0" />
          <circle cx="24.5" cy="35" r="2.4" fill="#4a2415" />
          <circle cx="39.5" cy="35" r="2.4" fill="#4a2415" />
          <circle cx="32" cy="41.5" r="2.3" fill="#4a2415" />
        </svg>
      );
    case "kawaii:panda":
      return (
        <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
          <circle cx="17" cy="19" r="7" fill="#2d2233" />
          <circle cx="47" cy="19" r="7" fill="#2d2233" />
          <circle cx="32" cy="36" r="18" fill="#ffffff" stroke="#2d2233" strokeWidth="2.5" />
          <ellipse cx="24" cy="35" rx="4.8" ry="5.6" fill="#2d2233" transform="rotate(-12 24 35)" />
          <ellipse cx="40" cy="35" rx="4.8" ry="5.6" fill="#2d2233" transform="rotate(12 40 35)" />
          <circle cx="24.5" cy="34" r="1.7" fill="#ffffff" />
          <circle cx="39.5" cy="34" r="1.7" fill="#ffffff" />
          <ellipse cx="20" cy="42" rx="3" ry="1.5" fill="#ff8ab5" opacity="0.7" />
          <ellipse cx="44" cy="42" rx="3" ry="1.5" fill="#ff8ab5" opacity="0.7" />
          <path d="M29.5 41.5 Q32 44 34.5 41.5" fill="none" stroke="#2d2233" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "kawaii:cloud":
      return (
        <svg viewBox="0 0 64 64" className="w-[80%] h-[80%]">
          <path
            d="M18 46 H46 C52 46 56 42 56 36 C56 31 52 27 47 26 C46 18 39 13 31 14 C24 14 19 19 18 26 C12 27 8 31 8 36 C8 42 12 46 18 46 Z"
            fill="#ffffff"
            stroke="#3b4d70"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="25" cy="34" r="2.4" fill="#3b4d70" />
          <circle cx="39" cy="34" r="2.4" fill="#3b4d70" />
          <ellipse cx="20.5" cy="38" rx="3" ry="1.5" fill="#ff9ec4" opacity="0.8" />
          <ellipse cx="43.5" cy="38" rx="3" ry="1.5" fill="#ff9ec4" opacity="0.8" />
          <path d="M29 38 Q32 41 35 38" fill="none" stroke="#3b4d70" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case "kawaii:berry":
      return (
        <svg viewBox="0 0 64 64" className="w-[76%] h-[76%]">
          <path d="M22 18 Q32 10 42 18 Q36 22 32 20 Q28 22 22 18 Z" fill="#4ade80" stroke="#2d3b2d" strokeWidth="2.2" />
          <path
            d="M17 24 C17 17 47 17 47 24 C47 38 39 53 32 53 C25 53 17 38 17 24 Z"
            fill="#ff4d7d"
            stroke="#4a162b"
            strokeWidth="2.5"
          />
          <circle cx="26" cy="33" r="2.3" fill="#4a162b" />
          <circle cx="38" cy="33" r="2.3" fill="#4a162b" />
          <circle cx="26.7" cy="32.2" r="0.8" fill="#fff" />
          <circle cx="38.7" cy="32.2" r="0.8" fill="#fff" />
          <path d="M29.5 38 Q32 40.5 34.5 38" fill="none" stroke="#4a162b" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "kawaii:moon":
      return (
        <svg viewBox="0 0 64 64" className="w-[76%] h-[76%]">
          <path
            d="M42 13 C27 13 15 24 15 38 C15 49 25 55 37 53 C44 52 49 48 52 42 C43 44 34 39 32 30 C30 23 35 16 42 13 Z"
            fill="#fde68a"
            stroke="#4c3563"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="36" r="2.2" fill="#4c3563" />
          <path d="M26 42 Q29 44.5 32 42" fill="none" stroke="#4c3563" strokeWidth="2" strokeLinecap="round" />
          <circle cx="46" cy="21" r="2.5" fill="#f472b6" />
        </svg>
      );
    case "kawaii:palette":
      return (
        <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
          <path
            d="M32 12 C18 12 10 22 10 34 C10 46 20 53 31 53 C36 53 39 50 38 46 C37 42 40 39 44 39 H48 C53 39 55 34 54 28 C51 18 43 12 32 12 Z"
            fill="#fff1d6"
            stroke="#4a2c3a"
            strokeWidth="2.5"
          />
          <circle cx="22" cy="27" r="4" fill="#ff4f93" />
          <circle cx="33" cy="21" r="4" fill="#facc15" />
          <circle cx="44" cy="26" r="4" fill="#38bdf8" />
          <circle cx="21" cy="39" r="4" fill="#a855f7" />
        </svg>
      );
    case "kawaii:crown":
      return (
        <svg viewBox="0 0 64 64" className="w-[78%] h-[78%]">
          <path
            d="M12 45 L16 21 L27 31 L32 16 L37 31 L48 21 L52 45 Z"
            fill="#ffd452"
            stroke="#593a1a"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <rect x="12" y="45" width="40" height="6" rx="3" fill="#ff70a6" stroke="#593a1a" strokeWidth="2.3" />
          <circle cx="32" cy="36" r="3" fill="#ff3b82" />
          <circle cx="16" cy="19" r="2.6" fill="#ff70a6" />
          <circle cx="32" cy="14" r="3" fill="#ff3b82" />
          <circle cx="48" cy="19" r="2.6" fill="#ff70a6" />
        </svg>
      );
    case "kawaii:sakura":
    default:
      return (
        <svg viewBox="0 0 64 64" className="w-[80%] h-[80%]">
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="32"
              cy="18"
              rx="8.5"
              ry="13"
              fill="#ff9ec4"
              stroke="#7a2448"
              strokeWidth="2.2"
              transform={`rotate(${deg} 32 32)`}
            />
          ))}
          <circle cx="32" cy="32" r="9.5" fill="#fff5f9" stroke="#7a2448" strokeWidth="2.2" />
          <circle cx="29" cy="31.5" r="1.7" fill="#7a2448" />
          <circle cx="35" cy="31.5" r="1.7" fill="#7a2448" />
          <path d="M30 35 Q32 37 34 35" fill="none" stroke="#7a2448" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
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
  const isUrl =
    typeof avatarUrl === "string" &&
    (avatarUrl.startsWith("http://") || avatarUrl.startsWith("https://"));

  let resolvedId = "";
  if (!isUrl && avatarUrl) {
    if (avatarUrl.startsWith("kawaii:")) {
      resolvedId = avatarUrl;
    } else if (LEGACY_MAP[avatarUrl.trim()]) {
      resolvedId = LEGACY_MAP[avatarUrl.trim()];
    }
  }
  if (!resolvedId) {
    resolvedId = KAWAII_AVATARS[hashName(safeName) % KAWAII_AVATARS.length].id;
  }

  const preset = KAWAII_AVATARS.find((a) => a.id === resolvedId) || KAWAII_AVATARS[0];

  const sizeClasses: Record<string, string> = {
    xs: "h-5 w-5 border border-pink-200/80",
    sm: "h-7 w-7 border border-pink-200",
    md: "h-11 w-11 border-2 border-white shadow-xs",
    lg: "h-14 w-14 border-2 border-white shadow-sm",
    xl: "h-24 w-24 border-4 border-white shadow-md",
  };

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-gradient-to-br ${preset.bg} overflow-hidden shrink-0 select-none ${sizeClasses[size]} ${className}`}
      aria-label={safeName}
    >
      {isUrl ? (
        <img src={avatarUrl!} alt={safeName} className="h-full w-full object-cover" />
      ) : (
        renderKawaiiSvg(preset.id)
      )}
    </span>
  );
}
