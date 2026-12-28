import { SiteFooter } from "./site-footer"
import { SiteHeader } from "./site-header"
import { SkipLink } from "./skip-link"
import { ToasterHost } from "./toaster-host"
import { WhatsAppButton } from "./whatsapp-button"

/** Header, footer and support button of the public site. /admin has its own shell. */
export function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipLink />
      <SiteHeader />
      <main id="konten" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <WhatsAppButton />
      <ToasterHost />
    </>
  )
}
