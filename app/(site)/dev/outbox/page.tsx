import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"
import { readOutbox } from "@/lib/notify/mock-notifier"
import { isOutboxEnabled } from "@/lib/orders/server"
import { privatePage } from "@/lib/routes"

// Development only: proxy.ts answers /dev/* with 404 in a production build, and the page checks again.

export const metadata: Metadata = { title: "Outbox notifikasi (dev)", robots: privatePage }

const CHANNEL: Record<string, string> = { email: "Email", whatsapp: "WhatsApp" }
const REASON: Record<string, string> = { receipt: "Struk", refund: "Refund" }

async function Outbox() {
  await connection()
  if (!isOutboxEnabled()) notFound()
  const entries = readOutbox()

  if (entries.length === 0) {
    return <p className="mt-6 rounded-card border border-line bg-white p-5 text-[15px] text-ink-muted">Belum ada pesan. Isi WhatsApp atau email di checkout, lalu selesaikan pembayaran lewat simulator.</p>
  }

  return (
    <ol className="mt-6 flex flex-col gap-4" data-testid="outbox">
      {entries.map((entry) => (
        <li key={entry.id} className="rounded-card border border-line bg-white p-5" data-testid="outbox-entry">
          <p className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-semibold text-ink-muted">
            <span>{CHANNEL[entry.channel] ?? entry.channel}</span>
            <span>{REASON[entry.reason] ?? entry.reason}</span>
            <span>ke {entry.to}</span>
            <time dateTime={entry.sentAt}>{entry.sentAt}</time>
          </p>
          <h2 className="mt-2 text-base font-bold text-ink">{entry.subject}</h2>
          <pre className="mt-2 font-sans text-[15px] leading-relaxed whitespace-pre-wrap text-ink">{entry.body}</pre>
          <Link href={`/transaksi/${entry.orderId}`} className="mt-2 inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 hover:underline">
            Buka pesanan
          </Link>
        </li>
      ))}
    </ol>
  )
}

export default function OutboxPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="w-fit rounded-lg bg-pending-soft px-3 py-1.5 text-sm font-semibold text-pending">Hanya di development</p>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink">Outbox notifikasi</h1>
      <p className="mt-2 text-[15px] text-ink-muted">Pesan yang akan dikirim notifier sungguhan. Mode uji tidak mengirim apa pun; daftar ini hilang saat server dimulai ulang.</p>
      <Suspense fallback={<p className="mt-6 text-ink-muted">Memuat…</p>}>
        <Outbox />
      </Suspense>
    </section>
  )
}
