"use client"

import { useEffect } from "react"
import { Toaster } from "@/components/ui/sonner"
import { TOASTER_READY } from "@/lib/toast"

export function ToasterMount() {
  useEffect(() => {
    // Toaster subscribes in its own effect, which runs before this one. The short wait lets screen readers
    // register the new live region before the first message lands in it.
    const timer = window.setTimeout(() => window.dispatchEvent(new Event(TOASTER_READY)), 100)
    return () => window.clearTimeout(timer)
  }, [])

  return <Toaster position="top-center" />
}
