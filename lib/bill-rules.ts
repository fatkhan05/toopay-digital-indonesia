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

// Shared by the full schemas (lib/validations.ts) and the client mirrors (lib/forms.ts).
export const MESSAGES = {
  email: "Format email belum benar. Contoh: nama@email.com",
  orderId: "Nomor pesanan belum lengkap. Salin dari halaman pembayaran atau struk.",
  orderSuffix: "Isi 4 karakter terakhir nomor pesanan, contoh: 3f9a.",
  paymentMethod: "Pilih metode pembayaran.",
} as const

export const ORDER_SUFFIX_PATTERN = /^[0-9a-f]{4}$/
