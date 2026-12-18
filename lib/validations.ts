import { z } from "zod"
import { OPERATORS, checkPhone, type OperatorId } from "@/lib/operators"
import { WALLETS, type BillType, type WalletId } from "@/lib/ppob/types"

// Shared by client forms and API routes: the server always re-validates.

export const phoneSchema = z
  .string()
  .trim()
  .superRefine((value, ctx) => {
    const { error } = checkPhone(value)
    if (error) ctx.addIssue({ code: "custom", message: error })
  })
  .transform((value) => checkPhone(value).normalized)

const digitsOnly = (value: string) => value.replace(/\D/g, "")

export const BILL_RULES: Record<BillType, { label: string; fieldLabel: string; min: number; max: number; hint: string }> = {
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

export function customerNumberSchema(type: BillType) {
  const rule = BILL_RULES[type]
  const lengthText =
    rule.min === rule.max
      ? `${rule.min} digit`
      : `${rule.min} ${rule.max - rule.min === 1 ? "atau" : "sampai"} ${rule.max} digit`
  return z
    .string()
    .transform(digitsOnly)
    .pipe(
      z
        .string()
        .min(1, `Masukkan ${rule.fieldLabel.toLowerCase()}.`)
        .refine((value) => value.length >= rule.min && value.length <= rule.max, {
          message: `${rule.fieldLabel} terdiri dari ${lengthText}. Periksa lagi angkanya.`,
        })
    )
}

export const billTypeSchema = z.enum(["pln-prabayar", "pln-pascabayar", "bpjs", "pdam", "internet"])

export const inquiryRequestSchema = z
  .object({ type: billTypeSchema, customerNo: z.string() })
  .transform((input, ctx) => {
    const parsed = customerNumberSchema(input.type).safeParse(input.customerNo)
    if (!parsed.success) {
      for (const issue of parsed.error.issues) ctx.addIssue({ code: "custom", message: issue.message, path: ["customerNo"] })
      return z.NEVER
    }
    return { type: input.type, customerNo: parsed.data }
  })

const operatorIds = OPERATORS.map((operator) => operator.id) as [OperatorId, ...OperatorId[]]
const walletIds = WALLETS.map((wallet) => wallet.id) as [WalletId, ...WalletId[]]

export const productQuerySchema = z.object({
  category: z.enum(["pulsa", "data", "pln", "ewallet"]),
  operator: z.enum(operatorIds).optional(),
  wallet: z.enum(walletIds).optional(),
})

export const newsletterSchema = z.object({
  email: z.email("Format email belum benar. Contoh: nama@email.com"),
})

/** Selection passed from the widget to /checkout through the query string. */
export const checkoutSelectionSchema = z.object({
  sku: z.string().min(1).max(64).regex(/^[a-z0-9-]+$/),
  no: z.string().min(6).max(20).regex(/^\d+$/),
})
