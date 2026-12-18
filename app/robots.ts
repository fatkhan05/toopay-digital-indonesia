import type { MetadataRoute } from "next"
import { site } from "@/data/site"
import { isProductionDeployment } from "@/lib/deployment"

export default function robots(): MetadataRoute.Robots {
  // Previews still show placeholders and mock prices: keep every crawler out.
  if (!isProductionDeployment()) return { rules: { userAgent: "*", disallow: "/" } }

  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/checkout", "/transaksi"] },
    sitemap: new URL("/sitemap.xml", site.url).toString(),
  }
}
