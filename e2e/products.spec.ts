import type { Page } from "@playwright/test"
import { buyFromWidget, chooseRadio, expect, payWith, plnMeter, pressCheck, simulate, tapUntilRequest, telkomselNumber, test, testNumber, widget } from "./helpers"

// One successful purchase per product, started from the homepage widget and from /produk/<slug>.
// Both pages render the same panels; only the tabs differ.

type Entry = "beranda" | "produk"

type Flow = {
  name: string
  slug: string
  /** Homepage: the tab to open (and, for bills, the bill type to pick). */
  homeTab: string
  billType?: string
  /** Product page: the tab to open when the page has more than one. */
  productTab?: string
  fill: (page: Page) => Promise<void>
  buyLabel?: string
  /** Text the checkout summary must show, proving the server looked the item up again. */
  expectAtCheckout: RegExp
}

async function checkBill(page: Page, type: string, number: string) {
  await page.locator(`#widget-${type}-customer`).fill(number)
  await pressCheck(page)
}

const flows: Flow[] = [
  {
    name: "paket data",
    slug: "pulsa",
    homeTab: "Data",
    productTab: "Paket Data",
    fill: async (page) => {
      await page.locator("#widget-data-phone").fill(telkomselNumber())
      await widget(page).locator('label:has(input[value="data-telkomsel-8gb"])').click()
    },
    expectAtCheckout: /Paket Data Telkomsel 8 GB/,
  },
  {
    name: "token PLN",
    slug: "pln",
    homeTab: "PLN",
    productTab: "Token",
    fill: async (page) => {
      const meter = plnMeter()
      await checkBill(page, "pln-prabayar", meter)
      await expect(widget(page).getByText(`PELANGGAN UJI ${meter.slice(-4)}`)).toBeVisible()
      await widget(page).locator('label:has(input[value="pln-20000"])').click()
    },
    expectAtCheckout: /Token PLN 20\.000/,
  },
  {
    name: "PLN pascabayar dengan tunggakan",
    slug: "pln",
    homeTab: "Tagihan",
    billType: "PLN Pascabayar",
    productTab: "Tagihan",
    fill: async (page) => {
      await checkBill(page, "pln-pascabayar", plnMeter("4444"))
      const breakdown = widget(page).getByTestId("bill-breakdown")
      await expect(breakdown.getByText(/^Tagihan /)).toHaveCount(3)
      await expect(breakdown.getByText("Denda keterlambatan")).toBeVisible()
    },
    buyLabel: "Bayar Tagihan",
    expectAtCheckout: /PELANGGAN UJI 4444/,
  },
  {
    name: "BPJS 3 bulan",
    slug: "bpjs",
    homeTab: "Tagihan",
    billType: "BPJS Kesehatan",
    fill: async (page) => {
      await page.locator("#widget-bpjs-months").selectOption("3")
      const va = testNumber("88888", 16)
      await checkBill(page, "bpjs", va)
      await expect(widget(page).getByText(`PESERTA UJI ${va.slice(-4)}`)).toBeVisible()
      await expect(widget(page).getByText(/Jumlah anggota/)).toBeVisible()
      await expect(widget(page).getByTestId("bill-breakdown").getByText(/^Tagihan /)).toHaveCount(3)
    },
    buyLabel: "Bayar Tagihan",
    expectAtCheckout: /BPJS Kesehatan, 3 bulan|PESERTA UJI/,
  },
  {
    name: "PDAM",
    slug: "pdam",
    homeTab: "Tagihan",
    billType: "PDAM",
    fill: async (page) => {
      await page.locator("#widget-pdam-biller").selectOption({ label: "PDAM Kota Bandung" })
      await checkBill(page, "pdam", testNumber("12", 8))
      await expect(widget(page).getByText("Pelanggan ditemukan")).toBeVisible()
    },
    buyLabel: "Bayar Tagihan",
    expectAtCheckout: /PDAM Kota Bandung/,
  },
  {
    name: "internet",
    slug: "internet",
    homeTab: "Tagihan",
    billType: "Internet & TV Kabel",
    fill: async (page) => {
      await page.locator("#widget-internet-biller").selectOption({ label: "Biznet" })
      await checkBill(page, "internet", testNumber("77", 10))
      await expect(widget(page).getByText("Pelanggan ditemukan")).toBeVisible()
    },
    buyLabel: "Bayar Tagihan",
    expectAtCheckout: /Biznet/,
  },
  {
    name: "e-wallet",
    slug: "e-wallet",
    homeTab: "E-Wallet",
    fill: async (page) => {
      await chooseRadio(page, "DANA")
      const phone = telkomselNumber()
      await page.locator("#widget-ewallet-phone").fill(phone)
      await expect(widget(page).getByText(`PENGGUNA UJI ${phone.slice(-4)}`)).toBeVisible()
      await widget(page).locator('label:has(input[value="ewallet-dana-50000"])').click()
    },
    expectAtCheckout: /Saldo DANA 50\.000/,
  },
  {
    name: "voucher game",
    slug: "game",
    homeTab: "Game",
    fill: async (page) => {
      await chooseRadio(page, "Mobile Legends")
      const userId = testNumber("9", 9)
      await page.locator("#widget-game-user").fill(userId)
      await page.locator("#widget-game-zone").fill("2345")
      await tapUntilRequest(page, widget(page).getByRole("button", { name: "Cek akun" }), "/api/account-check")
      await expect(widget(page).getByText(`PEMAIN UJI ${userId.slice(-4)}`)).toBeVisible()
      await widget(page).locator('label:has(input[value="game-mlbb-86"])').click()
    },
    expectAtCheckout: /Mobile Legends 86 Diamond/,
  },
]

async function open(page: Page, flow: Flow, entry: Entry) {
  if (entry === "beranda") {
    await page.goto("/")
    await page.getByRole("tab", { name: flow.homeTab, exact: true }).click()
    if (flow.billType) await page.locator("#widget-bill-type").selectOption({ label: flow.billType })
    return
  }
  await page.goto(`/produk/${flow.slug}`)
  if (flow.productTab) await page.getByRole("tab", { name: flow.productTab, exact: true }).click()
}

for (const flow of flows) {
  for (const entry of ["beranda", "produk"] as const) {
    test(`${flow.name} dari ${entry}: sampai struk berhasil`, async ({ page }) => {
      await open(page, flow, entry)
      await flow.fill(page)
      await buyFromWidget(page, flow.buyLabel)

      await expect(page.getByRole("region", { name: "Pesanan Anda" }).getByText(flow.expectAtCheckout).first()).toBeVisible()
      await payWith(page, "QRIS")
      await simulate(page, "berhasil")
      await expect(page.getByRole("heading", { name: "Transaksi berhasil" })).toBeVisible({ timeout: 20_000 })
      await expect(page.getByRole("link", { name: "Beli lagi" })).toBeVisible()
    })
  }
}

test("halaman produk: harga contoh, FAQ, dan judul sendiri", async ({ page }) => {
  await page.goto("/produk/bpjs")
  await expect(page).toHaveTitle(/Bayar Iuran BPJS Kesehatan/)
  await expect(page.getByRole("heading", { level: 1, name: "Iuran BPJS Kesehatan" })).toBeVisible()
  await expect(page.getByTestId("bill-fee")).toContainText("per pembayaran")
  await expect(page.getByText(/Harga contoh/).first()).toBeVisible()
  const faq = page.locator("#faq-nomor-va")
  await faq.getByText("Di mana nomor VA BPJS Kesehatan?").click()
  await expect(faq).toHaveAttribute("open", "")
  await expect(faq.getByText(/16 digit/)).toBeVisible()
  // The page stays out of search results until real prices exist.
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
})

test("slug tidak dikenal menjawab 404 sejak kunjungan pertama", async ({ request }) => {
  const response = await request.get("/produk/tidak-ada")
  expect(response.status()).toBe(404)
  expect(await response.text()).toContain("Halaman tidak ditemukan")
})
