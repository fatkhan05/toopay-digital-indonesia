import Link from "next/link"
import { cn } from "cn"

// [LOGO] Text wordmark until the real logo file exists: see public/icons/README.md.
export function Logo({ className, tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex min-h-11 items-center rounded-lg text-[26px] leading-none font-extrabold tracking-[-0.03em]",
        tone === "dark" ? "text-ink" : "text-white",
        className
      )}
      aria-label="Toopay, ke beranda"
      data-placeholder="logo"
    >
      <span aria-hidden="true">
        Too<span className={tone === "dark" ? "text-brand" : "text-yellow"}>pay</span>
      </span>
    </Link>
  )
}
