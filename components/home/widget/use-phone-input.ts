"use client"

import { useCallback, useState, type ChangeEvent } from "react"

/**
 * One phone field does not need a form library. The input stays uncontrolled, so digits typed before
 * hydration are kept, and the ref picks them up once React attaches.
 */
export function usePhoneInput() {
  const [phone, setPhone] = useState("")
  const [touched, setTouched] = useState(false)

  const ref = useCallback((node: HTMLInputElement | null) => {
    if (node?.value) setPhone(node.value)
  }, [])

  return {
    phone,
    touched,
    inputProps: {
      ref,
      name: "phone",
      onChange: (event: ChangeEvent<HTMLInputElement>) => setPhone(event.target.value),
      onBlur: () => setTouched(true),
    },
  }
}
