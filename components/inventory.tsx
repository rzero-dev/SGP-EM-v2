"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Search, Package, AlertTriangle, TrendingDown, Plus, Trash2, Pencil } from "lucide-react"
import { toast } from "sonner"
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import type { MaterialRow } from "@/lib/types/database"
import type { Material } from "@/lib/supabase/mappers"
import { materialRowToMaterial } from "@/lib/supabase/mappers"

function StockIndicator({ material }: { material: Material }) {
  const percentage = (material.currentStock / material.maxStock) * 100
  const isLow = material.currentStock < material.minStock

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className={isLow ? "text-destructive font-medium" : "text-muted-foreground"}>
          {material.currentStock} {material.unit}
        </span>
        <span className="text-muted-foreground">
          Max: {material.maxStock} {material.unit}
        </span>
      </div>
      <Progress
        value={percentage}
        className={`h-2 ${isLow ? "[&>div]:bg-destructive" : "[&>div]:bg-success"}`}
      />
    </div>
  )
}

export function Inventory() {
  const supabaseConfigured = isSupabaseConfigured()
  const [materials, setMaterials] = useState<Material[]>([])
  const [loading, setLoading] = useState(() => supabaseConfigured)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("Todos")
  const [newMaterial, setNewMaterial] = useState({
    name: "",
    category: "",
    currentStock: 0,
    minStock: 0,
    maxStock: 0,
    unit: "",
  })
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null)
  const [editMaterial, setEditMaterial] = useState({
    name: "",
    category: "",
    currentStock: 0,
    minStock: 0,
    maxStock: 0,
    unit: "",
    usedInProduction: 0,
  })

  const fetchMaterials = useCallback(async () => {
    const supabase = getSupabaseBrowserClient()
    if (!supabase) {
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error } = await supabase.from("materials").select("*").order("name")

    if (error) {
      toast.error("No se pudo cargar el inventario", { description: error.message })
      setMaterials([])
    } else {
      setMaterials((data as MaterialRow[]).map(materialRowToMaterial))
    }
    setLoading(false)
  }, [])

  const handleDeleteMaterial = useCallback(
    async (material: Material) => {
      const confirmed = window.confirm(
        "¿Estás seguro de que deseas eliminar este registro?"
      )
      if (!confirmed) return

      const supabase = getSupabaseBrowserClient()
      if (!supabase) {
        toast.error("Supabase no esta configurado")
        return
      }

      const { error } = await supabase
        .from("materials")
        .delete()
        .eq("id", material.dbId)

      if (error) {
        toast.error("No se pudo eliminar el material", {
          description: error.message,
        })
        return
      }

      toast.success("Material eliminado")
      window.dispatchEvent(new CustomEvent("sgp:materials-updated"))
      void Promise.resolve().then(() => fetchMaterials())
    },
    [fetchMaterials]
  )

  const handleOpenEdit = useCallback((material: Material) => {
    setEditingMaterial(material)
    setEditMaterial({
      name: material.name,
      category: material.category,
      currentStock: material.currentStock,
      minStock: material.minStock,
      maxStock: material.maxStock,
      unit: material.unit,
      usedInProduction: material.usedInProduction,
    })
    setIsEditOpen(true)
  }, [])

  const handleSaveEdit = useCallback(async () => {
    if (!editingMaterial) return
    const supabase = getSupabaseBrowserClient()
    if (!supabase) {
      toast.error("Supabase no esta configurado")
      return
    }
    if (!editMaterial.name || !editMaterial.category || !editMaterial.unit) {
      toast.error("Completa nombre, categoria y unidad")
      return
    }
    if (editMaterial.maxStock < editMaterial.minStock) {
      toast.error("El stock maximo no puede ser menor al minimo")
      return
    }

    const { error } = await supabase
      .from("materials")
      .update({
        name: editMaterial.name,
        category: editMaterial.category,
        current_stock: editMaterial.currentStock,
        min_stock: editMaterial.minStock,
        max_stock: editMaterial.maxStock,
        unit: editMaterial.unit,
        used_in_production: editMaterial.usedInProduction,
      })
      .eq("id", editingMaterial.dbId)

    if (error) {
      toast.error("No se pudo guardar el material", { description: error.message })
      return
    }

    toast.success("Material actualizado")
    setIsEditOpen(false)
    setEditingMaterial(null)
    window.dispatchEvent(new CustomEvent("sgp:materials-updated"))
    void Promise.resolve().then(() => fetchMaterials())
  }, [editMaterial, editingMaterial, fetchMaterials])

  useEffect(() => {
    if (!supabaseConfigured) {
      toast.error("Configura Supabase", {
        description: "Crea .env.local con NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY",
      })
      return
    }
    void Promise.resolve().then(() => fetchMaterials())
  }, [fetchMaterials, supabaseConfigured])

  useEffect(() => {
    const onUpdated = () => {
      if (!supabaseConfigured) return
      void Promise.resolve().then(() => fetchMaterials())
    }
    window.addEventListener("sgp:materials-updated", onUpdated as EventListener)
    return () => window.removeEventListener("sgp:materials-updated", onUpdated as EventListener)
  }, [fetchMaterials, supabaseConfigured])

  const categories = useMemo(() => {
    const unique = [...new Set(materials.map((m) => m.category))].sort()
    return ["Todos", ...unique]
  }, [materials])

  const filteredMaterials = materials.filter((material) => {
    const matchesSearch = material.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory =
      selectedCategory === "Todos" || material.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const lowStockCount = materials.filter((m) => m.currentStock < m.minStock).length

  const totalMaterials = materials.length
  const totalUsedInProduction = materials.reduce((acc, m) => acc + m.usedInProduction, 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Control de Inventario</h1>
        <p className="text-muted-foreground">
          Gestiona las materias primas y materiales
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Total Materiales</p>
                <p className="text-3xl font-bold">{loading ? "—" : totalMaterials}</p>
              </div>
              <div className="p-3 rounded-lg bg-secondary">
                <Package className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-warning">
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Stock Bajo</p>
                <p className="text-3xl font-bold text-warning">{loading ? "—" : lowStockCount}</p>
              </div>
              <div className="p-3 rounded-lg bg-warning/15">
                <AlertTriangle className="w-5 h-5 text-warning" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">Usado en Produccion</p>
                <p className="text-3xl font-bold">
                  {loading ? "—" : totalUsedInProduction.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-secondary">
                <TrendingDown className="w-5 h-5 text-info" />
              </div>
            </div>
          </CardContent>
        </Card>

      </div>

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-lg">Materias Primas</CardTitle>
          <div className="flex flex-col sm:flex-row gap-4 mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar material..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex flex-wrap gap-2 items-center justify-start sm:justify-end">
              {categories.map((category) => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </Button>
              ))}

              <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogTrigger asChild>
                  <Button
                    className="gap-2"
                    disabled={!supabaseConfigured || isCreating}
                    size="sm"
                    variant="default"
                  >
                    <Plus className="w-4 h-4" />
                    Nuevo
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Crear nuevo material</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="mat-name">Nombre</Label>
                      <Input
                        id="mat-name"
                        value={newMaterial.name}
                        onChange={(e) => setNewMaterial({ ...newMaterial, name: e.target.value })}
                        disabled={isCreating}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="mat-category">Categoria</Label>
                      <Input
                        id="mat-category"
                        value={newMaterial.category}
                        onChange={(e) =>
                          setNewMaterial({ ...newMaterial, category: e.target.value })
                        }
                        disabled={isCreating}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="mat-unit">Unidad</Label>
                      <Input
                        id="mat-unit"
                        value={newMaterial.unit}
                        onChange={(e) => setNewMaterial({ ...newMaterial, unit: e.target.value })}
                        disabled={isCreating}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="mat-current">Stock actual</Label>
                        <Input
                          id="mat-current"
                          type="number"
                          min={0}
                          value={newMaterial.currentStock}
                          onChange={(e) =>
                            setNewMaterial({
                              ...newMaterial,
                              currentStock: parseFloat(e.target.value) || 0,
                            })
                          }
                          disabled={isCreating}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="mat-min">Stock minimo</Label>
                        <Input
                          id="mat-min"
                          type="number"
                          min={0}
                          value={newMaterial.minStock}
                          onChange={(e) =>
                            setNewMaterial({
                              ...newMaterial,
                              minStock: parseFloat(e.target.value) || 0,
                            })
                          }
                          disabled={isCreating}
                        />
                      </div>
                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="mat-max">Stock maximo</Label>
                        <Input
                          id="mat-max"
                          type="number"
                          min={0}
                          value={newMaterial.maxStock}
                          onChange={(e) =>
                            setNewMaterial({
                              ...newMaterial,
                              maxStock: parseFloat(e.target.value) || 0,
                            })
                          }
                          disabled={isCreating}
                        />
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="outline" disabled={isCreating}>
                        Cancelar
                      </Button>
                    </DialogClose>
                    <Button
                      disabled={!supabaseConfigured || isCreating}
                      onClick={async () => {
                        const supabase = getSupabaseBrowserClient()
                        if (!supabase) {
                          toast.error("Supabase no esta configurado")
                          return
                        }
                        if (!newMaterial.name || !newMaterial.category || !newMaterial.unit) {
                          toast.error("Completa nombre, categoria y unidad")
                          return
                        }
                        if (newMaterial.maxStock < newMaterial.minStock) {
                          toast.error("El stock maximo no puede ser menor al minimo")
                          return
                        }

                        setIsCreating(true)
                        const { error } = await supabase.from("materials").insert({
                          name: newMaterial.name,
                          category: newMaterial.category,
                          current_stock: newMaterial.currentStock,
                          min_stock: newMaterial.minStock,
                          max_stock: newMaterial.maxStock,
                          unit: newMaterial.unit,
                          used_in_production: 0,
                        })
                        setIsCreating(false)

                        if (error) {
                          toast.error("No se pudo crear el material", {
                            description: error.message,
                          })
                          return
                        }

                        toast.success("Material creado")
                        window.dispatchEvent(new CustomEvent("sgp:materials-updated"))
                        setNewMaterial({
                          name: "",
                          category: "",
                          currentStock: 0,
                          minStock: 0,
                          maxStock: 0,
                          unit: "",
                        })
                        setIsCreateOpen(false)
                        void fetchMaterials()
                      }}
                    >
                      Crear material
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Cargando inventario...</div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMaterials.map((material) => {
                  const isLow = material.currentStock < material.minStock
                  return (
                    <Card
                      key={material.id}
                      className={`${isLow ? "border-destructive/50 bg-destructive/5" : ""}`}
                    >
                      <CardContent className="p-4 space-y-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-medium">{material.name}</h3>
                            <p className="text-sm text-muted-foreground">{material.category}</p>
                          </div>
                          {isLow && (
                            <div className="p-1.5 rounded bg-destructive/15">
                              <AlertTriangle className="w-4 h-4 text-destructive" />
                            </div>
                          )}
                        </div>

                        <StockIndicator material={material} />

                        <div className="flex items-center justify-between text-sm pt-2 border-t border-border">
                          <span className="text-muted-foreground">Usado en produccion</span>
                          <span className="font-medium">
                            {material.usedInProduction} {material.unit}
                          </span>
                        </div>

                        {isLow && (
                          <div className="text-xs text-destructive bg-destructive/10 px-3 py-2 rounded-lg">
                            Stock minimo requerido: {material.minStock} {material.unit}
                          </div>
                        )}

                        <div className="flex justify-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={loading || isCreating}
                            onClick={() => handleOpenEdit(material)}
                            className="text-muted-foreground hover:text-foreground"
                            aria-label="Editar material"
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={loading || isCreating}
                            onClick={() => void handleDeleteMaterial(material)}
                            className="text-destructive hover:text-destructive"
                            aria-label="Eliminar material"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>

              {filteredMaterials.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  No se encontraron materiales con los criterios de busqueda
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar material</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input
                value={editMaterial.name}
                onChange={(e) => setEditMaterial({ ...editMaterial, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Input
                value={editMaterial.category}
                onChange={(e) =>
                  setEditMaterial({ ...editMaterial, category: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Unidad</Label>
              <Input
                value={editMaterial.unit}
                onChange={(e) => setEditMaterial({ ...editMaterial, unit: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Stock actual</Label>
                <Input
                  type="number"
                  min={0}
                  value={editMaterial.currentStock}
                  onChange={(e) =>
                    setEditMaterial({
                      ...editMaterial,
                      currentStock: parseFloat(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Stock minimo</Label>
                <Input
                  type="number"
                  min={0}
                  value={editMaterial.minStock}
                  onChange={(e) =>
                    setEditMaterial({
                      ...editMaterial,
                      minStock: parseFloat(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Stock maximo</Label>
                <Input
                  type="number"
                  min={0}
                  value={editMaterial.maxStock}
                  onChange={(e) =>
                    setEditMaterial({
                      ...editMaterial,
                      maxStock: parseFloat(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Usado en produccion</Label>
                <Input
                  type="number"
                  min={0}
                  value={editMaterial.usedInProduction}
                  onChange={(e) =>
                    setEditMaterial({
                      ...editMaterial,
                      usedInProduction: parseFloat(e.target.value) || 0,
                    })
                  }
                />
              </div>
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
  )
}
