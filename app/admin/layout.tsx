import type { Metadata } from "next"
import { idID } from "@clerk/localizations/id-ID"
import { ClerkProvider } from "@clerk/nextjs"
import { SetupNotice } from "@/components/admin/setup-notice"
import { SkipLink } from "@/components/layout/skip-link"
import { ToasterHost } from "@/components/layout/toaster-host"
import { isClerkConfigured } from "@/lib/admin/access"
import { ADMIN_HOME, ADMIN_SIGN_IN } from "@/lib/admin/paths"
import { privatePage } from "@/lib/routes"

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin Toopay" },
  description: "Halaman pengelola Toopay.",
  robots: privatePage,
}

// Clerk loads here and not in the root layout, so buyer pages carry none of its script.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipLink />
      {isClerkConfigured() ? (
        <ClerkProvider
          localization={idID}
          signInUrl={ADMIN_SIGN_IN}
          signInFallbackRedirectUrl={ADMIN_HOME}
          afterSignOutUrl={ADMIN_SIGN_IN}
          appearance={{ variables: { colorPrimary: "var(--primary)", colorForeground: "var(--foreground)", fontFamily: "inherit", borderRadius: "0.75rem" } }}
        >
          {children}
        </ClerkProvider>
      ) : (
        <SetupNotice />
      )}
      <ToasterHost />
    </>
  )
}
