import { z } from "zod"
import { PAYMENT_METHOD_IDS } from "@/data/payment-methods"
import {
  BILL_RULES,
  MESSAGES,
  ORDER_SUFFIX_PATTERN,
  PROMO_CODE_PATTERN,
  billTargetError,
  customerNumberMessages,
  digitsOnly,
  gameAccountErrors,
} from "@/lib/bill-rules"
import { OPERATORS, checkPhone, type OperatorId } from "@/lib/operators"
import { GAMES, getGame, type GameId } from "@/lib/ppob/catalog"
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

export { BILL_RULES }

export function customerNumberSchema(type: BillType) {
  const rule = BILL_RULES[type]
  const messages = customerNumberMessages(type)
  return z
    .string()
    .transform(digitsOnly)
    .pipe(
      z
        .string()
        .min(1, messages.empty)
        .refine((value) => value.length >= rule.min && value.length <= rule.max, { message: messages.length })
    )
}

export const billTypeSchema = z.enum(["pln-prabayar", "pln-pascabayar", "bpjs", "pdam", "internet"])

export const inquiryRequestSchema = z
  .object({ type: billTypeSchema, customerNo: z.string(), billerId: z.string().optional(), months: z.number().optional() })
  .transform((input, ctx) => {
    const parsed = customerNumberSchema(input.type).safeParse(input.customerNo)
    if (!parsed.success) {
      for (const issue of parsed.error.issues) ctx.addIssue({ code: "custom", message: issue.message, path: ["customerNo"] })
      return z.NEVER
    }
    const target = billTargetError(input.type, input.billerId, input.months)
    if (target) {
      ctx.addIssue({ code: "custom", message: target.message, path: [target.field] })
      return z.NEVER
    }
    const months = input.type === "bpjs" ? (input.months ?? 1) : undefined
    return { type: input.type, customerNo: parsed.data, billerId: input.billerId, months }
  })

const operatorIds = OPERATORS.map((operator) => operator.id) as [OperatorId, ...OperatorId[]]
const walletIds = WALLETS.map((wallet) => wallet.id) as [WalletId, ...WalletId[]]
const gameIds = GAMES.map((game) => game.id) as [GameId, ...GameId[]]

export const productQuerySchema = z.object({
  category: z.enum(["pulsa", "data", "pln", "ewallet", "game"]),
  operator: z.enum(operatorIds).optional(),
  wallet: z.enum(walletIds).optional(),
  game: z.enum(gameIds).optional(),
})

/** User ID and zone for one game. Spaces are dropped; a select-type zone (server) is kept as is. */
export function gameAccountSchema(gameId: GameId) {
  const game = getGame(gameId)!
  return z
    .object({ userId: z.string(), zoneId: z.string().optional() })
    .transform((input, ctx) => {
      const userId = digitsOrRaw(input.userId)
      const zoneId = game.zone?.kind === "number" ? digitsOrRaw(input.zoneId ?? "") : input.zoneId?.trim()
      const errors = gameAccountErrors(game, userId, zoneId || undefined)
      for (const field of ["userId", "zoneId"] as const) {
        const message = errors[field]
        if (message) ctx.addIssue({ code: "custom", message, path: [field] })
      }
      if (errors.userId || errors.zoneId) return z.NEVER
      return { userId, zoneId: zoneId || undefined }
    })
}

/** Removes spaces and dashes people paste, but keeps letters so "12a" is reported instead of silently fixed. */
function digitsOrRaw(value: string): string {
  return value.replace(/[\s-]/g, "")
}

export const accountCheckSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("ewallet"), walletId: z.enum(walletIds), customerNo: phoneSchema }),
  z
    .object({ kind: z.literal("game"), gameId: z.enum(gameIds), userId: z.string(), zoneId: z.string().optional() })
    .transform((input, ctx) => {
      const parsed = gameAccountSchema(input.gameId).safeParse(input)
      if (!parsed.success) {
        for (const issue of parsed.error.issues) ctx.addIssue({ code: "custom", message: issue.message, path: issue.path })
        return z.NEVER
      }
      return { kind: "game" as const, gameId: input.gameId, ...parsed.data }
    }),
])

export const newsletterSchema = z.object({
  email: z.email(MESSAGES.email),
})

// Orders. The client sends only what the buyer chose: prices are always computed on the server.

export const orderIdSchema = z.string().trim().toLowerCase().pipe(z.uuid(MESSAGES.orderId))

export const createOrderSchema = z.object({
  sku: z.string().trim().min(1).max(64).regex(/^[a-z0-9-]+$/, "Produk tidak dikenali."),
  customerNo: z.string().trim().min(1, "Masukkan nomor tujuan.").max(32, "Nomor tujuan terlalu panjang."),
  /** Game zone or server. Checked against the game's own rule when the order is resolved. */
  zoneId: z.string().trim().max(16).regex(/^[a-z0-9-]*$/, "Zone ID tidak valid.").optional(),
})

/** Empty means "not given"; anything typed must be a valid phone number. */
const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))
  .pipe(phoneSchema.optional())

/** Empty means "not given". */
const optionalEmailSchema = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value.toLowerCase() : undefined))
  .pipe(z.email(MESSAGES.email).max(254).optional())

export const confirmOrderSchema = z.object({
  paymentMethod: z.enum(PAYMENT_METHOD_IDS, MESSAGES.paymentMethod),
  /** The total the buyer saw. Only compared with the server price, never charged. */
  shownTotal: z.number().int().nonnegative(),
  idempotencyKey: z.uuid(),
  /** WhatsApp number for the receipt; also lets cek-status find the order by phone. */
  contactPhone: optionalPhoneSchema,
  contactEmail: optionalEmailSchema,
})

export const promoCodeSchema = z.object({
  code: z.string().trim().toUpperCase().regex(PROMO_CODE_PATTERN, MESSAGES.promoCode),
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
    .regex(ORDER_SUFFIX_PATTERN, MESSAGES.orderSuffix),
})

export const lookupSchema = z.discriminatedUnion("mode", [lookupByIdSchema, lookupByPhoneSchema])

export const simulatePaymentSchema = z.object({
  outcome: z.enum(["berhasil", "gagal", "kedaluwarsa"]),
})

/** The checkout form's own fields. The page adds shownTotal and the idempotency key before sending. */
export const checkoutFormSchema = confirmOrderSchema.pick({ paymentMethod: true, contactPhone: true, contactEmail: true })
