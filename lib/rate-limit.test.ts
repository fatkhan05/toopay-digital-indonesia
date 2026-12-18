import { describe, expect, it } from "vitest"
import { clientKey, createRateLimiter, retryAfterText } from "./rate-limit"

function clock(start = 0) {
  let time = start
  return { now: () => time, advance: (ms: number) => void (time += ms) }
}

describe("rate limiter", () => {
  it("allows up to the limit, then blocks", () => {
    const { now } = clock()
    const limiter = createRateLimiter({ limit: 3, windowMs: 60_000, now })
    expect(limiter.check("a")).toEqual({ ok: true, remaining: 2 })
    expect(limiter.check("a")).toEqual({ ok: true, remaining: 1 })
    expect(limiter.check("a")).toEqual({ ok: true, remaining: 0 })
    expect(limiter.check("a").ok).toBe(false)
  })

  it("tells the caller when to retry", () => {
    const time = clock()
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, now: time.now })
    limiter.check("a")
    time.advance(20_000)
    expect(limiter.check("a")).toEqual({ ok: false, retryAfterMs: 40_000 })
  })

  it("opens again when the window ends", () => {
    const time = clock()
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, now: time.now })
    limiter.check("a")
    time.advance(60_000)
    expect(limiter.check("a").ok).toBe(true)
  })

  it("counts each key separately", () => {
    const { now } = clock()
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, now })
    expect(limiter.check("a").ok).toBe(true)
    expect(limiter.check("b").ok).toBe(true)
    expect(limiter.check("a").ok).toBe(false)
  })

  it("does not count blocked attempts toward a longer lockout", () => {
    const time = clock()
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, now: time.now })
    limiter.check("a")
    for (let i = 0; i < 10; i++) limiter.check("a")
    time.advance(60_000)
    expect(limiter.check("a").ok).toBe(true)
  })
})

describe("clientKey", () => {
  it("uses the first forwarded address", () => {
    const request = new Request("http://x", { headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" } })
    expect(clientKey(request)).toBe("203.0.113.7")
  })

  it("falls back to x-real-ip, then a shared bucket", () => {
    expect(clientKey(new Request("http://x", { headers: { "x-real-ip": "198.51.100.2" } }))).toBe("198.51.100.2")
    expect(clientKey(new Request("http://x"))).toBe("unknown")
  })
})

describe("retryAfterText", () => {
  it("rounds up to whole minutes, at least one", () => {
    expect(retryAfterText(5_000)).toBe("Terlalu banyak percobaan. Coba lagi dalam 1 menit.")
    expect(retryAfterText(125_000)).toBe("Terlalu banyak percobaan. Coba lagi dalam 3 menit.")
  })
})
