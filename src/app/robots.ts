import type { MetadataRoute } from "next";
import { ROBOTS_DISALLOW } from "@/lib/seo";
import { absoluteUrl, baseUrl } from "@/lib/site";
// robots.txt only guides crawlers. Private pages are protected by sign-in, not by this file.
export default function robots(): MetadataRoute.Robots { const b = baseUrl(); return { rules: [{ userAgent: "*", allow: "/", disallow: ROBOTS_DISALLOW }], ...(b ? { sitemap: absoluteUrl("/sitemap.xml", b), host: b } : {}) }; }
