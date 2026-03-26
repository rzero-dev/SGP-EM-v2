"use client"

import { useCallback, useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Plus, Search, MoreHorizontal, Filter, Trash2, Pencil } from "lucide-react"
import { toast } from "sonner"
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client"
import type { MaterialRow, OrderRow } from "@/lib/types/database"
import type { Material, Order } from "@/lib/supabase/mappers"
import { materialRowToMaterial, orderRowToOrder } from "@/lib/supabase/mappers"
import { Checkbox } from "@/components/ui/checkbox"

type OrderStatus = Order["status"]

const products = [
  "Sofa Modular 3 Plazas",
  "Mesa de Comedor Rectangular",
  "Escritorio Ejecutivo",
  "Silla Ergonomica Premium",
  "Estante Modular",
  "Cama King Size",
  "Mesa de Centro",
  "Armario 3 Puertas",
]

const teams = ["Equipo A", "Equipo B", "Equipo C"]

function StatusBadge({ status }: { status: OrderStatus }) {
  const styles = {
    Pendiente: "bg-muted text-muted-foreground",
    "En Proceso": "bg-info/15 text-info",
    Terminado: "bg-success/15 text-success",
  }

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${styles[status]}`}>
      {status}
    </span>
  )
}

function PriorityBadge({ priority }: { priority: Order["priority"] }) {
  const styles = {
    Alta: "bg-destructive/15 text-destructive",
    Media: "bg-warning/15 text-warning-foreground",
    Baja: "bg-muted text-muted-foreground",
  }

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${styles[priority]}`}>
      {priority}
    </span>
  )
}

export function Orders() {
  const supabaseConfigured = isSupabaseConfigured()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(() => supabaseConfigured)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [materials, setMaterials] = useState<Material[]>([])
  const [materialsLoading, setMaterialsLoading] = useState(false)
  const [materialsSearch, setMaterialsSearch] = useState("")
  const [newOrder, setNewOrder] = useState({
    product: "",
    quantity: 1,
    priority: "Media" as Order["priority"],
    team: "",
  })
  const [selectedMaterials, setSelectedMaterials] = useState<
    Record<number, { material: Material; usedQty: number }>
  >({})
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [editingOrder, setEditingOrder] = useState<Order | null>(null)
  const [editOrder, setEditOrder] = useState({
    product: "",
    quantity: 1,
    priority: "Media" as Order["priority"],
    status: "Pendiente" as OrderStatus,
    team: "",
    startDate: "",
  })

  const fetchOrders = useCallback(async () => {
    const supabase = getSupabaseBrowserClient()
    if (!supabase) {
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })

    if (error) {
      toast.error("No se pudieron cargar las ordenes", { description: error.message })
      setOrders([])
    } else {
      setOrders((data as OrderRow[]).map(orderRowToOrder))
    }
    setLoading(false)
  }, [])

  const fetchMaterialsForForm = useCallback(async () => {
    const supabase = getSupabaseBrowserClient()
    if (!supabase) return

    setMaterialsLoading(true)
    const { data, error } = await supabase
      .from("materials")
      .select("*")
      .order("name")

    if (error) {
      toast.error("No se pudieron cargar los materiales", { description: error.message })
      setMaterials([])
    } else {
      setMaterials((data as MaterialRow[]).map(materialRowToMaterial))
    }
    setMaterialsLoading(false)
  }, [])

  const handleDeleteOrder = useCallback(
    async (order: Order) => {
      const confirmed = window.confirm(
        "¿Estás seguro de que deseas eliminar este registro?"
      )
      if (!confirmed) return

      const supabase = getSupabaseBrowserClient()
      if (!supabase) {
        toast.error("Supabase no esta configurado")
        return
      }

      const { error } = await supabase.from("orders").delete().eq("id", order.dbId)

      if (error) {
        toast.error("No se pudo eliminar la orden", { description: error.message })
        return
      }

      toast.success("Orden eliminada")
      void Promise.resolve().then(() => fetchOrders())
    },
    [fetchOrders]
  )

  const handleOpenEdit = useCallback((order: Order) => {
    setEditingOrder(order)
    setEditOrder({
      product: order.product,
      quantity: order.quantity,
      priority: order.priority,
      status: order.status,
      team: order.team,
      startDate: order.startDate,
    })
    setIsEditOpen(true)
  }, [])

  const handleSaveEdit = useCallback(async () => {
    if (!editingOrder) return
    const supabase = getSupabaseBrowserClient()
    if (!supabase) {
      toast.error("Supabase no esta configurado")
      return
    }

    const { error } = await supabase
      .from("orders")
      .update({
        product: editOrder.product,
        quantity: editOrder.quantity,
        priority: editOrder.priority,
        status: editOrder.status,
        team: editOrder.team,
        start_date: editOrder.startDate,
      })
      .eq("id", editingOrder.dbId)

    if (error) {
      toast.error("No se pudo guardar la orden", { description: error.message })
      return
    }

    toast.success("Orden actualizada")
    setIsEditOpen(false)
    setEditingOrder(null)
    void Promise.resolve().then(() => fetchOrders())
    window.dispatchEvent(new CustomEvent("sgp:orders-updated"))
  }, [editOrder, editingOrder, fetchOrders])

  useEffect(() => {
    if (!supabaseConfigured) {
      toast.error("Configura Supabase", {
        description: "Crea .env.local con NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY",
      })
      return
    }
    void Promise.resolve().then(() => fetchOrders())
  }, [fetchOrders, supabaseConfigured])

  useEffect(() => {
    if (!supabaseConfigured) return
    if (!isCreateOpen) return
    void Promise.resolve().then(() => fetchMaterialsForForm())
  }, [fetchMaterialsForForm, isCreateOpen, supabaseConfigured])

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.product.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.id.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === "all" || order.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const handleCreateOrder = async () => {
    if (!newOrder.product || !newOrder.team) return
    const supabase = getSupabaseBrowserClient()
    if (!supabase) {
      toast.error("Supabase no esta configurado")
      return
    }

    const orderProduct = newOrder.product
    const orderTeam = newOrder.team
    const orderQuantity = newOrder.quantity
    const orderPriority = newOrder.priority

    const selected = Object.values(selectedMaterials)
    if (selected.length === 0) {
      toast.error("Selecciona al menos un material")
      return
    }

    for (const { material, usedQty } of selected) {
      if (!Number.isFinite(usedQty) || usedQty <= 0) {
        toast.error("Cantidad inválida", {
          description: `Ingresa la cantidad a usar para ${material.name}`,
        })
        return
      }
      if (usedQty > material.currentStock) {
        toast.error("Stock insuficiente", {
          description: `${material.name}: stock ${material.currentStock} ${material.unit}, intentas usar ${usedQty} ${material.unit}`,
        })
        return
      }
    }

    const today = new Date().toISOString().slice(0, 10)
    const { data: insertedOrder, error: insertError } = await supabase
      .from("orders")
      .insert({
        product: orderProduct,
        quantity: orderQuantity,
        start_date: today,
        priority: orderPriority,
        status: "Pendiente",
        team: orderTeam,
      })
      .select("id")
      .single()

    if (insertError) {
      toast.error("No se pudo crear la orden", { description: insertError.message })
      return
    }

    // Descuento de inventario según selección manual en el formulario.
    const updatedBefore: Array<{
      id: number
      previousStock: number
      previousUsedInProduction: number
    }> = []
    let inventoryUpdateOk = true

    for (const { material, usedQty } of selected) {
      // Re-validar con stock actual en BD (evita guardar si alguien ya consumió stock).
      const { data: matData, error: matError } = await supabase
        .from("materials")
        .select("current_stock, used_in_production")
        .eq("id", material.dbId)
        .maybeSingle()

      if (matError || !matData) {
        inventoryUpdateOk = false
        toast.error("No se pudo validar stock", { description: matError?.message })
        break
      }

      const currentStock = Number((matData as any).current_stock)
      const usedInProduction = Number((matData as any).used_in_production ?? 0)
      if (!Number.isFinite(currentStock)) {
        inventoryUpdateOk = false
        toast.error("Stock inválido en base de datos")
        break
      }
      if (!Number.isFinite(usedInProduction)) {
        inventoryUpdateOk = false
        toast.error("Valor inválido de usado en producción")
        break
      }
      if (usedQty > currentStock) {
        inventoryUpdateOk = false
        toast.error("Stock insuficiente", {
          description: `${material.name}: stock ${currentStock} ${material.unit}, intentas usar ${usedQty} ${material.unit}`,
        })
        break
      }

      const newStock = currentStock - usedQty
      const newUsedInProduction = usedInProduction + usedQty
      updatedBefore.push({
        id: material.dbId,
        previousStock: currentStock,
        previousUsedInProduction: usedInProduction,
      })

      const { error: updateError } = await supabase
        .from("materials")
        .update({
          current_stock: newStock,
          used_in_production: newUsedInProduction,
        })
        .eq("id", material.dbId)

      if (updateError) {
        inventoryUpdateOk = false
        toast.error("No se pudo descontar stock", { description: updateError.message })
        break
      }
    }

    if (!inventoryUpdateOk) {
      // Best-effort rollback (reponer stocks y borrar la orden recién creada).
      for (const { id, previousStock, previousUsedInProduction } of updatedBefore) {
        await supabase
          .from("materials")
          .update({
            current_stock: previousStock,
            used_in_production: previousUsedInProduction,
          })
          .eq("id", id)
      }
      if (insertedOrder?.id) {
        await supabase.from("orders").delete().eq("id", insertedOrder.id)
      }
      return
    }

    toast.success("Orden creada y stock actualizado")
    window.dispatchEvent(new CustomEvent("sgp:materials-updated"))
    window.dispatchEvent(new CustomEvent("sgp:orders-updated"))

    setNewOrder({ product: "", quantity: 1, priority: "Media", team: "" })
    setSelectedMaterials({})
    setMaterialsSearch("")
    setIsCreateOpen(false)
    void fetchOrders()
  }

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    const supabase = getSupabaseBrowserClient()
    if (!supabase) {
      toast.error("Supabase no esta configurado")
      return
    }

    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("code", orderId)

    if (error) {
      toast.error("No se pudo actualizar el estado", { description: error.message })
      return
    }

    void fetchOrders()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Ordenes de Produccion</h1>
          <p className="text-muted-foreground">
            Gestiona todas las ordenes de fabricacion
          </p>
        </div>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" disabled={!isSupabaseConfigured()}>
              <Plus className="w-4 h-4" />
              Nueva Orden
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Crear Nueva Orden</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="product">Producto</Label>
                <Select
                  value={newOrder.product}
                  onValueChange={(value) =>
                    setNewOrder({ ...newOrder, product: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar producto" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((product) => (
                      <SelectItem key={product} value={product}>
                        {product}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Cantidad</Label>
                <Input
                  id="quantity"
                  type="number"
                  min={1}
                  value={newOrder.quantity}
                  onChange={(e) =>
                    setNewOrder({ ...newOrder, quantity: parseInt(e.target.value) || 1 })
                  }
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="priority">Prioridad</Label>
                <Select
                  value={newOrder.priority}
                  onValueChange={(value) =>
                    setNewOrder({ ...newOrder, priority: value as Order["priority"] })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar prioridad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Alta">Alta</SelectItem>
                    <SelectItem value="Media">Media</SelectItem>
                    <SelectItem value="Baja">Baja</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="team">Equipo Asignado</Label>
                <Select
                  value={newOrder.team}
                  onValueChange={(value) => setNewOrder({ ...newOrder, team: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar equipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {teams.map((team) => (
                      <SelectItem key={team} value={team}>
                        {team}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 pt-2 border-t border-border">
                <Label>Materiales a usar</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar material..."
                    value={materialsSearch}
                    onChange={(e) => setMaterialsSearch(e.target.value)}
                    className="pl-10"
                    disabled={materialsLoading}
                  />
                </div>

                <div className="max-h-44 overflow-auto rounded-md border border-border">
                  {materialsLoading ? (
                    <div className="p-3 text-sm text-muted-foreground">Cargando materiales...</div>
                  ) : (
                    materials
                      .filter((m) =>
                        m.name.toLowerCase().includes(materialsSearch.toLowerCase())
                      )
                      .slice(0, 50)
                      .map((m) => {
                        const checked = Boolean(selectedMaterials[m.dbId])
                        return (
                          <label
                            key={m.dbId}
                            className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-secondary/50 cursor-pointer"
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={(v) => {
                                const next = { ...selectedMaterials }
                                if (v) next[m.dbId] = { material: m, usedQty: 0 }
                                else delete next[m.dbId]
                                setSelectedMaterials(next)
                              }}
                            />
                            <span className="flex-1">
                              {m.name}{" "}
                              <span className="text-muted-foreground">
                                (stock: {m.currentStock} {m.unit})
                              </span>
                            </span>
                          </label>
                        )
                      })
                  )}
                </div>

                {Object.values(selectedMaterials).length > 0 && (
                  <div className="space-y-3 pt-2">
                    {Object.values(selectedMaterials).map(({ material, usedQty }) => (
                      <div key={material.dbId} className="flex items-center gap-3">
                        <div className="flex-1">
                          <p className="text-sm font-medium">{material.name}</p>
                          <p className="text-xs text-muted-foreground">
                            Stock: {material.currentStock} {material.unit}
                          </p>
                        </div>
                        <div className="w-32">
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            value={usedQty}
                            onChange={(e) => {
                              const next = { ...selectedMaterials }
                              next[material.dbId] = {
                                material,
                                usedQty: parseFloat(e.target.value) || 0,
                              }
                              setSelectedMaterials(next)
                            }}
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">
                            {material.unit}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancelar</Button>
              </DialogClose>
              <Button onClick={() => void handleCreateOrder()}>Crear Orden</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Editar Orden</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Producto</Label>
                <Select
                  value={editOrder.product}
                  onValueChange={(value) => setEditOrder({ ...editOrder, product: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar producto" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((product) => (
                      <SelectItem key={product} value={product}>
                        {product}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Cantidad</Label>
                  <Input
                    type="number"
                    min={1}
                    value={editOrder.quantity}
                    onChange={(e) =>
                      setEditOrder({
                        ...editOrder,
                        quantity: parseInt(e.target.value) || 1,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Fecha Inicio</Label>
                  <Input
                    type="date"
                    value={editOrder.startDate}
                    onChange={(e) => setEditOrder({ ...editOrder, startDate: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Prioridad</Label>
                <Select
                  value={editOrder.priority}
                  onValueChange={(value) =>
                    setEditOrder({ ...editOrder, priority: value as Order["priority"] })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar prioridad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Alta">Alta</SelectItem>
                    <SelectItem value="Media">Media</SelectItem>
                    <SelectItem value="Baja">Baja</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Estado</Label>
                <Select
                  value={editOrder.status}
                  onValueChange={(value) =>
                    setEditOrder({ ...editOrder, status: value as OrderStatus })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pendiente">Pendiente</SelectItem>
                    <SelectItem value="En Proceso">En Proceso</SelectItem>
                    <SelectItem value="Terminado">Terminado</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Equipo</Label>
                <Select
                  value={editOrder.team}
                  onValueChange={(value) => setEditOrder({ ...editOrder, team: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar equipo" />
                  </SelectTrigger>
                  <SelectContent>
                    {teams.map((team) => (
                      <SelectItem key={team} value={team}>
                        {team}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Cancelar</Button>
              </DialogClose>
              <Button onClick={() => void handleSaveEdit()}>Guardar Cambios</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por ID o producto..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filtrar por estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="Pendiente">Pendiente</SelectItem>
                <SelectItem value="En Proceso">En Proceso</SelectItem>
                <SelectItem value="Terminado">Terminado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Cargando ordenes...</div>
          ) : (
            <>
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
                        Cantidad
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                        Fecha Inicio
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                        Prioridad
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                        Estado
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">
                        Equipo
                      </th>
                      <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="border-b border-border last:border-0 hover:bg-secondary/50 transition-colors"
                      >
                        <td className="py-3 px-4 text-sm font-mono">{order.id}</td>
                        <td className="py-3 px-4 text-sm font-medium">{order.product}</td>
                        <td className="py-3 px-4 text-sm">{order.quantity}</td>
                        <td className="py-3 px-4 text-sm text-muted-foreground">
                          {order.startDate}
                        </td>
                        <td className="py-3 px-4">
                          <PriorityBadge priority={order.priority} />
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="py-3 px-4 text-sm">{order.team}</td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => void handleStatusChange(order.id, "Pendiente")}
                                  disabled={order.status === "Pendiente"}
                                >
                                  Marcar como Pendiente
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => void handleStatusChange(order.id, "En Proceso")}
                                  disabled={order.status === "En Proceso"}
                                >
                                  Marcar como En Proceso
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => void handleStatusChange(order.id, "Terminado")}
                                  disabled={order.status === "Terminado"}
                                >
                                  Marcar como Terminado
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>

                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleOpenEdit(order)}
                              className="text-muted-foreground hover:text-foreground"
                              aria-label="Editar orden"
                              disabled={loading}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => void handleDeleteOrder(order)}
                              className="text-destructive hover:text-destructive"
                              aria-label="Eliminar orden"
                              disabled={loading}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredOrders.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  No se encontraron ordenes con los criterios de busqueda
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Flujo de Estados</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <div className="flex items-center gap-3 p-4 rounded-lg bg-muted">
              <div className="w-3 h-3 rounded-full bg-muted-foreground" />
              <span className="text-sm font-medium">Pendiente</span>
            </div>
            <div className="hidden sm:block text-muted-foreground">→</div>
            <div className="flex items-center gap-3 p-4 rounded-lg bg-info/15">
              <div className="w-3 h-3 rounded-full bg-info" />
              <span className="text-sm font-medium text-info">En Proceso</span>
            </div>
            <div className="hidden sm:block text-muted-foreground">→</div>
            <div className="flex items-center gap-3 p-4 rounded-lg bg-success/15">
              <div className="w-3 h-3 rounded-full bg-success" />
              <span className="text-sm font-medium text-success">Terminado</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
