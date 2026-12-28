import { cn } from "cn"

// [LOGO] Text wordmark until the real logo file exists: see public/icons/README.md.
export function AdminWordmark({ className }: { className?: string }) {
  return (
    <p className={cn("text-xl leading-none font-extrabold tracking-[-0.03em] text-ink", className)}>
      Too<span className="text-brand">pay</span> <span className="font-semibold tracking-normal text-ink-muted">Admin</span>
    </p>
  )
}
