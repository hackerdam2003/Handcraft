import type { Metadata } from "next";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ProductMediaGallery from "@/components/ProductMediaGallery";
import ProductReviews from "@/components/ProductReviews";
import ProductActions from "./ProductActions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { data: product } = await supabase
    .from("products")
    .select("title, description, media_urls, seller_price, listing_mode")
    .eq("slug", (await params).slug)
    .single();

  if (!product) return { title: "Creation Not Found | WishCraft" };
  const label = product.listing_mode === "free_gift" ? "Free Gift" : `₹${product.seller_price}`;
  return {
    title: `${product.title} — ${label} | WishCraft`,
    description: product.description || "Handmade craft on WishCraft",
    openGraph: {
      title: `${product.title} — ${label}`,
      images: product.media_urls?.[0] ? [product.media_urls[0]] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { data: product } = await supabase
    .from("products")
    .select("*, sellers(id, store_name, store_slug, pickup_pincode, specialty)")
    .eq("slug", (await params).slug)
    .single();

  if (!product) {
    return (
      <div className="store-card rounded-3xl p-10 text-center space-y-2">
        <h1 className="text-base font-extrabold">Creation not found</h1>
        <Link href="/" className="sakura-btn inline-block rounded-full px-5 py-2 text-xs font-bold">
          Back to Store
        </Link>
      </div>
    );
  }

  const isGift = product.listing_mode === "free_gift" || Number(product.seller_price) === 0;
  const isShowcase = product.listing_mode === "showcase";

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6 items-start">
        <ProductMediaGallery mediaUrls={product.media_urls || []} title={product.title} />

        <div className="store-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div>
            <span className="text-[11px] font-extrabold accent-text">{product.category || "Handmade"}</span>
            <h1 className="mt-1 text-xl sm:text-2xl font-black text-[#1b1421]">{product.title}</h1>
            <div className="mt-2 text-2xl font-black text-[#1b1421]">
              {isGift ? "₹0" : isShowcase ? "Showcase Only" : `₹${product.seller_price}`}
              {isGift && <span className="ml-2 text-xs font-semibold text-[#6c6178]">+ Delivery & Handling</span>}
            </div>
          </div>

          {product.sellers && (
            <Link
              href={`/artist/${product.sellers.store_slug}`}
              className="flex items-center justify-between rounded-2xl border border-[#f1e6ee] bg-[#fcf9fb] px-4 py-3 hover:border-pink-300 transition"
            >
              <div>
                <div className="text-xs font-extrabold text-[#1b1421]">{product.sellers.store_name}</div>
                <div className="text-[11px] text-[#6c6178]">{product.sellers.specialty || "Verified Artist"}</div>
              </div>
              <span className="text-xs font-extrabold accent-text">View Portfolio →</span>
            </Link>
          )}

          <p className="text-sm leading-relaxed text-[#4a3e54]">{product.description}</p>

          <ProductActions
            productId={product.id}
            slug={product.slug}
            title={product.title}
            image={product.media_urls?.[0] || ""}
            artistName={product.sellers?.store_name || "Artist"}
            initialLikes={product.likes_count || 0}
            sellerPrice={Number(product.seller_price || 0)}
            pickupPincode={product.sellers?.pickup_pincode || "492001"}
            listingMode={product.listing_mode || (isGift ? "free_gift" : "paid")}
            stockQty={Number(product.stock_qty ?? 1)}
          />
        </div>
      </div>

      {/* Verified Buyer 1-Time Star Reviews Section */}
      <ProductReviews productId={product.id} slug={product.slug} />
    </div>
  );
}
