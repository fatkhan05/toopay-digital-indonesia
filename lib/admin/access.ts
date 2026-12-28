// Who may open /admin. Pure, so the rules are unit-tested without Clerk.
//
// Signing in proves who someone is, not that they work here: a Clerk app accepts sign-ups by default.
// Access therefore needs a verified email listed in ADMIN_EMAILS. An empty list lets nobody in.

type Env = Record<string, string | undefined>

export type AdminCandidate = {
  primaryEmailAddress: { emailAddress: string; verification: { status: string } | null } | null
}

export function isClerkConfigured(env: Env = process.env): boolean {
  return Boolean(env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && env.CLERK_SECRET_KEY)
}

export function adminEmails(env: Env = process.env): string[] {
  return (env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
}

/** The admin's email when access is allowed, otherwise null. */
export function allowedAdminEmail(user: AdminCandidate | null, env: Env = process.env): string | null {
  const primary = user?.primaryEmailAddress
  if (!primary || primary.verification?.status !== "verified") return null
  const email = primary.emailAddress.trim().toLowerCase()
  return adminEmails(env).includes(email) ? email : null
}
