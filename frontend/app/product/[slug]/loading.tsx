export default function ProductDetailLoading() {
  return (
    <div className="grid md:grid-cols-2 gap-6 items-start">
      <div className="aspect-square rounded-3xl border border-[#f1e6ee] wc-shimmer" />
      <div className="store-card rounded-3xl p-6 space-y-4">
        <div className="h-4 w-28 rounded-full wc-shimmer" />
        <div className="h-7 w-56 rounded-full wc-shimmer" />
        <div className="h-8 w-24 rounded-full wc-shimmer" />
        <div className="h-16 w-full rounded-2xl wc-shimmer" />
        <div className="h-12 w-full rounded-full wc-shimmer" />
      </div>
    </div>
  );
}
