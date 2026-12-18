import { isDevelopment, site } from "@/data/site"
import { newsletterSchema } from "@/lib/validations"

// TODO(newsletter): connect an email service before setting site.newsletterEnabled to true.
// Until then this route only validates the address and stores nothing.
export async function POST(request: Request) {
  if (!site.newsletterEnabled && !isDevelopment) {
    return Response.json({ error: "Newsletter belum tersedia." }, { status: 404 })
  }

  const body: unknown = await request.json().catch(() => null)
  const parsed = newsletterSchema.safeParse(body)
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Email tidak valid." }, { status: 422 })
  }

  return Response.json({ stored: false })
}
