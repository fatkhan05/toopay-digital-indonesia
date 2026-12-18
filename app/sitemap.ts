import type { MetadataRoute } from "next"
import { site } from "@/data/site"
import { INDEXABLE_ROUTES } from "@/lib/routes"

export default function sitemap(): MetadataRoute.Sitemap {
  return INDEXABLE_ROUTES.map((route) => ({
    url: new URL(route.path, site.url).toString(),
    changeFrequency: "weekly",
    priority: route.priority,
  }))
}
