import type { OrderRow, MaterialRow, OrderStatus, Priority } from "@/lib/types/database"

export type Order = {
  id: string
  dbId: number
  product: string
  quantity: number
  startDate: string
  priority: Priority
  status: OrderStatus
  team: string
}

export type Material = {
  id: string
  dbId: number
  name: string
  category: string
  currentStock: number
  minStock: number
  maxStock: number
  unit: string
  usedInProduction: number
}

export function orderRowToOrder(row: OrderRow): Order {
  return {
    id: row.code,
    dbId: row.id,
    product: row.product,
    quantity: row.quantity,
    startDate: row.start_date,
    priority: row.priority as Priority,
    status: row.status as OrderStatus,
    team: row.team,
  }
}

export function materialRowToMaterial(row: MaterialRow): Material {
  return {
    id: row.code,
    dbId: row.id,
    name: row.name,
    category: row.category,
    currentStock: Number(row.current_stock),
    minStock: Number(row.min_stock),
    maxStock: Number(row.max_stock),
    unit: row.unit,
    usedInProduction: Number(row.used_in_production),
  }
}
