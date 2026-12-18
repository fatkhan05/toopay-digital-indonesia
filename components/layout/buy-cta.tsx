"use client"

import Link from "next/link"
import { cn } from "cn"
import { buttonVariants } from "@/components/ui/button"

export const WIDGET_ID = "beli"

/** Moves focus into the transaction widget so keyboard and screen reader users land on the first field. */
export function focusWidget() {
  const widget = document.getElementById(WIDGET_ID)
  if (!widget) return false
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  widget.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" })
  const field = widget.querySelector<HTMLElement>("[data-widget-active] input:not([type=hidden]), [data-widget-active] select")
  field?.focus({ preventScroll: true })
  return true
}

export function BuyCta({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  return (
    <Link
      href={`/#${WIDGET_ID}`}
      onClick={(event) => {
        onNavigate?.()
        // Read the path at click time rather than with usePathname, so the header stays in the static shell.
        if (window.location.pathname !== "/" || !document.getElementById(WIDGET_ID)) return
        event.preventDefault()
        // Inside the mobile menu, wait for the sheet to close and hand focus back first.
        window.setTimeout(focusWidget, onNavigate ? 320 : 0)
      }}
      className={cn(buttonVariants({ size: "default" }), "rounded-full px-5", className)}
    >
      Beli Sekarang
    </Link>
  )
}
