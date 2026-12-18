"use client"

import { useCallback, useState, type ChangeEvent } from "react"

/**
 * One phone field does not need a form library. The input stays uncontrolled, so digits typed before
 * hydration are kept, and the ref picks them up once React attaches.
 */
export function usePhoneInput(initial = "") {
  const [phone, setPhone] = useState(initial)
  const [touched, setTouched] = useState(Boolean(initial))

  const ref = useCallback((node: HTMLInputElement | null) => {
    if (node?.value) setPhone(node.value)
  }, [])

  return {
    phone,
    touched,
    inputProps: {
      ref,
      name: "phone",
      defaultValue: initial || undefined,
      onChange: (event: ChangeEvent<HTMLInputElement>) => setPhone(event.target.value),
      onBlur: () => setTouched(true),
    },
  }
}
