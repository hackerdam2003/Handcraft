import Link from "next/link";
import { supabase } from "@/lib/supabase";

export const revalidate = 30;

export default async function HomePage() {
  const { data: products } = await supabase
    .from("products")
    .select("id, slug, title, seller_price, listing_type, media_urls, sellers(store_name, store_slug)")
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  return (
    <div>
      <section className="mb-8 rounded-2xl border border-violet-900/50 bg-gradient-to-r from-violet-950/60 to-slate-900 p-6">
        <h1 className="text-2xl font-bold text-white md:text-3xl">
          Authentic Handmade &amp; Anime Craft Marketplace
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          Every listing is captured via live camera and verified by our team. Shop direct or bid on rare 1-piece crafts.
        </p>
      </section>

      {!products || products.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-400">
          No approved products yet. Sellers can upload live craft listings from Seller Studio!
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {products.map((item: any) => {
            const cover = item.media_urls?.[0] || "";
            return (
              <Link
                key={item.id}
                href={`/product/${item.slug}`}
                className="group overflow-hidden rounded-xl border border-slate-800 bg-slate-900 transition hover:border-violet-500"
              >
                <div className="relative aspect-square w-full bg-slate-950">
                  {cover ? (
                    <img
                      src={cover}
                      alt={item.title}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-xs text-slate-500">
                      No Preview
                    </div>
                  )}
                  <span
                    className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      item.listing_type === "auction"
                        ? "bg-amber-500 text-slate-950"
                        : "bg-violet-600 text-white"
                    }`}
                  >
                    {item.listing_type === "auction" ? "Live Auction" : "Buy Now"}
                  </span>
                </div>
                <div className="p-3">
                  <h2 className="truncate text-sm font-semibold text-white">{item.title}</h2>
                  <p className="mt-0.5 truncate text-xs text-slate-400">
                    by {item.sellers?.store_name || "Verified Artisan"}
                  </p>
                  <p className="mt-2 text-base font-bold text-violet-400">₹{item.seller_price}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
