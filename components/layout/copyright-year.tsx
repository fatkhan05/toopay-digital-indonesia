import { cacheLife } from "next/cache"

// Cache Components treats `new Date()` as request data, so the year is cached for a day instead.
export async function CopyrightYear() {
  "use cache"
  cacheLife("days")
  return <>{new Date().getFullYear()}</>
}
