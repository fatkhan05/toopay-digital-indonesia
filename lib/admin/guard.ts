import "server-only"

import { auth, currentUser } from "@clerk/nextjs/server"
import { notFound, redirect } from "next/navigation"
import { cache } from "react"
import { allowedAdminEmail, isClerkConfigured } from "./access"
import { ADMIN_DENIED, ADMIN_SIGN_IN } from "./paths"

/**
 * Call this in everything that reads or changes admin data, server actions included: they are reachable
 * by a direct POST, so the check in a layout or in proxy.ts does not cover them.
 */
export const requireAdmin = cache(async (): Promise<{ email: string }> => {
  if (!isClerkConfigured()) notFound()
  const { userId } = await auth()
  if (!userId) redirect(ADMIN_SIGN_IN)
  const email = allowedAdminEmail(await currentUser())
  if (!email) redirect(ADMIN_DENIED)
  return { email }
})
