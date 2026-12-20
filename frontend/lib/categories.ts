export const CRAFT_CATEGORIES = [
  "All",
  "Drawing & Painting",
  "Anime & Gacha",
  "Free Gift Drops",
  "Keychains & Resin",
  "Clay & Miniatures",
  "Plushies & Crochet",
  "Cosplay & Props",
  "Prints & Art",
  "Showcase Only",
] as const;

export const UPLOAD_CATEGORIES = [
  "Drawing & Painting",
  "Anime & Gacha",
  "Keychains & Resin",
  "Clay & Miniatures",
  "Plushies & Crochet",
  "Cosplay & Props",
  "Prints & Art",
] as const;

export const PRESET_AVATARS = [
  "kawaii:sakura",
  "kawaii:kitty",
  "kawaii:bunny",
  "kawaii:star",
  "kawaii:ghost",
  "kawaii:fox",
  "kawaii:panda",
  "kawaii:cloud",
  "kawaii:berry",
  "kawaii:moon",
  "kawaii:palette",
  "kawaii:crown",
];

export const THEME_PRESETS = [
  { id: "sakura", name: "Sakura Pink", accent: "#ff4f93", accent2: "#ff85b3", orb1: "#ffb3d1", orb2: "#d8b4fe", bg: "#fff5f9" },
  { id: "lavender", name: "Starlight Lavender", accent: "#8b5cf6", accent2: "#c084fc", orb1: "#ddd6fe", orb2: "#fbcfe8", bg: "#f8f5ff" },
  { id: "peach", name: "Peach Blossom", accent: "#fb7185", accent2: "#fdba74", orb1: "#fed7aa", orb2: "#fecdd3", bg: "#fff7f3" },
  { id: "sky", name: "Celestial Sky", accent: "#3b82f6", accent2: "#38bdf8", orb1: "#bae6fd", orb2: "#e9d5ff", bg: "#f4f9ff" },
  { id: "berry", name: "Rose Velvet", accent: "#e11d48", accent2: "#f472b6", orb1: "#fda4af", orb2: "#f5d0fe", bg: "#fff3f6" },
] as const;
