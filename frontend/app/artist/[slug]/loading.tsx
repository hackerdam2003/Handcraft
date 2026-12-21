export default function ArtistPortfolioLoading() {
  return (
    <div className="space-y-5">
      <div className="sakura-card overflow-hidden rounded-3xl">
        <div className="h-28 sm:h-36 bg-gradient-to-r from-[#ffd6e7] via-[#ffe6f1] to-[#ede3ff] animate-pulse" />
        <div className="p-6 space-y-3">
          <div className="h-6 w-44 rounded-full wc-shimmer" />
          <div className="h-4 w-64 rounded-full wc-shimmer" />
          <div className="flex gap-4 pt-2">
            <div className="h-4 w-20 rounded-full wc-shimmer" />
            <div className="h-4 w-20 rounded-full wc-shimmer" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-56 rounded-2xl border border-[#f1e6ee] wc-shimmer" />
        ))}
      </div>
    </div>
  );
}
