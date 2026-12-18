import { expect, test } from "@playwright/test"
import { ORDER_URL, PAYMENT_URL, STATUS_URL, buyFromWidget, chooseRadio, orderIdFrom, payWith, plnMeter, simulate, startPulsaOrder, telkomselNumber, widget } from "./helpers"

test.describe("alur pembelian", () => {
  test("pulsa: widget, checkout, pembayaran, struk berhasil", async ({ page }) => {
    const phone = telkomselNumber()
    await startPulsaOrder(page, phone)

    // The destination number never travels in the URL.
    expect(page.url()).not.toContain(phone)
    // Scoped: Next keeps the previous page mounted but hidden, so page-wide text matches can be ambiguous.
    await expect(page.getByRole("region", { name: "Pesanan Anda" }).getByText("Pulsa Telkomsel 10.000")).toBeVisible()

    // Paying without a method is stopped by validation.
    await page.getByRole("button", { name: "Bayar Rp 10.700" }).click()
    await expect(page.getByText("Pilih metode pembayaran.")).toBeVisible()

    await payWith(page, "BCA")
    await expect(page.getByRole("heading", { name: /Selesaikan pembayaran sebelum/ })).toBeVisible()
    await expect(page.getByText(/Nomor Virtual Account BCA/)).toBeVisible()
    await expect(page.getByText(/^\d{2}:\d{2}$/)).toBeVisible()

    await simulate(page, "berhasil")
    await expect(page.getByRole("heading", { name: "Transaksi berhasil" })).toBeVisible({ timeout: 20_000 })
    await expect(page.getByTestId("serial-number")).toHaveText(/^SN\d+$/)
    expect(page.url()).not.toContain(phone)
  })

  test("PLN: cek meter, token, bayar QRIS, token di struk", async ({ page }) => {
    const meter = plnMeter()
    await page.goto("/")
    await page.getByRole("tab", { name: "PLN" }).click()
    await page.locator("#widget-pln-prabayar-customer").fill(meter)
    await widget(page).getByRole("button", { name: "Cek", exact: true }).click()
    await expect(widget(page).getByText(`PELANGGAN UJI ${meter.slice(-4)}`)).toBeVisible()
    await widget(page).locator('label:has(input[value="pln-50000"])').click()
    await buyFromWidget(page)

    // The server re-checks the meter: the name shown at checkout comes from the order, not the widget.
    await expect(page.getByRole("region", { name: "Pesanan Anda" }).getByText(`PELANGGAN UJI ${meter.slice(-4)}`)).toBeVisible()
    await expect(page.getByRole("textbox", { name: "Nomor HP (opsional)" })).toBeVisible()
    await payWith(page, "QRIS")
    await expect(page.getByText(/Kode QRIS dari/)).toBeVisible()

    await simulate(page, "berhasil")
    await expect(page.getByRole("heading", { name: "Transaksi berhasil" })).toBeVisible({ timeout: 20_000 })
    await expect(page.getByTestId("receipt").getByText("Token listrik")).toBeVisible()
    await expect(page.getByTestId("serial-number")).toHaveText(/^(\d{4} ){4}\d{4}$/)
  })

  test("penyedia menolak setelah dibayar: refund diproses", async ({ page }) => {
    await startPulsaOrder(page, telkomselNumber("1111"))
    await payWith(page, "QRIS")
    await simulate(page, "berhasil")
    await expect(page.getByRole("heading", { name: "Transaksi gagal, dana Anda dikembalikan" })).toBeVisible({ timeout: 20_000 })
    await expect(page.getByText("Refund diproses").first()).toBeVisible()
    await expect(page.getByTestId("serial-number")).toHaveCount(0)
  })

  test("pembayaran gagal", async ({ page }) => {
    await startPulsaOrder(page, telkomselNumber())
    await payWith(page, "OVO")
    await simulate(page, "gagal")
    await expect(page.getByRole("heading", { name: "Pembayaran tidak berhasil" })).toBeVisible()
    await expect(page.getByRole("link", { name: "Buat pesanan baru" })).toBeVisible()
  })

  test("pembayaran kedaluwarsa", async ({ page }) => {
    await startPulsaOrder(page, telkomselNumber())
    await payWith(page, "Mandiri")
    await simulate(page, "kedaluwarsa")
    await expect(page.getByRole("heading", { name: "Batas waktu pembayaran habis" })).toBeVisible()

    // A finished order cannot be reopened at checkout: the server sends it back to the status page.
    const id = orderIdFrom(page)
    await page.goto(`/checkout/${id}`)
    await expect(page).toHaveURL(STATUS_URL)
  })
})

test.describe("integritas transaksi", () => {
  test("klik ganda tombol bayar memakai satu kunci idempotensi", async ({ page }) => {
    await startPulsaOrder(page, telkomselNumber())
    const keys: string[] = []
    page.on("request", (request) => {
      if (request.method() === "POST" && request.url().endsWith("/confirm")) keys.push((request.postDataJSON() as { idempotencyKey: string }).idempotencyKey)
    })
    await chooseRadio(page, "BRI")
    await page.getByRole("button", { name: /^Bayar Rp/ }).dblclick()
    await expect(page).toHaveURL(PAYMENT_URL)
    expect(keys.length).toBeGreaterThanOrEqual(1)
    expect(new Set(keys).size).toBe(1)
  })

  test("harga dari server berbeda: widget memberi tahu sebelum lanjut", async ({ page }) => {
    await page.route("**/api/orders", async (route) => {
      const response = await route.fetch()
      const body = (await response.json()) as { order: { quote: { total: number } } }
      body.order.quote.total += 500
      await route.fulfill({ response, json: body })
    })
    await page.goto("/")
    await page.locator("#widget-pulsa-phone").fill(telkomselNumber())
    await widget(page).locator('label:has(input[value="pulsa-telkomsel-10000"])').click()
    await widget(page).getByRole("button", { name: "Beli Sekarang" }).first().click()

    await expect(widget(page).getByText("Harga berubah.")).toBeVisible()
    await expect(page).not.toHaveURL(ORDER_URL)
    await widget(page).getByRole("button", { name: "Lanjut bayar Rp 11.200" }).first().click()
    await expect(page).toHaveURL(ORDER_URL)
  })

  test("checkout tanpa nomor pesanan kembali ke formulir", async ({ page }) => {
    await page.goto("/checkout")
    await expect(page).toHaveURL(/\/#beli$/)
  })

  test("pembayaran tidak bisa diubah dari browser", async ({ request }) => {
    const created = await request.post("/api/orders", { data: { sku: "pulsa-telkomsel-10000", customerNo: telkomselNumber() } })
    const { order } = (await created.json()) as { order: { id: string } }
    const webhook = await request.post("/api/webhooks/payment", { data: { orderId: order.id, event: "paid" } })
    expect(webhook.status()).toBe(401)
    const read = await request.get(`/api/orders/${order.id}`)
    expect(((await read.json()) as { order: { status: string } }).order.status).toBe("DRAFT")
  })
})
