import { describe, expect, it } from "vitest"
import { confirmOrderSchema, createOrderSchema, customerNumberSchema, lookupSchema, orderIdSchema, simulatePaymentSchema } from "./validations"

const ORDER_ID = "0b6f1d2e-7c1a-4e8b-9f3a-2d5c6b7a3f9a"
const KEY = "5f0c2a9e-1b2c-4d3e-8f4a-5b6c7d8e9f01"

describe("createOrderSchema", () => {
  it("accepts a sku and a customer number", () => {
    expect(createOrderSchema.parse({ sku: "pulsa-telkomsel-10000", customerNo: " 081234567890 " })).toEqual({
      sku: "pulsa-telkomsel-10000",
      customerNo: "081234567890",
    })
  })

  it("rejects malformed skus", () => {
    expect(createOrderSchema.safeParse({ sku: "../etc", customerNo: "0812" }).success).toBe(false)
    expect(createOrderSchema.safeParse({ sku: "PULSA", customerNo: "0812" }).success).toBe(false)
  })

  it("ignores any price the client tries to send", () => {
    const parsed = createOrderSchema.parse({ sku: "pln-50000", customerNo: "12345678890", total: 1 })
    expect(parsed).not.toHaveProperty("total")
  })
})

describe("confirmOrderSchema", () => {
  const base = { paymentMethod: "qris", shownTotal: 10_700, idempotencyKey: KEY }

  it("accepts a known payment method", () => {
    expect(confirmOrderSchema.parse(base)).toEqual({ ...base, contactPhone: undefined })
  })

  it("rejects unknown payment methods", () => {
    const result = confirmOrderSchema.safeParse({ ...base, paymentMethod: "bitcoin" })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe("Pilih metode pembayaran.")
  })

  it("requires a UUID idempotency key", () => {
    expect(confirmOrderSchema.safeParse({ ...base, idempotencyKey: "1" }).success).toBe(false)
  })

  it("treats an empty contact phone as not given and normalises a real one", () => {
    expect(confirmOrderSchema.parse({ ...base, contactPhone: "" }).contactPhone).toBeUndefined()
    expect(confirmOrderSchema.parse({ ...base, contactPhone: "+62 812-3456-7890" }).contactPhone).toBe("081234567890")
  })

  it("rejects an invalid contact phone", () => {
    expect(confirmOrderSchema.safeParse({ ...base, contactPhone: "12345" }).success).toBe(false)
  })
})

describe("orderIdSchema", () => {
  it("accepts a UUID in any case", () => {
    expect(orderIdSchema.parse(ORDER_ID.toUpperCase())).toBe(ORDER_ID)
  })

  it("rejects short or guessable ids", () => {
    expect(orderIdSchema.safeParse("12345").success).toBe(false)
    expect(orderIdSchema.safeParse("a3f9").success).toBe(false)
  })
})

describe("lookupSchema", () => {
  it("looks up by full order ID", () => {
    expect(lookupSchema.parse({ mode: "id", orderId: ` ${ORDER_ID} ` })).toEqual({ mode: "id", orderId: ORDER_ID })
  })

  it("looks up by phone plus the last four characters", () => {
    expect(lookupSchema.parse({ mode: "phone", phone: "0812-3456-7890", suffix: "A3F9" })).toEqual({
      mode: "phone",
      phone: "081234567890",
      suffix: "a3f9",
    })
  })

  it("rejects a suffix that is not four hex characters", () => {
    for (const suffix of ["a3f", "a3f9b", "zzzz"]) {
      expect(lookupSchema.safeParse({ mode: "phone", phone: "081234567890", suffix }).success).toBe(false)
    }
  })

  it("rejects an unknown mode", () => {
    expect(lookupSchema.safeParse({ mode: "email", email: "a@b.c" }).success).toBe(false)
  })
})

describe("customerNumberSchema", () => {
  it("strips spaces before checking the length", () => {
    expect(customerNumberSchema("pln-prabayar").parse("1234 5678 890")).toBe("12345678890")
  })

  it("explains the expected length", () => {
    const result = customerNumberSchema("bpjs").safeParse("123")
    expect(result.error?.issues[0]?.message).toBe("Nomor VA BPJS terdiri dari 16 digit. Periksa lagi angkanya.")
  })
})

describe("simulatePaymentSchema", () => {
  it("accepts only the three simulated outcomes", () => {
    expect(simulatePaymentSchema.safeParse({ outcome: "berhasil" }).success).toBe(true)
    expect(simulatePaymentSchema.safeParse({ outcome: "refund" }).success).toBe(false)
  })
})
