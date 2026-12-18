import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://handcraft.couldgameop.workers.dev";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/control-x9k7m2", "/control-x9k7m2/", "/checkout", "/orders", "/profile"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
