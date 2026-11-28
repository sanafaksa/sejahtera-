import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Crawling is fully open by site-owner request: all crawlers (search engines
// and AI crawlers) may index the public site. Only the admin area and internal
// API/invoice routes are disallowed. To restrict AI crawlers again, add a rule
// like `{ userAgent: [<bots>], disallow: "/" }`.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/ilv-studio", "/api/", "/invoice/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
