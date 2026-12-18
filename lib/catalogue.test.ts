import { afterEach, describe, expect, it, vi } from "vitest"

// data/products.ts reads the flags when it loads, so each case sets the environment and imports it fresh.
async function loadCatalogue({ nodeEnv, gameEnabled }: { nodeEnv: string; gameEnabled?: boolean }) {
  vi.resetModules()
  vi.stubEnv("NODE_ENV", nodeEnv)
  if (gameEnabled !== undefined) {
    vi.doMock("@/data/site", async (importOriginal) => {
      const original = await importOriginal<typeof import("@/data/site")>()
      return { ...original, site: { ...original.site, gameEnabled } }
    })
  }
  return import("@/data/products")
}

afterEach(() => {
  vi.doUnmock("@/data/site")
  vi.unstubAllEnvs()
})

describe("service catalogue and gameEnabled", () => {
  it("hides Voucher Game in production while the flag is off", async () => {
    const { services, getService, searchServices } = await loadCatalogue({ nodeEnv: "production" })
    expect(services.map((service) => service.slug)).not.toContain("game")
    expect(getService("game")).toBeUndefined()
    expect(searchServices("diamond")).toEqual([])
    expect(getService("pln")?.name).toBe("PLN")
  })

  it("keeps Voucher Game visible in development", async () => {
    const { getService } = await loadCatalogue({ nodeEnv: "development" })
    expect(getService("game")?.name).toBe("Voucher Game")
  })

  it("shows Voucher Game in production once the flag is on", async () => {
    const { getService } = await loadCatalogue({ nodeEnv: "production", gameEnabled: true })
    expect(getService("game")?.name).toBe("Voucher Game")
  })
})
