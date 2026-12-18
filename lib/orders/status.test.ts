import { describe, expect, it } from "vitest"
import { IllegalTransitionError, ORDER_STATUSES, canTransition, isFinal, transition, type OrderStatus } from "./status"

const ALLOWED: [OrderStatus, OrderStatus][] = [
  ["DRAFT", "MENUNGGU_PEMBAYARAN"],
  ["DRAFT", "KADALUARSA"],
  ["MENUNGGU_PEMBAYARAN", "DIPROSES"],
  ["MENUNGGU_PEMBAYARAN", "GAGAL"],
  ["MENUNGGU_PEMBAYARAN", "KADALUARSA"],
  ["DIPROSES", "BERHASIL"],
  ["DIPROSES", "REFUND_DIPROSES"],
]

const isAllowed = (from: OrderStatus, to: OrderStatus) => ALLOWED.some(([a, b]) => a === from && b === to)

describe("order state machine", () => {
  it.each(ALLOWED)("allows %s -> %s", (from, to) => {
    expect(canTransition(from, to)).toBe(true)
    expect(transition(from, to)).toBe(to)
  })

  const illegal = ORDER_STATUSES.flatMap((from) => ORDER_STATUSES.filter((to) => !isAllowed(from, to)).map((to) => [from, to] as const))

  it.each(illegal)("rejects %s -> %s", (from, to) => {
    expect(canTransition(from, to)).toBe(false)
    expect(() => transition(from, to)).toThrow(IllegalTransitionError)
  })

  it("covers every pair of statuses", () => {
    expect(ALLOWED.length + illegal.length).toBe(ORDER_STATUSES.length ** 2)
  })

  it("never lets a paid order fail without a refund", () => {
    expect(canTransition("DIPROSES", "GAGAL")).toBe(false)
    expect(canTransition("DIPROSES", "KADALUARSA")).toBe(false)
  })

  it("cannot skip payment", () => {
    expect(canTransition("DRAFT", "DIPROSES")).toBe(false)
    expect(canTransition("DRAFT", "BERHASIL")).toBe(false)
  })

  it("treats the four outcomes as final", () => {
    expect(ORDER_STATUSES.filter(isFinal)).toEqual(["BERHASIL", "GAGAL", "KADALUARSA", "REFUND_DIPROSES"])
  })

  it("reports the attempted move in the error", () => {
    try {
      transition("BERHASIL", "DIPROSES")
      expect.unreachable()
    } catch (error) {
      expect(error).toBeInstanceOf(IllegalTransitionError)
      expect(error).toMatchObject({ from: "BERHASIL", to: "DIPROSES" })
    }
  })
})
