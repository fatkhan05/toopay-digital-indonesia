import { errorResponse, invalid, json, rateLimited, readJson } from "@/lib/orders/http"
import { getOrderService, rateLimiters } from "@/lib/orders/server"
import { clientKey } from "@/lib/rate-limit"
import { lookupSchema } from "@/lib/validations"

/**
 * Cek status. Body: { mode: "id", orderId } or { mode: "phone", phone, suffix }.
 * Results are masked and never include the token or serial number.
 */
export async function POST(request: Request) {
  const byClient = rateLimiters.lookupByClient.check(clientKey(request))
  if (!byClient.ok) return rateLimited(byClient)

  const read = await readJson(request)
  if (!read.ok) return read.response
  const parsed = lookupSchema.safeParse(read.body)
  if (!parsed.success) return invalid(parsed.error, "Data pencarian tidak valid.")

  try {
    const service = getOrderService()
    if (parsed.data.mode === "id") {
      const summary = await service.lookupById(parsed.data.orderId)
      return json({ results: summary ? [summary] : [] })
    }

    const byPhone = rateLimiters.lookupByPhone.check(parsed.data.phone)
    if (!byPhone.ok) return rateLimited(byPhone)
    return json({ results: await service.lookupByPhone(parsed.data.phone, parsed.data.suffix) })
  } catch (error) {
    return errorResponse(error, "api/orders/lookup")
  }
}
