// Every bracketed value is a placeholder the owner must replace before launch.
// See the README section "Placeholder yang perlu diisi".

export type Badge = {
  id: "ssl" | "pci-dss" | "pse-komdigi"
  label: string
  /** Show only certifications Toopay actually holds. */
  enabled: boolean
  /** Public verification link, e.g. the PSE registry entry. */
  href?: string
}

export type SocialLink = {
  id: "instagram" | "facebook" | "youtube" | "tiktok"
  label: string
  /** Leave null until the account exists: links without an href are not rendered. */
  href: string | null
}

const badges: Badge[] = [
  { id: "ssl", label: "SSL", enabled: false },
  { id: "pci-dss", label: "PCI DSS", enabled: false },
  { id: "pse-komdigi", label: "Terdaftar PSE Komdigi", enabled: false },
]

const social: SocialLink[] = [
  { id: "instagram", label: "Instagram", href: null },
  { id: "facebook", label: "Facebook", href: null },
  { id: "youtube", label: "YouTube", href: null },
  { id: "tiktok", label: "TikTok", href: null },
]

export const site = {
  name: "Toopay",
  tagline: "Lebih mudah, lebih dekat",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  legalName: "PT [NAMA PERUSAHAAN]",
  address: "[ALAMAT KANTOR LENGKAP: jalan, nomor, kelurahan, kecamatan, kota, kode pos]",
  email: "[EMAIL CS]",
  operatingHours: "[JAM OPERASIONAL CS]",
  csResponseMinutes: "[x]",
  paymentPartner: "[PAYMENT_PARTNER]",
  refundDays: "[x]",
  /** Longest a paid order may stay "Diproses" before the supplier settles it, shown when processing is slow. */
  processingMaxHours: "[x]",

  /** Daftar/Masuk stay hidden until accounts exist: the site is guest checkout first. */
  authEnabled: false,
  /** The newsletter route is a mock that stores nothing, so production hides the form. */
  newsletterEnabled: false,
  /**
   * Promo banner, copy-code button and the "Promo" nav link. Off until checkout can validate a code
   * (Phase 3 backlog): a code nobody can redeem must not be shown to real buyers. Development still shows them.
   */
  promosEnabled: false,
  /**
   * Voucher Game: homepage card, /produk/game and every link to it. Off until game products and a way
   * to buy them exist; until then the card would lead to a page that cannot sell anything. Development still shows it.
   */
  gameEnabled: false,

  badges,
  social,
}

/** Digits only, international format without "+", e.g. 6281234567890. */
export function getWhatsAppNumber(): string | null {
  const raw = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "")
  return raw && raw.length >= 10 ? raw : null
}

export function getWhatsAppUrl(message?: string): string | null {
  const number = getWhatsAppNumber()
  if (!number) return null
  const text = message ? `?text=${encodeURIComponent(message)}` : ""
  return `https://wa.me/${number}${text}`
}

export function formatWhatsAppDisplay(number: string): string {
  const local = number.startsWith("62") ? `0${number.slice(2)}` : number
  return local.replace(/(\d{4})(\d{4})(\d+)/, "$1-$2-$3")
}

/** Shown in non-production builds only, so unfinished content never reaches real users. */
export const isDevelopment = process.env.NODE_ENV !== "production"
