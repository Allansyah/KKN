import type { MetadataRoute } from "next"

/** Dashboard, mode survei, login, dan API tidak untuk diindeks mesin pencari. */
export default function robots(): MetadataRoute.Robots {
  const base = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "")
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/survei", "/login", "/api/"] },
    sitemap: `${base}/sitemap.xml`,
  }
}
