import type { MetadataRoute } from "next";
import { supabase } from "@/lib/supabase";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://handcraft.couldgameop.workers.dev";
  const routes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${base}/artists`, lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/contact`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
  ];

  try {
    const [{ data: products }, { data: sellers }] = await Promise.all([
      supabase.from("products").select("slug, created_at").eq("status", "approved").limit(200),
      supabase.from("sellers").select("store_slug, created_at").eq("kyc_status", "approved").limit(200),
    ]);

    (products || []).forEach((p: any) => {
      if (p.slug) {
        routes.push({
          url: `${base}/product/${p.slug}`,
          lastModified: p.created_at ? new Date(p.created_at) : new Date(),
          changeFrequency: "weekly",
          priority: 0.9,
        });
      }
    });

    (sellers || []).forEach((s: any) => {
      if (s.store_slug) {
        routes.push({
          url: `${base}/artist/${s.store_slug}`,
          lastModified: s.created_at ? new Date(s.created_at) : new Date(),
          changeFrequency: "weekly",
          priority: 0.8,
        });
      }
    });
  } catch {
    // Return base routes if DB fetch fails at build time
  }

  return routes;
}
