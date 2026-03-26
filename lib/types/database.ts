export type OrderStatus = "Pendiente" | "En Proceso" | "Terminado"
export type Priority = "Alta" | "Media" | "Baja"

export type OrderRow = {
  id: number
  code: string
  product: string
  quantity: number
  start_date: string
  priority: string
  status: string
  team: string
  created_at: string
}

export type MaterialRow = {
  id: number
  code: string
  name: string
  category: string
  current_stock: number
  min_stock: number
  max_stock: number
  unit: string
  used_in_production: number
}

export type CompanySettingsRow = {
  id: number
  company_name: string
  ruc: string
  address: string
  phone: string
  notify_low_stock: boolean
  notify_order_complete: boolean
  notify_daily_report: boolean
  updated_at: string | null
}
