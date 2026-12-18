import { cn } from "cn"

/** Shown while PPOB_PROVIDER=mock: the prices on screen are test data, not real selling prices. */
export function MockNotice({ className }: { className?: string }) {
  return (
    <p className={cn("rounded-lg bg-pending-soft px-3 py-2 text-[13px] leading-snug font-medium text-pending", className)}>
      Harga contoh dari data uji, bukan harga jual. Akan diganti harga dari supplier.
    </p>
  )
}
