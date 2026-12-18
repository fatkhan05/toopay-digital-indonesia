import { BILLERS, BPJS_MAX_MONTHS, getBiller, type Game } from "@/lib/ppob/catalog"
import type { BillType } from "@/lib/ppob/types"

// Plain data with no zod import, so client panels can read labels without pulling a validator into their bundle.

export type BillRule = { label: string; fieldLabel: string; min: number; max: number; hint: string }

export const BILL_RULES: Record<BillType, BillRule> = {
  "pln-prabayar": {
    label: "Token PLN",
    fieldLabel: "Nomor meter / ID pelanggan",
    min: 11,
    max: 12,
    hint: "11 atau 12 digit, tertera di meteran atau struk token sebelumnya.",
  },
  "pln-pascabayar": {
    label: "PLN Pascabayar",
    fieldLabel: "ID pelanggan PLN",
    min: 12,
    max: 12,
    hint: "12 digit, tertera di lembar tagihan listrik.",
  },
  bpjs: {
    label: "BPJS Kesehatan",
    fieldLabel: "Nomor VA BPJS",
    min: 16,
    max: 16,
    hint: "16 digit nomor virtual account keluarga, di kartu atau aplikasi JKN.",
  },
  pdam: {
    label: "PDAM",
    fieldLabel: "Nomor pelanggan PDAM",
    min: 6,
    max: 20,
    hint: "Tertera di rekening air bulan lalu.",
  },
  internet: {
    label: "Internet & TV Kabel",
    fieldLabel: "Nomor pelanggan",
    min: 8,
    max: 16,
    hint: "Tertera di tagihan atau aplikasi penyedia internet Anda.",
  },
}

export const digitsOnly = (value: string) => value.replace(/\D/g, "")

export function customerNumberMessages(type: BillType) {
  const rule = BILL_RULES[type]
  const lengthText =
    rule.min === rule.max
      ? `${rule.min} digit`
      : `${rule.min} ${rule.max - rule.min === 1 ? "atau" : "sampai"} ${rule.max} digit`
  return {
    empty: `Masukkan ${rule.fieldLabel.toLowerCase()}.`,
    length: `${rule.fieldLabel} terdiri dari ${lengthText}. Periksa lagi angkanya.`,
  }
}

/** What the biller picker is called per bill type, and what to say when nothing is picked. */
export const BILLER_FIELDS: Partial<Record<BillType, { label: string; placeholder: string; required: string }>> = {
  pdam: { label: "Wilayah PDAM", placeholder: "Pilih wilayah", required: "Pilih wilayah PDAM dulu." },
  internet: { label: "Provider", placeholder: "Pilih provider", required: "Pilih provider internet dulu." },
}

/**
 * Biller and month checks for an inquiry, in plain code so the zod and zod/mini schemas share them.
 * Returns the message for the first problem, or null.
 */
export function billTargetError(type: BillType, billerId: string | undefined, months: number | undefined): { field: "billerId" | "months"; message: string } | null {
  const field = BILLER_FIELDS[type]
  if (BILLERS[type] && field && !getBiller(type, billerId)) return { field: "billerId", message: field.required }
  if (!BILLERS[type] && billerId) return { field: "billerId", message: "Jenis tagihan ini tidak memakai pilihan wilayah." }
  if (type === "bpjs" && months !== undefined && (!Number.isInteger(months) || months < 1 || months > BPJS_MAX_MONTHS)) {
    return { field: "months", message: MESSAGES.months }
  }
  if (type !== "bpjs" && months !== undefined) return { field: "months", message: "Jumlah bulan hanya untuk BPJS Kesehatan." }
  return null
}

/** Field errors for a game account, keyed like the form fields. */
export function gameAccountErrors(game: Game, userId: string, zoneId: string | undefined): { userId?: string; zoneId?: string } {
  const errors: { userId?: string; zoneId?: string } = {}
  const { label, min, max } = game.userId
  if (!userId) errors.userId = `Masukkan ${label}.`
  else if (!/^\d+$/.test(userId)) errors.userId = `${label} hanya berisi angka.`
  else if (userId.length < min || userId.length > max) errors.userId = `${label} ${game.name} terdiri dari ${min} sampai ${max} digit.`

  const zone = game.zone
  if (!zone) {
    if (zoneId) errors.zoneId = `${game.name} tidak memakai Zone ID.`
  } else if (!zoneId) {
    errors.zoneId = zone.kind === "select" ? `Pilih ${zone.label.toLowerCase()}.` : `Masukkan ${zone.label}.`
  } else if (zone.kind === "select") {
    if (!zone.options.some((option) => option.value === zoneId)) errors.zoneId = `Pilih ${zone.label.toLowerCase()} dari daftar.`
  } else if (!/^\d+$/.test(zoneId) || zoneId.length < zone.min || zoneId.length > zone.max) {
    errors.zoneId = `${zone.label} terdiri dari ${zone.min} sampai ${zone.max} digit.`
  }
  return errors
}

// Shared by the full schemas (lib/validations.ts) and the client mirrors (lib/forms.ts).
export const MESSAGES = {
  email: "Format email belum benar. Contoh: nama@email.com",
  orderId: "Nomor pesanan belum lengkap. Salin dari halaman pembayaran atau struk.",
  orderSuffix: "Isi 4 karakter terakhir nomor pesanan, contoh: 3f9a.",
  paymentMethod: "Pilih metode pembayaran.",
  months: `Pilih jumlah bulan, 1 sampai ${BPJS_MAX_MONTHS}.`,
  promoCode: "Kode promo berisi 3 sampai 20 huruf atau angka, tanpa spasi.",
} as const

export const PROMO_CODE_PATTERN = /^[A-Z0-9]{3,20}$/

export const ORDER_SUFFIX_PATTERN = /^[0-9a-f]{4}$/
