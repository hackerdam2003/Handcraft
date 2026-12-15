"use client";
import { useState } from "react";

function isVideoUrl(url: string) {
  return /\.(webm|mp4|mov)(\?|$)/i.test(url);
}

export default function ProductMediaGallery({ mediaUrls, title }: { mediaUrls: string[]; title: string }) {
  const list = Array.isArray(mediaUrls) && mediaUrls.length > 0 ? mediaUrls : [];
  const [activeIdx, setActiveIdx] = useState(0);
  const current = list[activeIdx] || "";

  return (
    <div className="space-y-3">
      <div className="store-card overflow-hidden rounded-3xl bg-white">
        {current ? (
          isVideoUrl(current) ? (
            <video src={current} controls playsInline className="aspect-square w-full bg-black object-contain" />
          ) : (
            <img src={current} alt={title} className="aspect-square w-full object-cover" />
          )
        ) : (
          <div className="aspect-square flex items-center justify-center bg-[#f8f2f7] text-xs font-bold text-[#8e8299]">
            No media
          </div>
        )}
      </div>

      {list.length > 1 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {list.map((url, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => setActiveIdx(idx)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 transition ${
                activeIdx === idx ? "border-[#ff3b82]" : "border-transparent opacity-75 hover:opacity-100"
              }`}
            >
              {isVideoUrl(url) ? (
                <div className="flex h-full w-full items-center justify-center bg-[#1b1421] text-[10px] font-extrabold text-white">
                  ▶ VIDEO
                </div>
              ) : (
                <img src={url} alt={`${title} view ${idx + 1}`} className="h-full w-full object-cover" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
