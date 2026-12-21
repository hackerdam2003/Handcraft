"use client";

export default function SmoothMarquee({ artistNames = [] }: { artistNames?: string[] }) {
  const baseTags = [
    "✦ 100% Handmade Crafts & Original Art",
    "🌸 Live-Camera Verified Pieces",
    "🎁 Free Gift Drops by Indie Artists",
    "🎨 Drawings, Paintings & Anime Collectibles",
    "🚚 Tracked Pan-India Delivery",
    "💖 Support Real Independent Creators",
  ];

  const dynamicTags = artistNames
    .filter(Boolean)
    .slice(0, 6)
    .map((n) => `✦ Featured Artist: ${n}`);

  const items = [...baseTags, ...dynamicTags];

  return (
    <div className="wc-marquee-wrap pointer-events-none overflow-hidden rounded-full border border-pink-200/80 bg-gradient-to-r from-[#fff0f6] via-[#ffffff] to-[#f8f0ff] py-1.5 shadow-xs select-none">
      <div className="wc-marquee-track flex items-center gap-6 text-[11px] font-extrabold text-[#6b466a]">
        {[0, 1].map((dup) => (
          <div key={dup} className="flex items-center gap-6 pr-6">
            {items.map((text, idx) => (
              <span key={`${dup}-${idx}`} className="inline-flex items-center gap-2 whitespace-nowrap">
                <span>{text}</span>
                <span className="text-pink-300">•</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
