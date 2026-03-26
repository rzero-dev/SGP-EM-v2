"use client"

import { useCallback, useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Building2, Bell, Users, Shield } from "lucide-react"
import { toast } from "sonner"
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client"
import type { CompanySettingsRow } from "@/lib/types/database"

export function Settings() {
  const supabaseConfigured = isSupabaseConfigured()
  const [loading, setLoading] = useState(() => supabaseConfigured)
  const [saving, setSaving] = useState(false)
  const [companyName, setCompanyName] = useState("ElectroMuebles SRL")
  const [ruc, setRuc] = useState("20123456789")
  const [address, setAddress] = useState("Av. Industrial 1234, Lima")
  const [phone, setPhone] = useState("+51 1 234 5678")
  const [notifications, setNotifications] = useState({
    lowStock: true,
    orderComplete: true,
    dailyReport: false,
  })

  const loadSettings = useCallback(async () => {
    const supabase = getSupabaseBrowserClient()
    if (!supabase) {
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error } = await supabase.from("company_settings").select("*").eq("id", 1).maybeSingle()

    if (error) {
      toast.error("No se pudo cargar la configuracion", { description: error.message })
    } else if (data) {
      const row = data as CompanySettingsRow
      setCompanyName(row.company_name)
      setRuc(row.ruc)
      setAddress(row.address)
      setPhone(row.phone)
      setNotifications({
        lowStock: row.notify_low_stock,
        orderComplete: row.notify_order_complete,
        dailyReport: row.notify_daily_report,
      })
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
    void Promise.resolve().then(() => loadSettings())
  }, [loadSettings, supabaseConfigured])

  const handleSaveCompany = async () => {
    const supabase = getSupabaseBrowserClient()
    if (!supabase) {
      toast.error("Supabase no esta configurado")
      return
    }
    setSaving(true)
    const { error } = await supabase.from("company_settings").upsert(
      {
        id: 1,
        company_name: companyName,
        ruc,
        address,
        phone,
        notify_low_stock: notifications.lowStock,
        notify_order_complete: notifications.orderComplete,
        notify_daily_report: notifications.dailyReport,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    setSaving(false)
    if (error) {
      toast.error("No se pudo guardar", { description: error.message })
      return
    }
    toast.success("Datos de la empresa guardados")
  }

  const handleSaveNotifications = async () => {
    const supabase = getSupabaseBrowserClient()
    if (!supabase) {
      toast.error("Supabase no esta configurado")
      return
    }
    setSaving(true)
    const { error } = await supabase.from("company_settings").upsert(
      {
        id: 1,
        company_name: companyName,
        ruc,
        address,
        phone,
        notify_low_stock: notifications.lowStock,
        notify_order_complete: notifications.orderComplete,
        notify_daily_report: notifications.dailyReport,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    )
    setSaving(false)
    if (error) {
      toast.error("No se pudo guardar las notificaciones", { description: error.message })
      return
    }
    toast.success("Notificaciones guardadas")
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Configuracion</h1>
        <p className="text-muted-foreground">
          Administra la configuracion del sistema
        </p>
      </div>

      {loading && (
        <p className="text-sm text-muted-foreground">Cargando configuracion...</p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary">
                <Building2 className="w-5 h-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">Informacion de la Empresa</CardTitle>
                <CardDescription>Datos generales de ElectroMuebles SRL</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="company-name">Nombre de la Empresa</Label>
              <Input
                id="company-name"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                disabled={!isSupabaseConfigured() || loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="ruc">RUC / NIT</Label>
              <Input
                id="ruc"
                value={ruc}
                onChange={(e) => setRuc(e.target.value)}
                disabled={!isSupabaseConfigured() || loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Direccion</Label>
              <Input
                id="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                disabled={!isSupabaseConfigured() || loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Telefono</Label>
              <Input
                id="phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={!isSupabaseConfigured() || loading}
              />
            </div>
            <Button
              className="w-full"
              disabled={!isSupabaseConfigured() || loading || saving}
              onClick={() => void handleSaveCompany()}
            >
              Guardar Cambios
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary">
                <Bell className="w-5 h-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">Notificaciones</CardTitle>
                <CardDescription>Configura las alertas del sistema</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Alerta de Stock Bajo</Label>
                <p className="text-sm text-muted-foreground">
                  Recibir notificacion cuando el inventario este bajo
                </p>
              </div>
              <Switch
                checked={notifications.lowStock}
                disabled={!isSupabaseConfigured() || loading}
                onCheckedChange={(checked) =>
                  setNotifications({ ...notifications, lowStock: checked })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Ordenes Completadas</Label>
                <p className="text-sm text-muted-foreground">
                  Notificar cuando una orden se complete
                </p>
              </div>
              <Switch
                checked={notifications.orderComplete}
                disabled={!isSupabaseConfigured() || loading}
                onCheckedChange={(checked) =>
                  setNotifications({ ...notifications, orderComplete: checked })
                }
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Reporte Diario</Label>
                <p className="text-sm text-muted-foreground">
                  Enviar resumen diario de produccion
                </p>
              </div>
              <Switch
                checked={notifications.dailyReport}
                disabled={!isSupabaseConfigured() || loading}
                onCheckedChange={(checked) =>
                  setNotifications({ ...notifications, dailyReport: checked })
                }
              />
            </div>
            <Button
              className="w-full"
              variant="secondary"
              disabled={!isSupabaseConfigured() || loading || saving}
              onClick={() => void handleSaveNotifications()}
            >
              Guardar notificaciones
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">Equipos de Trabajo</CardTitle>
                <CardDescription>Gestiona los equipos de produccion</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {["Equipo A", "Equipo B", "Equipo C"].map((team, index) => (
                <div
                  key={team}
                  className="flex items-center justify-between p-3 rounded-lg border border-border"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium text-primary">
                      {String.fromCharCode(65 + index)}
                    </div>
                    <div>
                      <p className="font-medium">{team}</p>
                      <p className="text-sm text-muted-foreground">
                        {5 + index * 2} miembros
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm">
                    Editar
                  </Button>
                </div>
              ))}
            </div>
            <Button variant="outline" className="w-full">
              Agregar Equipo
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-lg">Preferencias del Sistema</CardTitle>
                <CardDescription>Configuraciones generales</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Idioma</Label>
              <Select defaultValue="es">
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar idioma" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="es">Espanol</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="pt">Portugues</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Zona Horaria</Label>
              <Select defaultValue="america-lima">
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar zona horaria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="america-lima">America/Lima (GMT-5)</SelectItem>
                  <SelectItem value="america-bogota">America/Bogota (GMT-5)</SelectItem>
                  <SelectItem value="america-mexico">America/Mexico_City (GMT-6)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Formato de Fecha</Label>
              <Select defaultValue="dd-mm-yyyy">
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar formato" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dd-mm-yyyy">DD/MM/YYYY</SelectItem>
                  <SelectItem value="mm-dd-yyyy">MM/DD/YYYY</SelectItem>
                  <SelectItem value="yyyy-mm-dd">YYYY-MM-DD</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full">Guardar Preferencias</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
