"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { Loader2 } from "lucide-react"

interface Order {
  id: string
  total: number
  subtotal: number
  discount: number
  status: string
  payment_status: string
  created_at: string
  user: {
    full_name: string
    email: string
    phone: string | null
    address: string | null
  }
  order_items: Array<{
    id: string
    quantity: number
    unit_price: number
    product: {
      name: string
    }
  }>
}

interface OrderDetailDialogProps {
  order: Order | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "Pendiente", variant: "secondary" },
  confirmed: { label: "Confirmado", variant: "default" },
  rejected: { label: "Rechazado", variant: "destructive" },
}

const paymentStatusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "Pago Pendiente", variant: "secondary" },
  confirmed: { label: "Pago Confirmado", variant: "default" },
  failed: { label: "Pago Fallido", variant: "destructive" },
  expired: { label: "Pago Expirado", variant: "destructive" },
}

export function OrderDetailDialog({ order, open, onOpenChange }: OrderDetailDialogProps) {
  const [loading, setLoading] = useState(false)
  const [newStatus, setNewStatus] = useState<string>("")
  const { toast } = useToast()
  const router = useRouter()
  const supabase = getSupabaseBrowserClient()

  if (!order) return null

  const handleUpdateStatus = async () => {
    if (!newStatus || newStatus === order.status) return

    setLoading(true)

    try {
      const { error } = await supabase.from("orders").update({ status: newStatus }).eq("id", order.id)

      if (error) throw error

      toast({
        title: "Estado actualizado",
        description: "El estado de la orden ha sido actualizado correctamente",
      })

      router.refresh()
      onOpenChange(false)
    } catch (error: any) {
      console.error("[v0] Update order status error:", error)
      toast({
        title: "Error",
        description: "No se pudo actualizar el estado de la orden",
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
          <DialogTitle className="font-serif text-2xl">Detalle de Orden #{order.id.slice(0, 8)}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Order Info */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Estado de Orden</span>
              <Badge variant={statusLabels[order.status]?.variant || "outline"}>
                {statusLabels[order.status]?.label || order.status}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Estado de Pago</span>
              <Badge variant={paymentStatusLabels[order.payment_status]?.variant || "outline"}>
                {paymentStatusLabels[order.payment_status]?.label || order.payment_status}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Fecha</span>
              <span className="text-sm font-medium">
                {format(new Date(order.created_at), "PPP 'a las' p", { locale: es })}
              </span>
            </div>
          </div>

          <Separator />

          {/* Customer Info */}
          <div>
            <h3 className="font-semibold mb-3">Información del Cliente</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Nombre</span>
                <span className="font-medium">{order.user.full_name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Email</span>
                <span className="font-medium">{order.user.email}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Teléfono</span>
                <span className="font-medium">{order.user.phone || "No especificado"}</span>
              </div>
              {order.user.address && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Dirección</span>
                  <span className="font-medium text-right max-w-[60%]">{order.user.address}</span>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Order Items */}
          <div>
            <h3 className="font-semibold mb-3">Productos</h3>
            <div className="space-y-3">
              {order.order_items.map((item) => (
                <div key={item.id} className="flex justify-between items-center text-sm">
                  <div>
                    <p className="font-medium">{item.product.name}</p>
                    <p className="text-muted-foreground">Cantidad: {item.quantity}</p>
                  </div>
                  <p className="font-medium">${(item.unit_price * item.quantity).toLocaleString("es-CO")}</p>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Totals */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">
                ${order.subtotal.toLocaleString("es-CO")}
              </span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Descuento</span>
                <span className="font-medium text-primary">-${order.discount.toLocaleString("es-CO")}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold pt-2 border-t">
              <span>Total</span>
              <span className="text-primary">${order.total.toLocaleString("es-CO")}</span>
            </div>
          </div>

          <Separator />

          {/* Update Status */}
          <div className="space-y-3">
            <h3 className="font-semibold">Actualizar Estado</h3>
            <Select value={newStatus || order.status} onValueChange={setNewStatus}>
              <SelectTrigger>
                <SelectValue placeholder="Selecciona un estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pendiente</SelectItem>
                <SelectItem value="confirmed">Confirmado</SelectItem>
                <SelectItem value="rejected">Rechazado</SelectItem>
              </SelectContent>
            </Select>

            <Button
              className="w-full"
              onClick={handleUpdateStatus}
              disabled={loading || !newStatus || newStatus === order.status}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Actualizando...
                </>
              ) : (
                "Actualizar Estado"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
