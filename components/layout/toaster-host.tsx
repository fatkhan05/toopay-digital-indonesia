"use client"

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { TOASTER_REQUEST } from "@/lib/toast"

const ToasterMount = dynamic(() => import("./toaster-mount").then((mod) => mod.ToasterMount))

/** Renders nothing until lib/toast.ts asks for the toaster. */
export function ToasterHost() {
  const [requested, setRequested] = useState(false)

  useEffect(() => {
    const request = () => setRequested(true)
    window.addEventListener(TOASTER_REQUEST, request)
    return () => window.removeEventListener(TOASTER_REQUEST, request)
  }, [])

  return requested ? <ToasterMount /> : null
}
