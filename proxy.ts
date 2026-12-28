import { clerkMiddleware } from "@clerk/nextjs/server"
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server"
import { getService } from "@/data/products"
import { isClerkConfigured } from "@/lib/admin/access"
import { ADMIN_SIGN_IN } from "@/lib/admin/paths"

// Answers 404 before rendering starts. With Cache Components a page sends its static shell first, so a
// notFound() inside the page arrives after a 200 status (a "soft 404"). Next's docs recommend checking
// the slug here instead. Keep this fast: it only reads the in-memory service list.

const NOT_FOUND_PATH = "/_tidak-ditemukan"

// Clerk runs for /admin only, so buyers never wait for it. This redirect gives signed-out visitors a real
// 307 before anything renders; who may see admin data is decided in lib/admin/guard.ts.
const adminProxy = clerkMiddleware(
  async (auth, request) => {
    const { pathname } = request.nextUrl
    if (pathname === ADMIN_SIGN_IN || pathname.startsWith(`${ADMIN_SIGN_IN}/`)) return
    const { userId, redirectToSignIn } = await auth()
    if (!userId) return redirectToSignIn({ returnBackUrl: request.url })
  },
  { signInUrl: ADMIN_SIGN_IN }
)

export function proxy(request: NextRequest, event: NextFetchEvent) {
  const { pathname } = request.nextUrl

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (isClerkConfigured()) return adminProxy(request, event)
    // Without keys there is no way to sign in: development explains the setup, production has no admin.
    return process.env.NODE_ENV === "development" ? NextResponse.next() : notFound(request)
  }

  if (pathname.startsWith("/produk/")) {
    const slug = pathname.slice("/produk/".length).replace(/\/$/, "")
    // Unknown slugs and services hidden by a flag (Voucher Game in production) do not exist.
    if (!getService(slug)) return notFound(request)
  }

  // Development tools (the notification outbox) are never served by a production build.
  if (pathname.startsWith("/dev/") && process.env.NODE_ENV !== "development") return notFound(request)

  return NextResponse.next()
}

/** Renders app/not-found.tsx under a real 404 status. */
function notFound(request: NextRequest) {
  return NextResponse.rewrite(new URL(NOT_FOUND_PATH, request.url), { status: 404 })
}

export const config = {
  matcher: ["/produk/:path*", "/dev/:path*", "/admin/:path*"],
}
