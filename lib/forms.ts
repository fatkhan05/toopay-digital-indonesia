import { z } from "zod/mini"
import { PAYMENT_METHOD_IDS } from "@/data/payment-methods"
import { BILL_RULES, MESSAGES, ORDER_SUFFIX_PATTERN, customerNumberMessages, digitsOnly } from "@/lib/bill-rules"
import { checkPhone } from "@/lib/operators"
import type { BillType } from "@/lib/ppob/types"

// Client-side mirrors of lib/validations.ts, built on zod/mini to keep form code small on the homepage.
// They give early feedback only: every API route re-validates with the full schemas.
// lib/forms.test.ts checks that both sides accept the same input and show the same messages.

const phone = z.pipe(
  z.string(),
  z.transform((value, ctx) => {
    const { error, normalized } = checkPhone(value.trim())
    if (error) {
      ctx.issues.push({ code: "custom", message: error, input: value })
      return z.NEVER
    }
    return normalized
  })
)

/** Empty means "not given"; anything typed must be a valid phone number. */
const optionalPhone = z.pipe(
  z.optional(z.string()),
  z.transform((value, ctx) => {
    const trimmed = value?.trim()
    if (!trimmed) return undefined
    const { error, normalized } = checkPhone(trimmed)
    if (error) {
      ctx.issues.push({ code: "custom", message: error, input: value })
      return z.NEVER
    }
    return normalized
  })
)

export function customerNumberForm(type: BillType) {
  const rule = BILL_RULES[type]
  const messages = customerNumberMessages(type)
  return z.object({
    customerNo: z.pipe(
      z.pipe(z.string(), z.transform(digitsOnly)),
      z.string().check(
        z.minLength(1, messages.empty),
        z.refine((value) => value.length >= rule.min && value.length <= rule.max, { message: messages.length })
      )
    ),
  })
}

export const newsletterForm = z.object({
  email: z.email(MESSAGES.email),
})

export const checkoutForm = z.object({
  paymentMethod: z.enum(PAYMENT_METHOD_IDS, MESSAGES.paymentMethod),
  contactPhone: optionalPhone,
})

export const lookupByIdForm = z.object({
  orderId: z.pipe(z.string().check(z.trim(), z.toLowerCase()), z.uuid(MESSAGES.orderId)),
})

export const lookupByPhoneForm = z.object({
  phone,
  suffix: z.string().check(z.trim(), z.toLowerCase(), z.regex(ORDER_SUFFIX_PATTERN, MESSAGES.orderSuffix)),
})
