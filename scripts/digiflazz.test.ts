import { createHash } from "node:crypto"
import { describe, expect, it } from "vitest"
import {
  TEST_BILLS,
  TEST_TOPUP,
  blockedRuntime,
  buildRequest,
  compareKeys,
  redactSecrets,
  responseCode,
  sampleBy,
  sanitize,
  shapeOf,
  summarizePasca,
  summarizePrepaid,
} from "./digiflazz.mjs"

const credentials = { username: "user", apiKey: "key" }
const md5 = (text: string) => createHash("md5").update(text).digest("hex")

describe("buildRequest signatures", () => {
  it("signs each endpoint with its own suffix", () => {
    expect(buildRequest("deposit", {}, credentials)).toEqual({ path: "cek-saldo", body: { cmd: "deposit", username: "user", sign: md5("userkeydepo") } })
    expect(buildRequest("price-list", { cmd: "pasca" }, credentials).body).toEqual({ cmd: "pasca", username: "user", sign: md5("userkeypricelist") })
    expect(buildRequest("inquiry-pln", { customerNo: "123" }, credentials).body.sign).toBe(md5("userkey123"))
    expect(buildRequest("test-topup", { ...TEST_TOPUP, refId: "REF1" }, credentials).body.sign).toBe(md5("userkeyREF1"))
  })
})

describe("buildRequest money guards", () => {
  it("always sends testing: true, even when a parameter tries to change it", () => {
    for (const bill of TEST_BILLS) {
      const extra = { ...bill.extra, testing: false, commands: "pay-pasca" }
      expect(buildRequest("inquiry-bill", { ...bill, extra, refId: "R" }, credentials).body).toMatchObject({ testing: true, commands: "inq-pasca" })
    }
    expect(buildRequest("test-topup", { ...TEST_TOPUP, refId: "R", testing: false }, credentials).body.testing).toBe(true)
  })

  it("refuses payment and unknown calls", () => {
    for (const kind of ["pay-pasca", "topup", "transaction"]) {
      expect(() => buildRequest(kind, { ...TEST_TOPUP, refId: "R" }, credentials)).toThrow(/tidak diizinkan/)
    }
  })

  it("refuses products and numbers outside the test list", () => {
    expect(() => buildRequest("test-topup", { sku: "xld10", customerNo: "080000000000", refId: "R" }, credentials)).toThrow(/Test Case/)
    expect(() => buildRequest("test-topup", { sku: "xld100", customerNo: TEST_TOPUP.customerNo, refId: "R" }, credentials)).toThrow(/Test Case/)
    expect(() => buildRequest("inquiry-bill", { sku: "pln", customerNo: "1", refId: "R" }, credentials)).toThrow(/Test Case/)
  })
})

describe("blockedRuntime", () => {
  it("blocks tests, CI, Playwright and production", () => {
    expect(blockedRuntime({ NODE_ENV: "test" })).toBe("NODE_ENV=test")
    expect(blockedRuntime({ VITEST: "true" })).toBe("Vitest")
    expect(blockedRuntime({ CI: "1" })).toBe("CI")
    expect(blockedRuntime({ TEST_WORKER_INDEX: "0" })).toBe("Playwright")
    expect(blockedRuntime({ DEPLOY_ENV: "production" })).toBe("production")
    expect(blockedRuntime({ NODE_ENV: "development" })).toBeNull()
  })
})

describe("responseCode", () => {
  it("reads data.rc and ignores price-list arrays", () => {
    expect(responseCode({ data: { rc: "45" } })).toBe("45")
    expect(responseCode({ data: [{ rc: "00" }] })).toBeNull()
    expect(responseCode(null)).toBeNull()
  })
})

describe("sanitize", () => {
  it("masks names, balances, SN and unknown numbers but keeps test numbers and prices", () => {
    expect(
      sanitize({
        data: {
          ref_id: "TPY1",
          customer_no: "530000000001",
          meter_no: "12345678901",
          customer_name: "Pelanggan",
          sn: "1234-5678/AB",
          buyer_last_saldo: 90000,
          price: 10250,
          message: "IP Anda tidak kami kenali 203.0.113.7",
          desc: { alamat: "Jalan", lembar_tagihan: 1, detail: [{ periode: "202601", denda: "0" }] },
        },
      })
    ).toEqual({
      data: {
        ref_id: "[REF_ID]",
        customer_no: "530000000001",
        meter_no: "00000000000",
        customer_name: "[CUSTOMER_NAME]",
        sn: "0000-0000/XX",
        buyer_last_saldo: 0,
        price: 10250,
        message: "IP Anda tidak kami kenali [IP]",
        desc: { alamat: "[ALAMAT]", lembar_tagihan: 1, detail: [{ periode: "202601", denda: "0" }] },
      },
    })
  })

  it("keeps catalogue data except the seller", () => {
    const item = { product_name: "XL 10.000", category: "Pulsa", brand: "XL", seller_name: "Toko", price: 10250, buyer_sku_code: "xld10" }
    expect(sanitize(item)).toEqual({ ...item, seller_name: "[SELLER_NAME]" })
  })
})

describe("redactSecrets", () => {
  it("removes every credential and skips unset ones", () => {
    expect(redactSecrets("a key1 b key2 key1", ["key1", undefined, "key2"])).toBe("a [REDACTED] b [REDACTED] [REDACTED]")
  })
})

describe("catalogue summaries", () => {
  const base = { type: "Umum", buyer_product_status: true, seller_product_status: true, unlimited_stock: true, stock: 0, multi: true, start_cut_off: "0:0", end_cut_off: "0:0" }

  it("counts cut-off, multi, stock, games and e-money", () => {
    const summary = summarizePrepaid([
      { ...base, category: "Pulsa", brand: "XL", start_cut_off: "23:30", end_cut_off: "0:30" },
      { ...base, category: "Games", brand: "MOBILE LEGENDS", multi: false },
      { ...base, category: "E-Money", brand: "DANA", unlimited_stock: false },
    ])
    expect(summary).toMatchObject({ total: 3, withCutOff: 1, multiFalse: 1, limitedStock: 1, limitedAndEmpty: 1, games: { "MOBILE LEGENDS": 1 }, emoney: { DANA: 1 } })
  })

  it("finds e-money among postpaid products", () => {
    const summary = summarizePasca([
      { ...base, category: "Pascabayar", brand: "PDAM", product_name: "PDAM A" },
      { ...base, category: "Pascabayar", brand: "E-MONEY", product_name: "Dompet A" },
    ])
    expect(summary).toMatchObject({ total: 2, byBrand: { PDAM: 1, "E-MONEY": 1 }, emoney: ["Dompet A"] })
  })
})

describe("shape helpers", () => {
  it("lists undocumented and missing keys", () => {
    expect(compareKeys([{ a: 1, extra: 1 }], ["a", "b"])).toEqual({ undocumented: ["extra"], missing: ["b"] })
  })

  it("describes a response without its values", () => {
    expect(shapeOf({ n: 1, list: [{ s: "x" }], none: null })).toEqual({ n: "number", list: [{ s: "string" }], none: "null" })
  })

  it("samples at most n items per group", () => {
    const items = [1, 2, 3, 4, 5, 6].map((n) => ({ n, group: n % 2 }))
    expect(sampleBy(items, (item: { group: number }) => item.group, 2).map((item: { n: number }) => item.n)).toEqual([1, 2, 3, 4])
  })
})
