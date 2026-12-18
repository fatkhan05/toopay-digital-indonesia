import type { NextRequest } from "next/server"
import { getProvider } from "@/lib/ppob/provider"
import { productQuerySchema } from "@/lib/validations"

export async function GET(request: NextRequest) {
  const parsed = productQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams))
  if (!parsed.success) {
    return Response.json({ error: "Parameter produk tidak valid." }, { status: 400 })
  }

  const { category, operator, wallet } = parsed.data
  try {
    const provider = getProvider()
    const products = await provider.getProducts({ category, operatorId: operator, walletId: wallet })
    return Response.json({ products, isMock: provider.isMock })
  } catch (error) {
    console.error("[api/products]", error)
    return Response.json({ error: "Daftar produk belum bisa dimuat. Coba lagi sebentar lagi." }, { status: 502 })
  }
}
