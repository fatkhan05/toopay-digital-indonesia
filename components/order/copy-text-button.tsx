"use client"

import { CopyIcon } from "lucide-react"
import { notify } from "@/lib/toast"
import { cn } from "cn"

/** Small "Salin" button next to a value the buyer has to type elsewhere (VA number, token, order ID). */
export function CopyTextButton({ value, label, className }: { value: string; label: string; className?: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      notify("success", `${label} disalin`)
    } catch {
      notify("error", `${label} belum tersalin`, { description: `Salin manual: ${value}` })
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Salin ${label.toLowerCase()}`}
      className={cn(
        "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-brand transition-colors hover:bg-brand-soft focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-brand/45 print:hidden",
        className
      )}
    >
      <CopyIcon className="size-4" aria-hidden="true" />
      Salin
    </button>
  )
}
