import type { MetadataRoute } from "next";

// The public library is indexable; the private areas are not (ADR 0005).
export default function robots(): MetadataRoute.Robots {
  const origin = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/stories", "/account", "/admin", "/api", "/dev", "/library/*/pages/"],
    },
    sitemap: `${origin}/sitemap.xml`,
  };
}
