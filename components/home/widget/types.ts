export type WidgetSelection = {
  sku: string
  customerNo: string
  /** Game zone or server. */
  zoneId?: string
  /** Shown in the total row and the mobile buy bar, e.g. "Pulsa Telkomsel 10.000". */
  title: string
  total: number
}
