import { redirect } from "next/navigation"

// Checkout always belongs to an order (/checkout/<orderId>). Without one, send the visitor to the buy form.
export default function Page() {
  redirect("/#beli")
}
