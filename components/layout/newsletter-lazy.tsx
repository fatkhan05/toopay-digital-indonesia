"use client"

import dynamic from "next/dynamic"

// The form pulls in react-hook-form and zod. Loading it through dynamic() keeps that code out of every
// page's initial bundle, and out of production entirely while the newsletter is switched off.
const NewsletterForm = dynamic(() => import("./newsletter-form").then((mod) => mod.NewsletterForm), {
  loading: () => <div aria-hidden="true" className="h-[6.25rem]" />,
})

export function NewsletterLazy({ isTestMode }: { isTestMode: boolean }) {
  return <NewsletterForm isTestMode={isTestMode} />
}
