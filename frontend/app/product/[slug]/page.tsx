import type { Metadata } from "next";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ProductActions from "./ProductActions";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { data: product } = await supabase
    .from("products")
    .select("title, description, media_urls, seller_price")
    .eq("slug", (await params).slug)
    .single();

  if (!product) return { title: "Product Not Found" };

  return {
    title: `${product.title} — ₹${product.seller_price} | WishCraft`,
    description: product.description || product.title,
    openGraph: {
      title: `${product.title} — ₹${product.seller_price}`,
      description: product.description || "Handmade craft on WishCraft",
      images: product.media_urls?.[0] ? [product.media_urls[0]] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { data: product } = await supabase
    .from("products")
    .select("*, sellers(id, store_name, store_slug, pickup_pincode)")
    .eq("slug", (await params).slug)
    .eq("status", "approved")
    .single();

  if (!product) {
    return <div className="p-8 text-center text-slate-400">Product not found or pending approval.</div>;
  }

  const { count: likeCount } = await supabase
    .from("product_likes")
    .select("*", { count: "exact", head: true })
    .eq("product_id", product.id);

  // Google Images & Shopping Product Schema (JSON-LD)
  const jsonLd = {
    "@context": "https://schema.org/",
    "@type": "Product",
    name: product.title,
    image: product.media_urls || [],
    description: product.description || product.title,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: product.seller_price,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="space-y-3">
        {(product.media_urls || []).map((url: string, idx: number) =>
          url.endsWith(".webm") || url.endsWith(".mp4") ? (
            <video key={idx} src={url} controls className="w-full rounded-xl border border-slate-800" />
          ) : (
            <img
              key={idx}
              src={url}
              alt={`${product.title} handmade craft photo ${idx + 1}`}
              width={800}
              height={800}
              className="w-full rounded-xl border border-slate-800 object-cover"
            />
          )
        )}
      </div>

      <div className="space-y-4">
        <span className="inline-block rounded-full bg-violet-600/20 px-3 py-1 text-xs font-semibold text-violet-300">
          {product.listing_type === "auction" ? "Limited Live Auction" : "Direct Buy"}
        </span>
        <h1 className="text-2xl font-bold text-white">{product.title}</h1>
        <p className="text-3xl font-bold text-violet-400">₹{product.seller_price}</p>
        <p className="text-sm leading-relaxed text-slate-300">{product.description}</p>

        {product.sellers && (
          <Link
            href={`/store/${product.sellers.store_slug}`}
            className="block rounded-xl border border-slate-800 bg-slate-900 p-3 hover:border-violet-500"
          >
            <p className="text-xs text-slate-400">Verified Seller Store</p>
            <p className="font-semibold text-white">{product.sellers.store_name} →</p>
          </Link>
        )}

        <ProductActions
          productId={product.id}
          title={product.title}
          initialLikes={likeCount || 0}
          sellerPrice={Number(product.seller_price)}
          weightGrams={product.weight_grams}
          pickupPincode={product.sellers?.pickup_pincode || "492001"}
          listingType={product.listing_type}
        />
      </div>
    </div>
  );
}
