// TEMPORARY: fixed-window counters in process memory. They reset on restart and are not shared
// between server instances. Move to a shared store (e.g. Redis) before running more than one instance.

export type RateLimitResult = { ok: true; remaining: number } | { ok: false; retryAfterMs: number }

export type RateLimiter = {
  check(key: string): RateLimitResult
}

export function createRateLimiter({ limit, windowMs, now = Date.now }: { limit: number; windowMs: number; now?: () => number }): RateLimiter {
  const windows = new Map<string, { count: number; resetAt: number }>()

  function prune(at: number) {
    for (const [key, entry] of windows) if (at >= entry.resetAt) windows.delete(key)
  }

  return {
    check(key) {
      const at = now()
      if (windows.size > 10_000) prune(at)

      const entry = windows.get(key)
      if (!entry || at >= entry.resetAt) {
        windows.set(key, { count: 1, resetAt: at + windowMs })
        return { ok: true, remaining: limit - 1 }
      }
      if (entry.count >= limit) return { ok: false, retryAfterMs: entry.resetAt - at }
      entry.count += 1
      return { ok: true, remaining: limit - entry.count }
    },
  }
}

/**
 * Best-effort client identifier. x-forwarded-for is only trustworthy behind a proxy that overwrites it
 * (Vercel, Nginx with the right config); without one, every caller shares the "unknown" bucket.
 */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  return forwarded || request.headers.get("x-real-ip") || "unknown"
}

export function retryAfterText(retryAfterMs: number): string {
  const minutes = Math.max(1, Math.ceil(retryAfterMs / 60_000))
  return `Terlalu banyak percobaan. Coba lagi dalam ${minutes} menit.`
}
