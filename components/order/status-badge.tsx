import { cn } from "cn"
import { STATUS_DISPLAY, type OrderStatus, type StatusTone } from "@/lib/orders/status"

const TONE: Record<StatusTone, string> = {
  neutral: "bg-canvas text-ink-muted ring-line",
  pending: "bg-pending-soft text-pending ring-pending/20",
  success: "bg-success-soft text-success ring-success/20",
  danger: "bg-danger-soft text-danger ring-danger/20",
}

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const { label, tone } = STATUS_DISPLAY[status]
  return <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-[13px] font-bold ring-1 ring-inset", TONE[tone], className)}>{label}</span>
}
