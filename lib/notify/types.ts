export type NotificationChannel = "email" | "whatsapp"

export type OutgoingMessage = {
  orderId: string
  reason: "receipt" | "refund"
  channel: NotificationChannel
  to: string
  subject: string
  body: string
}

/**
 * Contract for sending receipts (email provider, WhatsApp Business API, ...). Messages never carry the
 * token or serial number: they link to the receipt page, which is the only place those appear.
 */
export interface Notifier {
  readonly id: string
  readonly isMock: boolean
  send(message: OutgoingMessage): Promise<void>
}
