import { Logo } from "@/components/layout/logo"
import { NotFoundMessage } from "@/components/layout/not-found-message"

// Addresses that match no route. Next sends this file with every page, so it carries the logo only:
// the full header and footer here added 32 KB of HTML to the homepage.
export default function NotFound() {
  return (
    <>
      <header className="border-b border-line bg-white px-4 py-2.5 sm:px-6">
        <Logo />
      </header>
      <main id="konten" className="flex-1">
        <NotFoundMessage />
      </main>
    </>
  )
}
