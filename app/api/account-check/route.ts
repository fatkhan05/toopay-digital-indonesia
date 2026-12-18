import { getService } from "@/data/products"
import { invalid, json, rateLimited, readJson } from "@/lib/orders/http"
import { rateLimiters } from "@/lib/orders/server"
import { getProvider } from "@/lib/ppob/provider"
import { clientKey } from "@/lib/rate-limit"
import { accountCheckSchema } from "@/lib/validations"

/**
 * Shows whose account a top-up goes to before paying: the e-wallet holder or the game nickname.
 * Body: { kind: "ewallet", walletId, customerNo } or { kind: "game", gameId, userId, zoneId? }.
 * The order service checks the name again when the order is created, so this answer is never trusted later.
 */
export async function POST(request: Request) {
  const limit = rateLimiters.accountCheck.check(clientKey(request))
  if (!limit.ok) return rateLimited(limit)

  const read = await readJson(request)
  if (!read.ok) return read.response
  const parsed = accountCheckSchema.safeParse(read.body)
  if (!parsed.success) return invalid(parsed.error, "Data akun tidak valid.")
  if (parsed.data.kind === "game" && !getService("game")) return json({ error: "Produk ini tidak tersedia.", code: "product_unavailable" }, 404)

  try {
    const outcome = await getProvider().checkAccount(parsed.data)
    if (!outcome.ok) return json({ error: outcome.message, code: outcome.code }, outcome.code === "not_found" ? 404 : 503)
    return json({ account: { name: outcome.name, details: outcome.details } })
  } catch (error) {
    console.error("[api/account-check]", error)
    return json({ error: "Pengecekan akun gagal. Coba lagi sebentar lagi." }, 502)
  }
}
