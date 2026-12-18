import { NextResponse, type NextRequest } from "next/server"
import { getService } from "@/data/products"

// Answers 404 before rendering starts. With Cache Components a page sends its static shell first, so a
// notFound() inside the page arrives after a 200 status (a "soft 404"). Next's docs recommend checking
// the slug here instead. Keep this fast: it only reads the in-memory service list.

const NOT_FOUND_PATH = "/_tidak-ditemukan"

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (pathname.startsWith("/produk/")) {
    const slug = pathname.slice("/produk/".length).replace(/\/$/, "")
    // Unknown slugs and services hidden by a flag (Voucher Game in production) do not exist.
    if (!getService(slug)) return notFound(request)
  }

  // Development tools (the notification outbox) are never served by a production build.
  if (pathname.startsWith("/dev/") && process.env.NODE_ENV !== "development") return notFound(request)

  return NextResponse.next()
}

/** Renders the site's own not-found page, with the header and footer, under a real 404 status. */
function notFound(request: NextRequest) {
  return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url), { status: 404 })
}

export const config = {
  matcher: ["/produk/:path*", "/dev/:path*"],
}
