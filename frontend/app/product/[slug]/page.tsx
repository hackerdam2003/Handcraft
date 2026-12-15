import type { Metadata } from "next";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ProductActions from "./ProductActions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { data: product } = await supabase
    .from("products")
    .select("title, description, media_urls, seller_price, listing_mode")
    .eq("slug", (await params).slug)
    .single();

  if (!product) return { title: "Creation Not Found | WishCraft" };

  const priceLabel =
    product.listing_mode === "free_gift"
      ? "Free Gift Drop"
      : product.listing_mode === "showcase"
      ? "Portfolio Showcase"
      : `₹${product.seller_price}`;

  return {
    title: `${product.title} — ${priceLabel} | WishCraft`,
    description: product.description || "Handmade anime & gacha fan-art craft on WishCraft",
    openGraph: {
      title: `${product.title} — ${priceLabel}`,
      description: product.description || "Handmade craft on WishCraft",
      images: product.media_urls?.[0] ? [product.media_urls[0]] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { data: product } = await supabase
    .from("products")
    .select("*, sellers(id, store_name, store_slug, pickup_pincode, avatar_url, specialty)")
    .eq("slug", (await params).slug)
    .single();

  if (!product) {
    return (
      <div className="sakura-card rounded-3xl p-10 text-center space-y-2">
        <div className="text-3xl">🌸</div>
        <h1 className="text-lg font-extrabold">Creation not found</h1>
        <Link href="/" className="sakura-btn inline-block rounded-full px-5 py-2 text-xs font-bold">
          Back to Drops
        </Link>
      </div>
    );
  }

  const isGift = product.listing_mode === "free_gift" || Number(product.seller_price) === 0;
  const isShowcase = product.listing_mode === "showcase";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    image: product.media_urls || [],
    description: product.description,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: isGift ? 0 : product.seller_price,
      availability: product.stock_qty > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="grid md:grid-cols-2 gap-8 items-start">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Media Gallery */}
      <div className="sakura-card overflow-hidden rounded-3xl bg-white">
        {product.media_urls?.[0] ? (
          <img
            src={product.media_urls[0]}
            alt={`${product.title} handmade craft`}
            className="aspect-square w-full object-cover"
          />
        ) : (
          <div className="aspect-square flex items-center justify-center text-5xl bg-pink-50">🌸</div>
        )}
      </div>

      {/* Details & Actions */}
      <div className="sakura-card rounded-3xl p-6 space-y-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-pink-100 px-3 py-0.5 text-[11px] font-extrabold text-pink-600">
              {product.category || "Anime & Gacha"}
            </span>
            {isGift && (
              <span className="rounded-full bg-purple-100 px-3 py-0.5 text-[11px] font-extrabold text-purple-700">
                🎁 Free Gift Drop
              </span>
            )}
            {isShowcase && (
              <span className="rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-extrabold text-amber-700">
                ✦ Portfolio Showcase
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold text-[#1e1326]">{product.title}</h1>
          <div className="text-2xl font-extrabold text-pink-600">
            {isGift ? "₹0" : isShowcase ? "Showcase Only" : `₹${product.seller_price}`}
            {isGift && <span className="ml-2 text-xs font-semibold text-[#6b5876]">(+ Delivery & Handling)</span>}
          </div>
        </div>

        {/* Artist Card */}
        {product.sellers && (
          <Link
            href={`/artist/${product.sellers.store_slug}`}
            className="flex items-center justify-between rounded-2xl border border-pink-100 bg-pink-50/50 p-3 hover:border-pink-300 transition"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-lg shadow-sm">
                {product.sellers.avatar_url || "🌸"}
              </span>
              <div>
                <div className="text-sm font-extrabold text-[#1e1326]">{product.sellers.store_name}</div>
                <div className="text-[11px] text-[#7c668a]">{product.sellers.specialty || "Verified Artist"}</div>
              </div>
            </div>
            <span className="text-xs font-bold text-pink-600">Portfolio →</span>
          </Link>
        )}

        <p className="text-sm leading-relaxed text-[#4d3b59]">{product.description}</p>

        <ProductActions
          productId={product.id}
          title={product.title}
          initialLikes={product.likes_count || 0}
          sellerPrice={Number(product.seller_price || 0)}
          pickupPincode={product.sellers?.pickup_pincode || "492001"}
          listingMode={product.listing_mode || (isGift ? "free_gift" : "paid")}
        />
      </div>
    </div>
  );
}
