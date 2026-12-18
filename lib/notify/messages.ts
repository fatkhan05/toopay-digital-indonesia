import { formatRupiah } from "@/lib/format"
import type { Order } from "@/lib/orders/types"
import type { OutgoingMessage } from "./types"

type Site = { name: string; url: string; refundDays: string }

/** Receipt or refund notice for each contact the buyer left at checkout. No token, no serial number. */
export function orderMessages(order: Order, site: Site): OutgoingMessage[] {
  if (order.status !== "BERHASIL" && order.status !== "REFUND_DIPROSES") return []
  const link = `${site.url.replace(/\/$/, "")}/transaksi/${order.id}`
  const total = formatRupiah(order.quote.total)

  const reason = order.status === "BERHASIL" ? "receipt" : "refund"
  const subject = reason === "receipt" ? `Struk ${site.name}: ${order.productLabel}` : `Refund ${site.name}: ${order.productLabel}`
  const lines =
    reason === "receipt"
      ? [`Transaksi berhasil.`, order.productLabel, `Total dibayar: ${total}`, `Nomor pesanan: ${order.id}`, `Lihat struk dan token/SN: ${link}`]
      : [
          `Transaksi gagal diproses penyedia. Dana ${total} dikembalikan ke metode pembayaran Anda dalam ${site.refundDays} hari kerja, tanpa perlu mengajukan.`,
          order.productLabel,
          `Nomor pesanan: ${order.id}`,
          `Status refund: ${link}`,
        ]
  const body = lines.join("\n")

  const messages: OutgoingMessage[] = []
  if (order.contactPhone) messages.push({ orderId: order.id, reason, channel: "whatsapp", to: order.contactPhone, subject, body })
  if (order.contactEmail) messages.push({ orderId: order.id, reason, channel: "email", to: order.contactEmail, subject, body })
  return messages
}
