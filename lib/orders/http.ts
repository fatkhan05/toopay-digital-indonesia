import "server-only"

import type { z } from "zod"
import { retryAfterText, type RateLimitResult } from "@/lib/rate-limit"
import { OrderError } from "./service"
import { IllegalTransitionError } from "./status"
import { toOrderView } from "./view"

const NO_STORE = { "Cache-Control": "no-store" }

export function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: NO_STORE })
}

export async function readJson(request: Request): Promise<{ ok: true; body: unknown } | { ok: false; response: Response }> {
  try {
    return { ok: true, body: await request.json() }
  } catch {
    return { ok: false, response: json({ error: "Permintaan tidak bisa dibaca." }, 400) }
  }
}

export function invalid(error: z.ZodError, fallback: string): Response {
  return json({ error: error.issues[0]?.message ?? fallback, code: "invalid_input" }, 422)
}

export function rateLimited(result: Extract<RateLimitResult, { ok: false }>): Response {
  return Response.json(
    { error: retryAfterText(result.retryAfterMs), code: "rate_limited" },
    { status: 429, headers: { ...NO_STORE, "Retry-After": String(Math.ceil(result.retryAfterMs / 1000)) } }
  )
}

/** Maps domain errors to responses. Anything unexpected is logged and hidden behind a generic message. */
export function errorResponse(error: unknown, scope: string): Response {
  if (error instanceof OrderError) {
    return json(
      {
        error: error.message,
        code: error.code,
        order: error.order ? toOrderView(error.order) : undefined,
        priceChange: error.priceChange,
      },
      error.status
    )
  }
  if (error instanceof IllegalTransitionError) {
    return json({ error: "Status pesanan tidak bisa diubah ke tahap itu.", code: "illegal_transition", from: error.from, to: error.to }, 409)
  }
  console.error(`[${scope}]`, error)
  return json({ error: "Terjadi kendala di server. Coba lagi sebentar lagi.", code: "server_error" }, 502)
}
