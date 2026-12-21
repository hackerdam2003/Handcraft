export default function GlobalRouteLoading() {
  return (
    <div className="space-y-4 py-2">
      <div className="h-32 w-full rounded-3xl border border-[#f1e6ee] wc-shimmer" />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[1, 2, 3].map((n) => (
          <div key={n} className="h-44 rounded-2xl border border-[#f1e6ee] wc-shimmer" />
        ))}
      </div>
    </div>
  );
}
