import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // legal pages carry noindex; blocking them here would hide that noindex from Google
        disallow: ["/api/"],
      },
    ],
    sitemap: "https://blueport.studio/sitemap.xml",
  };
}

