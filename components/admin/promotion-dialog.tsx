"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { Loader2 } from "lucide-react"
import { format } from "date-fns"

interface Promotion {
  id: string
  name: string
  description: string | null
  discount_type: "percentage" | "fixed"
  discount_value: number
  min_quantity: number
  min_total: number
  applies_to_product: string | null
  applies_to_category: string | null
  start_date: string | null
  end_date: string | null
  active: boolean
}

interface PromotionDialogProps {
  promotion: Promotion | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function PromotionDialog({ promotion, open, onOpenChange, onSuccess }: PromotionDialogProps) {
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    discount_type: "percentage" as "percentage" | "fixed",
    discount_value: "",
    min_quantity: "0",
    min_total: "",
    start_date: "",
    end_date: "",
    active: true,
  })
  const { toast } = useToast()
  const supabase = getSupabaseBrowserClient()

  useEffect(() => {
    if (promotion) {
      setFormData({
        name: promotion.name,
        description: promotion.description || "",
        discount_type: promotion.discount_type,
        discount_value: promotion.discount_value.toString(),
        min_quantity: promotion.min_quantity.toString(),
        min_total: promotion.min_total.toString(),
        start_date: promotion.start_date ? format(new Date(promotion.start_date), "yyyy-MM-dd") : "",
        end_date: promotion.end_date ? format(new Date(promotion.end_date), "yyyy-MM-dd") : "",
        active: promotion.active,
      })
    } else {
      setFormData({
        name: "",
        description: "",
        discount_type: "percentage",
        discount_value: "",
        min_quantity: "0",
        min_total: "",
        start_date: format(new Date(), "yyyy-MM-dd"),
        end_date: format(new Date(), "yyyy-MM-dd"),
        active: true,
      })
    }
  }, [promotion, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const promotionData = {
        name: formData.name,
        description: formData.description || null,
        discount_type: formData.discount_type,
        discount_value: Number.parseFloat(formData.discount_value),
        min_quantity: Number.parseInt(formData.min_quantity),
        min_total: Number.parseFloat(formData.min_total),
        start_date: formData.start_date ? new Date(formData.start_date).toISOString() : null,
        end_date: formData.end_date ? new Date(formData.end_date).toISOString() : null,
        active: formData.active,
      }

      if (promotion) {
        const { error } = await supabase.from("promotions").update(promotionData).eq("id", promotion.id)

        if (error) throw error

        toast({
          title: "Promoción actualizada",
          description: "La promoción ha sido actualizada correctamente",
        })
      } else {
        const { error } = await supabase.from("promotions").insert(promotionData)

        if (error) throw error

        toast({
          title: "Promoción creada",
          description: "La promoción ha sido creada correctamente",
        })
      }

      onSuccess()
    } catch (error: any) {
      console.error("[v0] Promotion save error:", error)
      toast({
        title: "Error",
        description: error.message || "No se pudo guardar la promoción",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">
            {promotion ? "Editar Promoción" : "Nueva Promoción"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Nombre de la Promoción</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
              disabled={loading}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="discount_type">Tipo de Descuento</Label>
              <Select
                value={formData.discount_type}
                onValueChange={(value: "percentage" | "fixed") => setFormData({ ...formData, discount_type: value })}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Porcentaje (%)</SelectItem>
                  <SelectItem value="fixed">Monto Fijo ($)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="discount_value">Valor del Descuento</Label>
              <Input
                id="discount_value"
                type="number"
                min="0"
                step="0.01"
                value={formData.discount_value}
                onChange={(e) => setFormData({ ...formData, discount_value: e.target.value })}
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="min_total">Compra Mínima (Opcional)</Label>
            <Input
              id="min_total"
              type="number"
              min="0"
              step="0.01"
              value={formData.min_total}
              onChange={(e) => setFormData({ ...formData, min_total: e.target.value })}
              placeholder="Sin mínimo"
              disabled={loading}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_date">Fecha de Inicio</Label>
              <Input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="end_date">Fecha de Fin</Label>
              <Input
                id="end_date"
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                required
                disabled={loading}
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="active">Promoción Activa</Label>
            <Switch
              id="active"
              checked={formData.active}
              onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
              disabled={loading}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="flex-1 bg-transparent"
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : promotion ? (
                "Actualizar"
              ) : (
                "Crear"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
