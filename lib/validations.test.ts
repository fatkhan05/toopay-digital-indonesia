import { describe, expect, it } from "vitest"
import {
  accountCheckSchema,
  confirmOrderSchema,
  createOrderSchema,
  customerNumberSchema,
  gameAccountSchema,
  inquiryRequestSchema,
  lookupSchema,
  orderIdSchema,
  promoCodeSchema,
  simulatePaymentSchema,
} from "./validations"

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
    expect(confirmOrderSchema.parse(base)).toEqual({ ...base, contactPhone: undefined, contactEmail: undefined })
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

describe("inquiryRequestSchema", () => {
  it("requires a known PDAM region", () => {
    expect(inquiryRequestSchema.safeParse({ type: "pdam", customerNo: "12345678" }).error?.issues[0]).toMatchObject({
      message: "Pilih wilayah PDAM dulu.",
      path: ["billerId"],
    })
    expect(inquiryRequestSchema.safeParse({ type: "pdam", customerNo: "12345678", billerId: "kota-atlantis" }).success).toBe(false)
    expect(inquiryRequestSchema.parse({ type: "pdam", customerNo: "1234 5678", billerId: "kota-bandung" })).toEqual({
      type: "pdam",
      customerNo: "12345678",
      billerId: "kota-bandung",
      months: undefined,
    })
  })

  it("requires an internet provider", () => {
    expect(inquiryRequestSchema.safeParse({ type: "internet", customerNo: "12345678" }).error?.issues[0]?.message).toBe("Pilih provider internet dulu.")
  })

  it("defaults BPJS to one month and accepts up to twelve", () => {
    const va = "8888801234567890"
    expect(inquiryRequestSchema.parse({ type: "bpjs", customerNo: va }).months).toBe(1)
    expect(inquiryRequestSchema.parse({ type: "bpjs", customerNo: va, months: 12 }).months).toBe(12)
    expect(inquiryRequestSchema.safeParse({ type: "bpjs", customerNo: va, months: 13 }).success).toBe(false)
    expect(inquiryRequestSchema.safeParse({ type: "bpjs", customerNo: va, months: 1.5 }).success).toBe(false)
  })

  it("rejects options that do not belong to the bill type", () => {
    expect(inquiryRequestSchema.safeParse({ type: "pln-pascabayar", customerNo: "123456789012", months: 2 }).success).toBe(false)
    expect(inquiryRequestSchema.safeParse({ type: "bpjs", customerNo: "8888801234567890", billerId: "indihome" }).success).toBe(false)
  })

  it("checks the number length per bill type", () => {
    expect(inquiryRequestSchema.safeParse({ type: "pln-pascabayar", customerNo: "12345678901" }).error?.issues[0]?.message).toBe(
      "ID pelanggan PLN terdiri dari 12 digit. Periksa lagi angkanya."
    )
    expect(inquiryRequestSchema.safeParse({ type: "bpjs", customerNo: "123456789012345" }).success).toBe(false)
  })
})

describe("accountCheckSchema", () => {
  it("normalises the e-wallet phone number", () => {
    expect(accountCheckSchema.parse({ kind: "ewallet", walletId: "dana", customerNo: "+62 812 3456 7890" })).toEqual({
      kind: "ewallet",
      walletId: "dana",
      customerNo: "081234567890",
    })
    expect(accountCheckSchema.safeParse({ kind: "ewallet", walletId: "paypal", customerNo: "081234567890" }).success).toBe(false)
  })

  it("applies the rules of the chosen game", () => {
    expect(accountCheckSchema.parse({ kind: "game", gameId: "mlbb", userId: "1234 5678", zoneId: "1234" })).toEqual({
      kind: "game",
      gameId: "mlbb",
      userId: "12345678",
      zoneId: "1234",
    })
    expect(accountCheckSchema.safeParse({ kind: "game", gameId: "freefire", userId: "12345678", zoneId: "1234" }).success).toBe(false)
    expect(accountCheckSchema.safeParse({ kind: "game", gameId: "genshin", userId: "812345678", zoneId: "mars" }).error?.issues[0]?.message).toBe(
      "Pilih server dari daftar."
    )
  })
})

describe("gameAccountSchema", () => {
  it("names the field and its length in the message", () => {
    expect(gameAccountSchema("mlbb").safeParse({ userId: "123", zoneId: "1234" }).error?.issues[0]?.message).toBe(
      "User ID Mobile Legends terdiri dari 6 sampai 12 digit."
    )
    expect(gameAccountSchema("mlbb").safeParse({ userId: "12a456", zoneId: "1234" }).error?.issues[0]?.message).toBe("User ID hanya berisi angka.")
    expect(gameAccountSchema("genshin").safeParse({ userId: "812345678" }).error?.issues[0]?.message).toBe("Pilih server.")
  })
})

describe("promoCodeSchema", () => {
  it("upper-cases and trims the code", () => {
    expect(promoCodeSchema.parse({ code: " uji10rb " })).toEqual({ code: "UJI10RB" })
  })

  it("rejects codes with spaces or symbols", () => {
    expect(promoCodeSchema.safeParse({ code: "UJI 10" }).success).toBe(false)
    expect(promoCodeSchema.safeParse({ code: "<script>" }).success).toBe(false)
  })
})

describe("confirmOrderSchema contact email", () => {
  const base = { paymentMethod: "qris", shownTotal: 10_700, idempotencyKey: KEY }
  it("treats an empty email as not given and lower-cases a real one", () => {
    expect(confirmOrderSchema.parse({ ...base, contactEmail: "" }).contactEmail).toBeUndefined()
    expect(confirmOrderSchema.parse({ ...base, contactEmail: " Nama@Contoh.ID " }).contactEmail).toBe("nama@contoh.id")
    expect(confirmOrderSchema.safeParse({ ...base, contactEmail: "nama@" }).success).toBe(false)
  })
})

describe("createOrderSchema zone", () => {
  it("accepts a game zone or server", () => {
    expect(createOrderSchema.parse({ sku: "game-mlbb-86", customerNo: "12345678", zoneId: "1234" }).zoneId).toBe("1234")
    expect(createOrderSchema.parse({ sku: "game-genshin-60", customerNo: "812345678", zoneId: "tw-hk-mo" }).zoneId).toBe("tw-hk-mo")
    expect(createOrderSchema.safeParse({ sku: "game-mlbb-86", customerNo: "12345678", zoneId: "<1234>" }).success).toBe(false)
  })
})
