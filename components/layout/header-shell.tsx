"use client"

import { useEffect, useState } from "react"

/** Sticky header that tightens once the page scrolls, so it takes less of a phone screen. */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  return (
    <header
      data-scrolled={scrolled}
      className="group/header sticky top-0 z-40 print:hidden border-b border-transparent bg-white/95 transition-[border-color,box-shadow] duration-200 supports-[backdrop-filter]:bg-white/85 supports-[backdrop-filter]:backdrop-blur-md data-[scrolled=true]:border-line"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 transition-[height] duration-200 sm:px-6 lg:h-[72px] lg:gap-6 lg:px-8 group-data-[scrolled=true]/header:h-14 lg:group-data-[scrolled=true]/header:h-16">
        {children}
      </div>
    </header>
  )
}
