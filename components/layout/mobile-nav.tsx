"use client"

import { useRef, useState } from "react"
import dynamic from "next/dynamic"
import { MenuIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

// The sheet (Radix Dialog, focus trap, scroll lock) loads on first use: hovering, focusing or touching the
// button starts the download, so it is usually ready by the time the tap lands.
const loadPanel = () => import("./mobile-nav-panel")
const MobileNavPanel = dynamic(() => loadPanel().then((mod) => mod.MobileNavPanel))

function preload() {
  loadPanel().catch(() => undefined)
}

export function MobileNav() {
  const [open, setOpen] = useState(false)
  const [requested, setRequested] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)

  return (
    <>
      <Button
        ref={triggerRef}
        variant="ghost"
        size="icon"
        aria-label="Buka menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onPointerEnter={preload}
        onTouchStart={preload}
        onFocus={preload}
        onClick={() => {
          setRequested(true)
          setOpen(true)
        }}
      >
        <MenuIcon aria-hidden="true" />
      </Button>
      {requested && <MobileNavPanel open={open} onOpenChange={setOpen} returnFocusTo={triggerRef} />}
    </>
  )
}
