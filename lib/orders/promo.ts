import type { PromoRule } from "@/data/promos"
import { getService, type ServiceSlug } from "@/data/products"
import { formatDate, formatRupiah } from "@/lib/format"

// Promo rules, pure so they can be tested with a fixed clock. The order service supplies the context
// (what is being bought, how often the code was used) and calls this at apply time and again at confirm.

export type PromoErrorCode = "promo_not_found" | "promo_not_started" | "promo_expired" | "promo_min_transaction" | "promo_wrong_product" | "promo_quota"

export type PromoContext = {
  serviceSlug: ServiceSlug | undefined
  /** Product price; the discount never exceeds it. */
  price: number
  /** price + late fees + admin fee: what the minimum is measured against. */
  subtotal: number
  now: number
  /** Orders already holding this code (waiting for payment, processing or successful). */
  used: number
}

export type PromoCheck = { ok: true; rule: PromoRule; discount: number } | { ok: false; code: PromoErrorCode; message: string }

export function normalizePromoCode(code: string): string {
  return code.trim().toUpperCase()
}

export function findPromo(rules: PromoRule[], code: string): PromoRule | undefined {
  const wanted = normalizePromoCode(code)
  return rules.find((rule) => rule.code === wanted)
}

export function discountFor(rule: PromoRule, price: number): number {
  const raw = rule.discount.kind === "flat" ? rule.discount.amount : Math.min(Math.floor((price * rule.discount.basisPoints) / 10_000), rule.discount.max)
  return Math.max(0, Math.min(raw, price))
}

function serviceNames(services: ServiceSlug[]): string {
  const names = services.map((slug) => getService(slug)?.name ?? slug)
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} dan ${names.at(-1)}`
}

export function evaluatePromo(rule: PromoRule | undefined, context: PromoContext): PromoCheck {
  if (!rule || !rule.startsAt || !rule.endsAt) {
    return { ok: false, code: "promo_not_found", message: "Kode promo tidak dikenali. Periksa lagi penulisannya." }
  }
  if (context.now < Date.parse(rule.startsAt)) {
    return { ok: false, code: "promo_not_started", message: `Promo ini baru berlaku mulai ${formatDate(rule.startsAt)}.` }
  }
  if (context.now > Date.parse(rule.endsAt)) {
    return { ok: false, code: "promo_expired", message: `Promo ini sudah berakhir pada ${formatDate(rule.endsAt)}.` }
  }
  if (rule.services !== "all" && (!context.serviceSlug || !rule.services.includes(context.serviceSlug))) {
    return { ok: false, code: "promo_wrong_product", message: `Kode ini hanya berlaku untuk ${serviceNames(rule.services)}.` }
  }
  if (context.subtotal < rule.minTransaction) {
    return {
      ok: false,
      code: "promo_min_transaction",
      message: `Kode ini berlaku untuk transaksi minimal ${formatRupiah(rule.minTransaction)}. Transaksi ini ${formatRupiah(context.subtotal)}.`,
    }
  }
  if (context.used >= rule.quota) {
    return { ok: false, code: "promo_quota", message: "Kuota promo ini sudah habis." }
  }
  const discount = discountFor(rule, context.price)
  if (discount === 0) return { ok: false, code: "promo_wrong_product", message: "Kode ini tidak memberi potongan untuk produk ini." }
  return { ok: true, rule, discount }
}
