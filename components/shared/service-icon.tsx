import { DropletIcon, Gamepad2Icon, HeartPulseIcon, SmartphoneIcon, WalletIcon, WifiIcon, ZapIcon, type LucideIcon } from "lucide-react"
import { cn } from "cn"
import type { ServiceSlug } from "@/data/products"

// PLACEHOLDER: line icons stand in for the 3D service icons until the files listed in
// public/icons/README.md exist. Each glyph names the service literally (electricity, water, ...).
const GLYPHS: Record<ServiceSlug, LucideIcon> = {
  pulsa: SmartphoneIcon,
  pln: ZapIcon,
  pdam: DropletIcon,
  bpjs: HeartPulseIcon,
  "e-wallet": WalletIcon,
  internet: WifiIcon,
  game: Gamepad2Icon,
}

export function ServiceIcon({ slug, className }: { slug: ServiceSlug; className?: string }) {
  const Glyph = GLYPHS[slug]
  return (
    <span
      data-placeholder="service-icon"
      aria-hidden="true"
      className={cn("inline-flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-brand transition-colors", className)}
    >
      <Glyph className="size-6" strokeWidth={2.25} />
    </span>
  )
}
