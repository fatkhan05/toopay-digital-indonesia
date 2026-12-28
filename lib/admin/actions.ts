"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { OrderError } from "@/lib/orders/service"
import { recordRefund, searchAdminOrders } from "./data"
import { ADMIN_HOME } from "./paths"
import type { AdminOrderRow } from "./view"

export type SearchState = { query: string; results?: AdminOrderRow[]; error?: string }
export type RefundState = { reference: string; error?: string }

const querySchema = z.string().trim().min(4, "Isi minimal 4 karakter.").max(40, "Terlalu panjang. Isi satu nomor saja.")
const referenceSchema = z.string().trim().min(3, "Isi nomor referensi transfernya.").max(100, "Nomor referensi maksimal 100 karakter.")

const text = (value: FormDataEntryValue | null) => (typeof value === "string" ? value : "")

/** A server action rather than a GET form: the query can be a phone number, which must not end up in a URL. */
export async function searchOrdersAction(_previous: SearchState, form: FormData): Promise<SearchState> {
  const query = text(form.get("query"))
  const parsed = querySchema.safeParse(query)
  if (!parsed.success) return { query, error: parsed.error.issues[0]?.message }
  return { query, results: await searchAdminOrders(parsed.data) }
}

export async function recordRefundAction(orderId: string, _previous: RefundState, form: FormData): Promise<RefundState> {
  const reference = text(form.get("reference"))
  const parsed = referenceSchema.safeParse(reference)
  if (!parsed.success) return { reference, error: parsed.error.issues[0]?.message }
  try {
    await recordRefund(orderId, parsed.data)
  } catch (error) {
    if (error instanceof OrderError) return { reference, error: error.message }
    throw error
  }
  revalidatePath(ADMIN_HOME, "layout")
  return { reference: "" }
}
