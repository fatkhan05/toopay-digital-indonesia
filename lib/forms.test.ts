import { describe, expect, it } from "vitest"
import { checkoutForm, customerNumberForm, gameAccountForm, lookupByIdForm, lookupByPhoneForm, newsletterForm, promoForm } from "./forms"
import { GAMES } from "./ppob/catalog"
import {
  checkoutFormSchema,
  customerNumberSchema,
  gameAccountSchema,
  lookupByIdSchema,
  lookupByPhoneSchema,
  newsletterSchema,
  promoCodeSchema,
} from "./validations"
import type { BillType } from "./ppob/types"

// The client mirrors must agree with the server schemas: same verdict, same parsed value, same first message.

type Parser = { safeParse: (input: unknown) => { success: boolean; data?: unknown; error?: { issues: { message: string }[] } } }

function expectSameResult(client: Parser, server: Parser, input: unknown) {
  const a = client.safeParse(input)
  const b = server.safeParse(input)
  expect(a.success, JSON.stringify(input)).toBe(b.success)
  if (a.success) expect(a.data).toEqual(b.data)
  else expect(a.error?.issues[0]?.message).toBe(b.error?.issues[0]?.message)
}

describe("customerNumberForm", () => {
  const types: BillType[] = ["pln-prabayar", "pln-pascabayar", "bpjs", "pdam", "internet"]
  const inputs = ["", "abc", "123", "12345678901", "1234-5678-901", "123456789012", "1234567890123456", "123456789012345678901"]

  for (const type of types) {
    it(`matches the server schema for ${type}`, () => {
      const server = { safeParse: (input: unknown) => customerNumberSchema(type).safeParse((input as { customerNo: string }).customerNo) }
      for (const customerNo of inputs) {
        const a = customerNumberForm(type).safeParse({ customerNo })
        const b = server.safeParse({ customerNo })
        expect(a.success, `${type} ${customerNo}`).toBe(b.success)
        if (a.success && b.success) expect(a.data.customerNo).toBe(b.data)
        else expect(a.error?.issues[0]?.message).toBe(b.error?.issues[0]?.message)
      }
    })
  }
})

describe("newsletterForm", () => {
  it("matches the server schema", () => {
    for (const email of ["", "nama", "nama@", "nama@email.com"]) expectSameResult(newsletterForm, newsletterSchema, { email })
  })
})

describe("checkoutForm", () => {
  it("matches the server schema", () => {
    const inputs = [
      { paymentMethod: "qris" },
      { paymentMethod: "qris", contactPhone: "" },
      { paymentMethod: "qris", contactPhone: "   " },
      { paymentMethod: "qris", contactPhone: "+62 812-3456-7890" },
      { paymentMethod: "qris", contactPhone: "0812" },
      { paymentMethod: "qris", contactPhone: "0212345678" },
      { paymentMethod: "bitcoin" },
      { paymentMethod: "bca", contactEmail: "" },
      { paymentMethod: "bca", contactEmail: " Nama@Contoh.ID " },
      { paymentMethod: "bca", contactEmail: "nama@" },
      { paymentMethod: "bca", contactPhone: "081234567890", contactEmail: "nama@contoh.id" },
      {},
    ]
    for (const input of inputs) expectSameResult(checkoutForm, checkoutFormSchema, input)
  })
})

describe("promoForm", () => {
  it("matches the server schema", () => {
    for (const code of ["", "ab", " uji10rb ", "UJI 10RB", "UJI-10", "A".repeat(21), "HEMAT2026"]) expectSameResult(promoForm, promoCodeSchema, { code })
  })
})

describe("gameAccountForm", () => {
  const inputs = [
    { userId: "", zoneId: "" },
    { userId: "12345678", zoneId: "" },
    { userId: "12345678", zoneId: "1234" },
    { userId: "1234 5678", zoneId: " 12 34 " },
    { userId: "12a45678", zoneId: "1234" },
    { userId: "123", zoneId: "1234" },
    { userId: "1234567890123", zoneId: "1234" },
    { userId: "123456789", zoneId: "asia" },
    { userId: "123456789", zoneId: "mars" },
    { userId: "123456789" },
  ]
  for (const game of GAMES) {
    it(`matches the server schema for ${game.name}`, () => {
      for (const input of inputs) expectSameResult(gameAccountForm(game), gameAccountSchema(game.id), input)
    })
  }
})

describe("lookup forms", () => {
  it("matches the server schema for order IDs", () => {
    const server = lookupByIdSchema.omit({ mode: true })
    for (const orderId of ["", "abc", " 0B6F1D2E-7C1A-4E8B-9F3A-2D5C6B7A3F9A ", "0b6f1d2e-7c1a-4e8b-9f3a-2d5c6b7a3f9a"]) {
      expectSameResult(lookupByIdForm, server, { orderId })
    }
  })

  it("matches the server schema for phone and suffix", () => {
    const server = lookupByPhoneSchema.omit({ mode: true })
    const inputs = [
      { phone: "0812-3456-7890", suffix: "A3F9" },
      { phone: "081234567890", suffix: "3f9" },
      { phone: "081234567890", suffix: "zzzz" },
      { phone: "0812", suffix: "3f9a" },
      { phone: "", suffix: "" },
    ]
    for (const input of inputs) expectSameResult(lookupByPhoneForm, server, input)
  })
})
