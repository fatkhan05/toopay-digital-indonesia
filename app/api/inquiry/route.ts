import { getProvider } from "@/lib/ppob/provider"
import type { InquiryErrorCode } from "@/lib/ppob/types"
import { inquiryRequestSchema } from "@/lib/validations"

const STATUS: Record<InquiryErrorCode, number> = {
  not_found: 404,
  unavailable: 503,
  // Not failures of the request: the bill simply has nothing to pay right now.
  already_paid: 409,
  not_issued: 409,
}

export async function POST(request: Request) {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: "Permintaan tidak bisa dibaca." }, { status: 400 })
  }

  const parsed = inquiryRequestSchema.safeParse(body)
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Nomor pelanggan tidak valid."
    return Response.json({ error: message }, { status: 422 })
  }

  try {
    const outcome = await getProvider().inquiry(parsed.data)
    if (!outcome.ok) return Response.json({ error: outcome.message, code: outcome.code }, { status: STATUS[outcome.code] })
    return Response.json({ result: outcome.result })
  } catch (error) {
    console.error("[api/inquiry]", error)
    return Response.json({ error: "Pengecekan gagal. Coba lagi sebentar lagi." }, { status: 502 })
  }
}
