import type { ComponentProps } from "react"

/**
 * A form that only JavaScript submits. React renders a function `action` as an inert `javascript:` URL,
 * so pressing Enter or a submit button before hydration does nothing. A plain <form> would instead send a
 * native GET and put the typed phone or customer number in the URL. After hydration the onSubmit handler
 * calls preventDefault (react-hook-form's handleSubmit does), and React skips the action.
 */
export function ClientForm(props: Omit<ComponentProps<"form">, "action" | "method">) {
  return <form {...props} action={ignoreAction} />
}

function ignoreAction() {}
