import { getProvider } from "@/lib/ppob/provider"
import { inquiryRequestSchema } from "@/lib/validations"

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
    if (!outcome.ok) {
      const status = outcome.code === "not_found" ? 404 : 503
      return Response.json({ error: outcome.message, code: outcome.code }, { status })
    }
    return Response.json({ result: outcome.result })
  } catch (error) {
    console.error("[api/inquiry]", error)
    return Response.json({ error: "Pengecekan gagal. Coba lagi sebentar lagi." }, { status: 502 })
  }
}
