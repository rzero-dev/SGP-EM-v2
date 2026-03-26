"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
} from "lucide-react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts"
import { toast } from "sonner"
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client"
import type { MaterialRow, OrderRow } from "@/lib/types/database"
import { materialRowToMaterial, orderRowToOrder } from "@/lib/supabase/mappers"
import type { Material, Order } from "@/lib/supabase/mappers"

const weekdayOrder = [1, 2, 3, 4, 5, 6, 0]
const weekdayLabels = ["Lun", "Mar", "Mie", "Jue", "Vie", "Sab", "Dom"]

function buildWeeklyByWeekday(orders: Order[]) {
  const counts = weekdayOrder.map(() => ({ ordenes: 0, completadas: 0 }))
  const indexByDow = new Map(weekdayOrder.map((dow, i) => [dow, i]))

  for (const o of orders) {
    const d = new Date(o.startDate + "T12:00:00")
    const dow = d.getDay()
    const idx = indexByDow.get(dow)
    if (idx === undefined) continue
    counts[idx].ordenes += 1
    if (o.status === "Terminado") counts[idx].completadas += 1
  }

  return weekdayLabels.map((name, i) => ({
    name,
    ordenes: counts[i].ordenes,
    completadas: counts[i].completadas,
  }))
}

interface MetricCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  trend?: string
  variant?: "default" | "warning" | "success" | "info"
}

function MetricCard({ title, value, icon, trend, variant = "default" }: MetricCardProps) {
  const variantStyles = {
    default: "border-border",
    warning: "border-l-4 border-l-warning",
    success: "border-l-4 border-l-success",
    info: "border-l-4 border-l-info",
  }

  return (
    <Card className={variantStyles[variant]}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold">{value}</p>
            {trend && (
              <p className="text-xs text-success flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                {trend}
              </p>
            )}
          </div>
          <div className="p-3 rounded-lg bg-secondary">{icon}</div>
        </div>
      </CardContent>
    </Card>
  )
}

function StatusBadge({ status }: { status: string }) {
  const styles = {
    Pendiente: "bg-muted text-muted-foreground",
    "En Proceso": "bg-info/15 text-info",
    Terminado: "bg-success/15 text-success",
  }

  return (
    <span
      className={`px-2.5 py-1 rounded-full text-xs font-medium ${
        styles[status as keyof typeof styles] || styles.Pendiente
      }`}
    >
      {status}
    </span>
  )
}

function PriorityBadge({ priority }: { priority: string }) {
  const styles = {
    Alta: "text-destructive",
    Media: "text-warning",
    Baja: "text-muted-foreground",
  }

  return (
    <span className={`text-xs font-medium ${styles[priority as keyof typeof styles]}`}>
      {priority}
    </span>
  )
}

export function Dashboard() {
  const supabaseConfigured = isSupabaseConfigured()
  const [orders, setOrders] = useState<Order[]>([])
  const [materials, setMaterials] = useState<Material[]>([])
  const [loading, setLoading] = useState(() => supabaseConfigured)

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient()
    if (!supabase) {
      setLoading(false)
      return
    }
    setLoading(true)
    const [ordRes, matRes] = await Promise.all([
      supabase.from("orders").select("*").order("created_at", { ascending: false }),
      supabase.from("materials").select("*"),
    ])

    if (ordRes.error) {
      toast.error("No se pudieron cargar las ordenes", { description: ordRes.error.message })
      setOrders([])
    } else {
      setOrders((ordRes.data as OrderRow[]).map(orderRowToOrder))
    }

    if (matRes.error) {
      toast.error("No se pudo cargar el inventario", { description: matRes.error.message })
      setMaterials([])
    } else {
      setMaterials((matRes.data as MaterialRow[]).map(materialRowToMaterial))
    }

    setLoading(false)
  }, [])

  useEffect(() => {
    if (!supabaseConfigured) {
      toast.error("Configura Supabase", {
        description: "Crea .env.local con NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY",
      })
      return
    }
    void Promise.resolve().then(() => load())
  }, [load, supabaseConfigured])

  useEffect(() => {
    const onUpdated = () => {
      if (!supabaseConfigured) return
      void Promise.resolve().then(() => load())
    }
    window.addEventListener("sgp:materials-updated", onUpdated as EventListener)
    window.addEventListener("sgp:orders-updated", onUpdated as EventListener)
    return () => {
      window.removeEventListener("sgp:materials-updated", onUpdated as EventListener)
      window.removeEventListener("sgp:orders-updated", onUpdated as EventListener)
    }
  }, [load, supabaseConfigured])

  const weeklyData = useMemo(() => buildWeeklyByWeekday(orders), [orders])

  const totalOrders = orders.length
  const inProgress = orders.filter((o) => o.status === "En Proceso").length
  const completed = orders.filter((o) => o.status === "Terminado").length
  const lowStockCount = materials.filter((m) => m.currentStock < m.minStock).length

  const recentOrders = useMemo(() => orders.slice(0, 4), [orders])

  const lowStockItems = useMemo(
    () =>
      materials
        .filter((m) => m.currentStock < m.minStock)
        .slice(0, 5)
        .map((m) => ({
          name: m.name,
          stock: m.currentStock,
          unit: m.unit,
        })),
    [materials]
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">
          Bienvenido al sistema de gestion de produccion
        </p>
      </div>

      {loading && (
        <p className="text-sm text-muted-foreground">Cargando datos...</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Ordenes"
          value={loading ? "—" : totalOrders}
          icon={<ClipboardList className="w-5 h-5 text-primary" />}
          trend={totalOrders > 0 ? "Datos desde Supabase" : undefined}
        />
        <MetricCard
          title="En Proceso"
          value={loading ? "—" : inProgress}
          icon={<Clock className="w-5 h-5 text-info" />}
          variant="info"
        />
        <MetricCard
          title="Completadas"
          value={loading ? "—" : completed}
          icon={<CheckCircle2 className="w-5 h-5 text-success" />}
          variant="success"
        />
        <MetricCard
          title="Alerta Stock Bajo"
          value={loading ? "—" : lowStockCount}
          icon={<AlertTriangle className="w-5 h-5 text-warning" />}
          variant="warning"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Produccion por dia de la semana</CardTitle>
            <p className="text-sm text-muted-foreground">
              Distribucion de ordenes segun fecha de inicio (todos los registros)
            </p>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12 }}
                    className="text-muted-foreground"
                  />
                  <YAxis tick={{ fontSize: 12 }} className="text-muted-foreground" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar dataKey="ordenes" name="Ordenes" radius={[4, 4, 0, 0]}>
                    {weeklyData.map((_, index) => (
                      <Cell key={`cell-o-${index}`} fill="hsl(var(--chart-1))" />
                    ))}
                  </Bar>
                  <Bar dataKey="completadas" name="Completadas" radius={[4, 4, 0, 0]}>
                    {weeklyData.map((_, index) => (
                      <Cell key={`cell-c-${index}`} fill="hsl(var(--chart-2))" />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-warning" />
              Stock Bajo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {lowStockItems.length === 0 && !loading ? (
                <p className="text-sm text-muted-foreground">Sin alertas de stock bajo</p>
              ) : (
                lowStockItems.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between p-3 rounded-lg bg-warning/10 border border-warning/20"
                  >
                    <span className="text-sm font-medium">{item.name}</span>
                    <span className="text-sm text-muted-foreground">
                      {item.stock} {item.unit}
                    </span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Ordenes Recientes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    ID
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Producto
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Estado
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                    Prioridad
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-border last:border-0 hover:bg-secondary/50 transition-colors"
                  >
                    <td className="py-3 px-4 text-sm font-mono">{order.id}</td>
                    <td className="py-3 px-4 text-sm">{order.product}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="py-3 px-4">
                      <PriorityBadge priority={order.priority} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!loading && recentOrders.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No hay ordenes registradas
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
