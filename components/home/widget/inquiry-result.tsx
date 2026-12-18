"use client"

import { UserCheckIcon } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCustomerNumber } from "@/lib/format"
import type { InquiryState } from "./use-inquiry"

export function InquiryResult({ state, onRetry }: { state: InquiryState; onRetry: () => void }) {
  if (state.status === "idle") return null

  if (state.status === "loading") {
    return (
      <div role="status" aria-label="Mengecek data pelanggan" className="flex flex-col gap-2.5 rounded-2xl bg-canvas p-4">
        <Skeleton className="h-4 w-36 bg-line" />
        <Skeleton className="h-6 w-52 bg-line" />
        <Skeleton className="h-4 w-full bg-line" />
        <Skeleton className="h-4 w-2/3 bg-line" />
      </div>
    )
  }

  if (state.status === "error") {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl bg-danger-soft p-4">
        <p className="text-[15px] font-medium text-danger">{state.message}</p>
        {state.retryable && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-11 items-center rounded-xl border border-danger/40 bg-white px-4 text-sm font-semibold text-danger hover:border-danger"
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
        Pelanggan ditemukan
      </p>
      <p className="mt-1 text-lg font-extrabold break-words text-ink">{result.customerName}</p>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {result.details.map((detail) => (
          <div key={detail.label} className="contents">
            <dt className="text-ink-muted">{detail.label}</dt>
            <dd className="font-semibold break-all text-ink">
              {/^\d+$/.test(detail.value) ? formatCustomerNumber(detail.value) : detail.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[13px] text-ink">Pastikan nama di atas sesuai sebelum membayar.</p>
    </div>
  )
}
