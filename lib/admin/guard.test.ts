import { beforeEach, describe, expect, it, vi } from "vitest"

const clerk = vi.hoisted(() => ({ userId: null as string | null, email: "", status: "verified" }))

vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: clerk.userId }),
  currentUser: async () => (clerk.userId ? { primaryEmailAddress: { emailAddress: clerk.email, verification: { status: clerk.status } } } : null),
}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))

const { recordRefundAction, searchOrdersAction } = await import("./actions")
const data = await import("./data")
const { getOrderService } = await import("@/lib/orders/server")

const form = (fields: Record<string, string>) => {
  const body = new FormData()
  for (const [key, value] of Object.entries(fields)) body.set(key, value)
  return body
}

/** Every way into admin data. A new export in data.ts must be added here, which the first test enforces. */
const ENTRIES: Record<keyof typeof data, () => Promise<unknown>> = {
  getAttentionQueue: () => data.getAttentionQueue(),
  getOrderPage: () => data.getOrderPage({}),
  getAdminOrder: () => data.getAdminOrder("x"),
  searchAdminOrders: () => data.searchAdminOrders("5678"),
  recordRefund: () => data.recordRefund("x", "TRF-1"),
}
const ACTIONS = {
  searchOrdersAction: () => searchOrdersAction({ query: "" }, form({ query: "5678" })),
  recordRefundAction: () => recordRefundAction("x", { reference: "" }, form({ reference: "TRF-1" })),
}
const everyEntry = Object.entries({ ...ENTRIES, ...ACTIONS })

beforeEach(() => {
  vi.unstubAllEnvs()
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_test_x")
  vi.stubEnv("CLERK_SECRET_KEY", "sk_test_x")
  vi.stubEnv("ADMIN_EMAILS", "admin@toopay.test")
  Object.assign(clerk, { userId: "user_1", email: "admin@toopay.test", status: "verified" })
})

describe("admin data access", () => {
  it("covers every function in data.ts", () => {
    expect(Object.keys(ENTRIES).sort()).toEqual(Object.keys(data).sort())
  })

  it.each(everyEntry)("%s sends a signed-out visitor to the sign-in page", async (_name, run) => {
    clerk.userId = null
    await expect(run()).rejects.toMatchObject({ digest: expect.stringContaining("/admin/masuk") })
  })

  it.each(everyEntry)("%s refuses a signed-in account that is not an admin", async (_name, run) => {
    clerk.email = "lain@toopay.test"
    await expect(run()).rejects.toMatchObject({ digest: expect.stringContaining("/admin/ditolak") })
  })

  it.each(everyEntry)("%s is closed while the Clerk keys are missing", async (_name, run) => {
    vi.stubEnv("CLERK_SECRET_KEY", "")
    await expect(run()).rejects.toMatchObject({ digest: expect.stringContaining("404") })
  })
})

describe("as an admin", () => {
  it("asks the supplier again before listing an order as stuck", async () => {
    const service = getOrderService()
    const pay = async (customerNo: string) => {
      const order = await service.createOrder({ sku: "pulsa-telkomsel-10000", customerNo })
      await service.confirmOrder(order.id, { paymentMethod: "qris", shownTotal: order.quote.total, idempotencyKey: crypto.randomUUID() })
      await service.applyPaymentEvent(order.id, "paid")
      return order.id
    }
    vi.useFakeTimers({ toFake: ["Date"] })
    try {
      const finished = await pay("081234567812")
      const stuck = await pay("081234565555")
      vi.setSystemTime(Date.now() + 6 * 60_000)
      const { queue } = await data.getAttentionQueue()
      expect(queue.find((row) => row.id === stuck)?.attention).toBe("slow")
      expect(queue.map((row) => row.id)).not.toContain(finished)
    } finally {
      vi.useRealTimers()
    }
  })

  async function refundOrder() {
    const service = getOrderService()
    const order = await service.createOrder({ sku: "pulsa-telkomsel-10000", customerNo: "081234561111" })
    await service.confirmOrder(order.id, { paymentMethod: "qris", shownTotal: order.quote.total, idempotencyKey: crypto.randomUUID() })
    await service.applyPaymentEvent(order.id, "paid")
    await vi.waitFor(async () => expect((await service.getOrder(order.id))?.status).toBe("REFUND_DIPROSES"), { timeout: 20_000, interval: 250 })
    return order.id
  }

  it("lists a refund, records it under the admin's email and clears it from the queue", { timeout: 30_000 }, async () => {
    const id = await refundOrder()
    expect((await data.getAttentionQueue()).queue.map((row) => row.id)).toContain(id)
    expect((await searchOrdersAction({ query: "" }, form({ query: "081234561111" }))).results?.map((row) => row.id)).toContain(id)

    expect(await recordRefundAction(id, { reference: "" }, form({ reference: " " }))).toMatchObject({ error: "Isi nomor referensi transfernya." })
    expect(await recordRefundAction(id, { reference: "" }, form({ reference: "TRF-1" }))).toEqual({ reference: "" })
    expect(await data.getAdminOrder(id)).toMatchObject({ attention: null, refund: { reference: "TRF-1", recordedBy: "admin@toopay.test" } })
    expect((await data.getAttentionQueue()).queue.map((row) => row.id)).not.toContain(id)
    expect(await recordRefundAction(id, { reference: "" }, form({ reference: "TRF-2" }))).toMatchObject({ error: expect.stringContaining("sudah dicatat") })
  })
})
