import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin/",
        "/providers/dashboard/",
        "/api/",
      ],
    },
    sitemap: "https://rate-it-three.vercel.app/sitemap.xml",
    host: "https://rate-it-three.vercel.app",
  };
}