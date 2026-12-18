import { z } from "zod"
import { PAYMENT_METHOD_IDS } from "@/data/payment-methods"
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

// Orders. The client sends only what the buyer chose: prices are always computed on the server.

export const orderIdSchema = z.string().trim().toLowerCase().pipe(z.uuid("Nomor pesanan belum lengkap. Salin dari halaman pembayaran atau struk."))

export const createOrderSchema = z.object({
  sku: z.string().trim().min(1).max(64).regex(/^[a-z0-9-]+$/, "Produk tidak dikenali."),
  customerNo: z.string().trim().min(1, "Masukkan nomor tujuan.").max(32, "Nomor tujuan terlalu panjang."),
})

/** Empty means "not given"; anything typed must be a valid phone number. */
const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))
  .pipe(phoneSchema.optional())

export const confirmOrderSchema = z.object({
  paymentMethod: z.enum(PAYMENT_METHOD_IDS, "Pilih metode pembayaran."),
  /** The total the buyer saw. Only compared with the server price, never charged. */
  shownTotal: z.number().int().nonnegative(),
  idempotencyKey: z.uuid(),
  contactPhone: optionalPhoneSchema,
})

export const lookupByIdSchema = z.object({
  mode: z.literal("id"),
  orderId: orderIdSchema,
})

export const lookupByPhoneSchema = z.object({
  mode: z.literal("phone"),
  phone: phoneSchema,
  suffix: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[0-9a-f]{4}$/, "Isi 4 karakter terakhir nomor pesanan, contoh: 3f9a."),
})

export const lookupSchema = z.discriminatedUnion("mode", [lookupByIdSchema, lookupByPhoneSchema])

export const simulatePaymentSchema = z.object({
  outcome: z.enum(["berhasil", "gagal", "kedaluwarsa"]),
})

/** The checkout form's own fields. The page adds shownTotal and the idempotency key before sending. */
export const checkoutFormSchema = confirmOrderSchema.pick({ paymentMethod: true, contactPhone: true })
