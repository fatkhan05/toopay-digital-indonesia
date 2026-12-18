"use client"

import { CalendarClockIcon, CircleCheckIcon, UserCheckIcon } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCustomerNumber } from "@/lib/format"
import type { CheckState } from "./use-inquiry"

/** Outcomes that are not failures: nothing to pay right now. Shown calmly, without the error colour. */
const NOTHING_TO_PAY: Record<string, { title: string; icon: typeof CircleCheckIcon }> = {
  already_paid: { title: "Tagihan bulan ini sudah dibayar", icon: CircleCheckIcon },
  not_issued: { title: "Tagihan belum tersedia", icon: CalendarClockIcon },
}

type Props = {
  state: CheckState
  /** Heading of the found card, e.g. "Pelanggan ditemukan" or "Akun ditemukan". */
  foundLabel?: string
  /** What the buyer should compare the name with. */
  confirmHint?: string
  /** Groups digits ("1234 5678 9012") for meter and VA numbers. Game IDs are shown as the game shows them. */
  groupDigits?: boolean
}

export function InquiryResult({ state, foundLabel = "Pelanggan ditemukan", confirmHint = "Pastikan nama di atas sesuai sebelum membayar.", groupDigits = true }: Props) {
  if (state.status === "idle") return null

  if (state.status === "loading") {
    return (
      <div role="status" aria-label="Mengecek data" className="flex flex-col gap-2.5 rounded-2xl bg-canvas p-4">
        <Skeleton className="h-4 w-36 bg-line" />
        <Skeleton className="h-6 w-52 bg-line" />
        <Skeleton className="h-4 w-full bg-line" />
        <Skeleton className="h-4 w-2/3 bg-line" />
      </div>
    )
  }

  if (state.status === "error") {
    const calm = state.code ? NOTHING_TO_PAY[state.code] : undefined
    if (calm) {
      const Icon = calm.icon
      return (
        <div role="status" data-testid="bill-notice" className="flex gap-3 rounded-2xl border border-line bg-canvas p-4">
          <Icon className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
          <div>
            <p className="text-[15px] font-bold text-ink">{calm.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-muted">{state.message}</p>
          </div>
        </div>
      )
    }
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl bg-danger-soft p-4">
        <p className="text-[15px] font-medium text-danger">{state.message}</p>
        {state.retryable && (
          <button
            type="button"
            onClick={state.retry}
            className="inline-flex h-11 items-center rounded-xl border border-danger/40 bg-white px-4 text-sm font-semibold text-danger hover:border-danger focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-brand/45"
          >
            Cek ulang
          </button>
        )}
      </div>
    )
  }

  const { result } = state
  return (
    <div role="status" className="rounded-2xl border border-success/25 bg-success-soft p-4 duration-200 animate-in fade-in-0">
      <p className="flex items-center gap-2 text-sm font-semibold text-success">
        <UserCheckIcon className="size-4" aria-hidden="true" />
        {foundLabel}
      </p>
      <p className="mt-1 text-lg font-extrabold break-words text-ink">{result.customerName}</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {result.details.map((detail) => (
          <div key={detail.label} className="contents">
            <dt className="text-ink-muted">{detail.label}</dt>
            <dd className="font-semibold break-words text-ink">{groupDigits && /^\d+$/.test(detail.value) ? formatCustomerNumber(detail.value) : detail.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px] text-ink">{confirmHint}</p>
    </div>
  )
}
