"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"

interface Product {
  id: string
  name: string
  stock: number
}

interface StockAdjustmentDialogProps {
  product: Product | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function StockAdjustmentDialog({ product, open, onOpenChange }: StockAdjustmentDialogProps) {
  const [loading, setLoading] = useState(false)
  const [adjustment, setAdjustment] = useState("")
  const [notes, setNotes] = useState("")
  const { toast } = useToast()
  const router = useRouter()
  const supabase = getSupabaseBrowserClient()

  useEffect(() => {
    if (open) {
      setAdjustment("")
      setNotes("")
    }
  }, [open])

  if (!product) return null

  const newStock = product.stock + Number.parseInt(adjustment || "0")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const adjustmentValue = Number.parseInt(adjustment)

      if (isNaN(adjustmentValue) || adjustmentValue === 0) {
        toast({
          title: "Error",
          description: "Ingresa un valor válido diferente de cero",
          variant: "destructive",
        })
        setLoading(false)
        return
      }

      if (newStock < 0) {
        toast({
          title: "Error",
          description: "El stock no puede ser negativo",
          variant: "destructive",
        })
        setLoading(false)
        return
      }

      // Update product stock
      const { error: updateError } = await supabase.from("products").update({ stock: newStock }).eq("id", product.id)

      if (updateError) throw updateError

      // Record inventory movement
      const { error: movementError } = await supabase.from("inventory_movements").insert({
        product_id: product.id,
        movement_type: adjustmentValue > 0 ? "adjustment_in" : "adjustment_out",
        quantity: adjustmentValue,
        previous_stock: product.stock,
        new_stock: newStock,
        notes: notes || `Ajuste manual de inventario`,
      })

      if (movementError) throw movementError

      toast({
        title: "Stock actualizado",
        description: `El stock de ${product.name} ha sido actualizado correctamente`,
      })

      router.refresh()
      onOpenChange(false)
    } catch (error: any) {
      console.error("[v0] Stock adjustment error:", error)
      toast({
        title: "Error",
        description: "No se pudo ajustar el stock",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">Ajustar Stock</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <p className="text-sm text-muted-foreground mb-1">Producto</p>
            <p className="font-medium">{product.name}</p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground mb-1">Stock Actual</p>
            <p className="text-2xl font-bold">{product.stock} unidades</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="adjustment">Ajuste (+ para aumentar, - para disminuir)</Label>
            <Input
              id="adjustment"
              type="number"
              placeholder="Ej: +10 o -5"
              value={adjustment}
              onChange={(e) => setAdjustment(e.target.value)}
              required
              disabled={loading}
            />
          </div>

          {adjustment && (
            <div className="bg-accent/50 p-3 rounded-lg">
              <p className="text-sm text-muted-foreground">Nuevo Stock</p>
              <p className={`text-xl font-bold ${newStock < 0 ? "text-destructive" : ""}`}>{newStock} unidades</p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="notes">Notas (Opcional)</Label>
            <Textarea
              id="notes"
              placeholder="Motivo del ajuste..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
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
            <Button type="submit" disabled={loading || !adjustment} className="flex-1">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Guardando...
                </>
              ) : (
                "Ajustar Stock"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
