"use client"

import { useId, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { SearchIcon } from "lucide-react"
import { cn } from "cn"
import { searchServices } from "@/data/products"

/** Filters the service catalogue as you type; Enter or click opens the product page. */
export function HeaderSearch({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  const router = useRouter()
  const id = useId()
  const listId = `${id}-results`
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const results = searchServices(query)
  const showList = open && query.trim().length > 0

  function go(slug: string) {
    setOpen(false)
    setQuery("")
    onNavigate?.()
    router.push(`/produk/${slug}`)
  }

  return (
    <div
      className={cn("relative", className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false)
      }}
    >
      <label htmlFor={`${id}-input`} className="sr-only">
        Cari layanan
      </label>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ink-muted" aria-hidden="true" />
      <input
        ref={inputRef}
        id={`${id}-input`}
        type="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results[active] ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        placeholder="Cari pulsa, token, BPJS..."
        value={query}
        onChange={(event) => {
          setQuery(event.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false)
            return
          }
          if (!showList || results.length === 0) return
          if (event.key === "ArrowDown") {
            event.preventDefault()
            setActive((index) => (index + 1) % results.length)
          } else if (event.key === "ArrowUp") {
            event.preventDefault()
            setActive((index) => (index - 1 + results.length) % results.length)
          } else if (event.key === "Enter") {
            event.preventDefault()
            const target = results[active]
            if (target) go(target.slug)
          }
        }}
        className="h-11 w-full rounded-full border border-line bg-canvas pr-4 pl-10 text-[15px] text-ink placeholder:text-ink-muted hover:border-line-strong focus-visible:border-brand focus-visible:bg-white focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-brand/35 [&::-webkit-search-cancel-button]:hidden"
      />
      {showList && (
        <div className="absolute inset-x-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-2xl border border-line bg-white shadow-lg">
          {results.length > 0 ? (
            <ul id={listId} role="listbox" aria-label="Hasil pencarian layanan" className="max-h-80 overflow-auto p-1.5">
              {results.map((service, index) => (
                <li
                  key={service.slug}
                  id={`${id}-opt-${index}`}
                  role="option"
                  aria-selected={index === active}
                  tabIndex={-1}
                  onMouseEnter={() => setActive(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => go(service.slug)}
                  className="flex min-h-11 cursor-pointer flex-col justify-center rounded-xl px-3 py-2 aria-selected:bg-brand-soft"
                >
                  <span className="text-sm font-semibold text-ink">{service.name}</span>
                  <span className="text-[13px] text-ink-muted">{service.description}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p id={listId} role="status" className="px-4 py-3 text-sm text-ink-muted">
              Tidak ada layanan untuk &ldquo;{query.trim()}&rdquo;. Coba kata lain, misalnya <strong className="text-ink">pulsa</strong> atau <strong className="text-ink">token</strong>.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
