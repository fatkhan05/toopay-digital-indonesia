import type { Page } from "@playwright/test"
import {
  ORDER_URL,
  STATUS_URL,
  buyFromWidget,
  chooseRadio,
  confirmedOrderViaApi,
  expect,
  orderIdFrom,
  payWith,
  plnMeter,
  simulate,
  startPulsaOrder,
  telkomselNumber,
  test,
  testNumber,
  widget,
  pressCheck,
} from "./helpers"

// Failure paths and what the buyer can do after payment. Mock endings: README "Mode uji".

async function checkPostpaid(page: Page, number: string) {
  await page.goto("/produk/pln")
  await page.getByRole("tab", { name: "Tagihan", exact: true }).click()
  await page.locator("#widget-pln-pascabayar-customer").fill(number)
  await pressCheck(page)
}

async function startTokenOrder(page: Page, sku = "pln-50000") {
  await page.goto("/produk/pln")
  await page.locator("#widget-pln-prabayar-customer").fill(plnMeter())
  await pressCheck(page)
  await widget(page).locator(`label:has(input[value="${sku}"])`).click()
  await buyFromWidget(page)
}

test.describe("cek tagihan", () => {
  test("tagihan sudah lunas", async ({ page }) => {
    await checkPostpaid(page, plnMeter("2222"))
    await expect(widget(page).getByTestId("bill-notice")).toContainText("Tagihan bulan ini sudah dibayar")
    await expect(widget(page).getByRole("button", { name: "Bayar Tagihan" }).first()).toBeDisabled()
  })

  test("tagihan belum terbit", async ({ page }) => {
    await page.goto("/produk/pdam")
    await page.locator("#widget-pdam-biller").selectOption({ label: "PDAM Kota Surabaya" })
    await page.locator("#widget-pdam-customer").fill(testNumber("12", 8, "3333"))
    await pressCheck(page)
    await expect(widget(page).getByTestId("bill-notice")).toContainText("Tagihan belum tersedia")
  })

  test("nomor tidak ditemukan", async ({ page }) => {
    await checkPostpaid(page, plnMeter("0000"))
    await expect(widget(page).getByText("Nomor pelanggan tidak ditemukan.", { exact: false })).toBeVisible()
  })

  test("wilayah PDAM wajib dipilih sebelum cek", async ({ page }) => {
    await page.goto("/produk/pdam")
    await page.locator("#widget-pdam-customer").fill(testNumber("12", 8))
    // No request goes out here, so retry the tap until the message shows (a tap before hydration is ignored).
    await expect(async () => {
      await widget(page).getByRole("button", { name: "Cek", exact: true }).click()
      await expect(page.locator("#widget-pdam-biller-error")).toHaveText("Pilih wilayah PDAM dulu.", { timeout: 3_000 })
    }).toPass({ timeout: 60_000 })
    await expect(page.locator("#widget-pdam-biller")).toBeFocused()
  })
})

test.describe("kode promo", () => {
  test("kode yang tidak berlaku ditolak dengan alasannya", async ({ page }) => {
    await startPulsaOrder(page, telkomselNumber())
    const field = page.locator("#promo-code")
    const apply = page.getByRole("button", { name: "Pakai" })
    const error = page.locator("#promo-error")

    for (const [code, message] of [
      ["UJILAMA", /sudah berakhir/],
      ["UJIHABIS", /Kuota promo ini sudah habis/],
      ["UJIPLN", /hanya berlaku untuk PLN/],
      ["UJI10RB", /minimal Rp\s?50\.000/],
      ["SALAHKODE", /tidak dikenali/],
    ] as const) {
      await field.fill(code)
      await apply.click()
      await expect(error).toHaveText(message)
    }
    await expect(page.getByTestId("total")).toContainText("Rp 10.700")
  })

  test("kode berlaku memotong total dan ikut ke struk", async ({ page }) => {
    await startTokenOrder(page)
    const before = await page.getByTestId("total").innerText()
    await page.locator("#promo-code").fill("uji10rb")
    await page.getByRole("button", { name: "Pakai" }).click()
    await expect(page.getByText("Kode UJI10RB dipakai")).toBeVisible()
    await expect(page.getByText("Diskon (UJI10RB)")).toBeVisible()
    await expect(page.getByTestId("total")).not.toHaveText(before)

    await payWith(page, "QRIS")
    await expect(page.getByText("Diskon (UJI10RB)").filter({ visible: true }).first()).toBeVisible()
    await simulate(page, "berhasil")
    await expect(page.getByRole("heading", { name: "Transaksi berhasil" })).toBeVisible({ timeout: 20_000 })
  })
})

test.describe("setelah pembayaran", () => {
  test("kedaluwarsa, lalu buat pesanan baru dengan isi yang sama", async ({ page }) => {
    await startPulsaOrder(page, telkomselNumber())
    const firstId = orderIdFrom(page)
    await payWith(page, "QRIS")
    await simulate(page, "kedaluwarsa")
    await expect(page.getByRole("heading", { name: "Batas waktu pembayaran habis" })).toBeVisible()

    await page.getByRole("button", { name: "Buat pesanan baru" }).click()
    await expect(page).toHaveURL(ORDER_URL, { timeout: 30_000 })
    expect(orderIdFrom(page)).not.toBe(firstId)
    await expect(page.getByRole("region", { name: "Pesanan Anda" }).getByText("Pulsa Telkomsel 10.000")).toBeVisible()
  })

  test("refund: langkah pengembalian dana dan kebijakannya", async ({ page }) => {
    await startPulsaOrder(page, telkomselNumber("1111"))
    await payWith(page, "QRIS")
    await simulate(page, "berhasil")
    const refund = page.getByTestId("refund-steps")
    await expect(refund).toBeVisible({ timeout: 20_000 })
    await expect(refund).toContainText("hari kerja")
    await expect(page.getByRole("link", { name: "Baca Kebijakan Refund" })).toBeVisible()
  })

  test("beli lagi mengisi formulir dengan produk dan nomor yang sama", async ({ page }) => {
    const phone = telkomselNumber()
    await startPulsaOrder(page, phone)
    await payWith(page, "QRIS")
    await simulate(page, "berhasil")
    await expect(page.getByRole("heading", { name: "Transaksi berhasil" })).toBeVisible({ timeout: 20_000 })

    await page.getByRole("link", { name: "Beli lagi" }).click()
    await expect(page).toHaveURL(/\/produk\/pulsa#beli$/, { timeout: 30_000 })
    // The number travels in sessionStorage, never in the URL.
    expect(page.url()).not.toContain(phone.slice(-6))
    await expect(widget(page).locator("#widget-pulsa-phone")).toHaveValue(/\d/)
    await expect(widget(page).locator('input[value="pulsa-telkomsel-10000"]')).toBeChecked()
    await buyFromWidget(page)
    await expect(page.getByRole("region", { name: "Pesanan Anda" }).getByText("Pulsa Telkomsel 10.000")).toBeVisible()
  })

  test("diproses lebih dari 5 menit: penjelasan, estimasi, dan kontak CS", async ({ page, request }) => {
    const id = await confirmedOrderViaApi(request, telkomselNumber("5555"))
    const paid = await request.post("/api/dev/simulate-payment", { data: { orderId: id, outcome: "berhasil" } })
    expect(paid.status()).toBe(200)

    await page.clock.install()
    // The page measures its clock skew when it hydrates; its first status poll shows hydration is done.
    // Moving the clock before that would be measured as skew and cancelled out.
    const polled = page.waitForResponse((response) => response.url().endsWith(`/api/orders/${id}`))
    await page.goto(`/transaksi/${id}`)
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/diproses/i)
    await expect(page.getByTestId("slow-processing")).toHaveCount(0)
    await page.clock.runFor(2_500)
    await polled

    await page.clock.fastForward("06:00")
    const slow = page.getByTestId("slow-processing")
    await expect(slow).toBeVisible()
    await expect(slow).toContainText("Estimasi")
    // Without a WhatsApp number the buyer gets the email address and the order number to quote.
    await expect(slow.getByTestId("contact-cs")).toContainText(id)
  })

  test("struk lewat email tercatat di outbox development, tanpa token", async ({ page }) => {
    await startTokenOrder(page, "pln-20000")
    const id = orderIdFrom(page)
    await page.locator("#contact-email").fill(`uji-${id.slice(0, 8)}@example.com`)
    await payWith(page, "QRIS")
    await simulate(page, "berhasil")
    await expect(page.getByRole("heading", { name: "Transaksi berhasil" })).toBeVisible({ timeout: 20_000 })
    const token = (await page.getByTestId("serial-number").innerText()).trim()
    await expect(page.getByTestId("contact-cs")).toContainText(id)

    await page.goto("/dev/outbox")
    const entry = page.getByTestId("outbox-entry").filter({ hasText: `uji-${id.slice(0, 8)}@example.com` })
    await expect(entry).toBeVisible()
    await expect(entry).toContainText(`/transaksi/${id}`)
    await expect(entry).not.toContainText(token)
  })

  test("ubah pesanan dari checkout kembali ke formulir produk", async ({ page }) => {
    await startPulsaOrder(page, telkomselNumber())
    await chooseRadio(page, "QRIS")
    await page.getByRole("link", { name: "Ubah pesanan" }).click()
    await expect(page).toHaveURL(/\/produk\/pulsa#beli$/, { timeout: 30_000 })
    await expect(widget(page).locator("#widget-pulsa-phone")).toHaveValue(/\d/)
    await expect(page).not.toHaveURL(STATUS_URL)
  })
})
