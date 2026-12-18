import "server-only"

import type { CreatePaymentInput, CreatedPayment, PaymentGateway } from "./types"

function digitsFrom(value: string, length: number): string {
  let hash = 7
  let digits = ""
  while (digits.length < length) {
    for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) % 1_000_000_007
    digits += String(hash).padStart(9, "0")
  }
  return digits.slice(0, length)
}

/** Test-only gateway: returns example payment instructions and never moves money. */
export class MockPaymentGateway implements PaymentGateway {
  readonly id = "mock"
  readonly isMock = true

  async createPayment({ orderId, method }: CreatePaymentInput): Promise<CreatedPayment> {
    const reference = `MOCK-${orderId.slice(0, 8).toUpperCase()}`
    switch (method.kind) {
      case "qris":
        return { reference, instructions: { kind: "qris", qrString: `MOCK-QRIS-${orderId}` } }
      case "va":
        return { reference, instructions: { kind: "va", bankName: method.name, accountNumber: `8808${digitsFrom(orderId, 12)}` } }
      case "ewallet":
        // The real partner returns a deeplink into the wallet app. The mock link only marks the page.
        return { reference, instructions: { kind: "ewallet", walletName: method.name, appUrl: `#mock-buka-${method.id}`, qrString: `MOCK-QR-${orderId}` } }
    }
  }
}
