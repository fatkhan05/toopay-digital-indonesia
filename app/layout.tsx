import type { Metadata, Viewport } from "next"
import { Plus_Jakarta_Sans } from "next/font/google"
import { SiteFooter } from "@/components/layout/site-footer"
import { SiteHeader } from "@/components/layout/site-header"
import { ToasterHost } from "@/components/layout/toaster-host"
import { WhatsAppButton } from "@/components/layout/whatsapp-button"
import { site } from "@/data/site"
import { isProductionDeployment } from "@/lib/deployment"
import "./globals.css"

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
})

const description =
  "Beli pulsa, paket data, token listrik, dan bayar tagihan PLN, BPJS, PDAM tanpa perlu daftar akun. Nama pelanggan dan total biaya tampil sebelum Anda bayar."

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Toopay: Bayar Tagihan, Pulsa & Token PLN Tanpa Daftar Akun",
    template: "%s | Toopay",
  },
  description,
  applicationName: site.name,
  // [FAVICON] Empty icon until the real favicon exists (public/icons/README.md); avoids a 404 per page view.
  icons: { icon: "data:," },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: site.name,
    title: "Toopay: Semua Pembayaran Dalam Satu Platform",
    description,
  },
  twitter: { card: "summary_large_image" },
  // Previews: pages without their own robots setting inherit this. next.config.ts also sends X-Robots-Tag.
  ...(isProductionDeployment() ? {} : { robots: { index: false, follow: false } }),
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#konten"
          className="sr-only z-50 rounded-xl bg-brand px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Langsung ke konten
        </a>
        <SiteHeader />
        <main id="konten" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <WhatsAppButton />
        <ToasterHost />
      </body>
    </html>
  )
}
