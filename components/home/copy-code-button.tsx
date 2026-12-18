"use client"

import { CopyIcon } from "lucide-react"
import { toast } from "sonner"

export function CopyCodeButton({ code }: { code: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      toast.success("Berhasil disalin", { description: `Kode ${code} siap ditempel di halaman pembayaran.` })
    } catch {
      toast.error("Kode belum tersalin", { description: `Salin manual: ${code}` })
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-11 items-center gap-2 rounded-full bg-yellow px-5 text-[15px] font-bold text-ink transition-[filter,transform] hover:brightness-95 focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.98]"
    >
      <CopyIcon className="size-4" aria-hidden="true" />
      Salin kode
    </button>
  )
}
