"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Package, Clock, CheckCircle, XCircle, ShoppingBag } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { es } from "date-fns/locale"

interface Order {
  id: string
  total: number
  subtotal: number
  discount: number
  status: string
  payment_status: string
  created_at: string
  order_items: Array<{
    id: string
    quantity: number
    unit_price: number
    product: {
      name: string
    }
  }>
}

interface OrdersClientProps {
  orders: Order[]
}

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "Esperando Confirmación", variant: "secondary" },
  confirmed: { label: "Confirmado", variant: "default" },
  rejected: { label: "Rechazado", variant: "destructive" },
}

const paymentStatusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "Pago Pendiente", variant: "secondary" },
  confirmed: { label: "Pago Confirmado", variant: "default" },
  failed: { label: "Pago Fallido", variant: "destructive" },
  expired: { label: "Pago Expirado", variant: "destructive" },
}

const getStatusIcon = (status: string) => {
  switch (status) {
    case "pending":
      return <Clock className="h-4 w-4" />
    case "confirmed":
      return <CheckCircle className="h-4 w-4" />
    case "rejected":
      return <XCircle className="h-4 w-4" />
    default:
      return <ShoppingBag className="h-4 w-4" />
  }
}

const getStatusMessage = (status: string) => {
  switch (status) {
    case "pending":
      return "Esperando que el administrador confirme tu pago"
    case "confirmed":
      return "Tu pedido ha sido confirmado y está siendo preparado"
    case "rejected":
      return "Tu pedido fue rechazado. Contacta a soporte si crees que hay un error"
    default:
      return ""
  }
}

export default function OrdersClient({ orders }: OrdersClientProps) {
  if (orders.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b bg-card/50 backdrop-blur-sm">
          <div className="container mx-auto px-4 py-4">
            <Link
              href="/catalog"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              Volver al catálogo
            </Link>
          </div>
        </header>

        <main className="container mx-auto px-4 py-16">
          <div className="max-w-md mx-auto text-center">
            <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
              <Package className="h-12 w-12 text-muted-foreground" />
            </div>
            <h1 className="font-serif text-3xl font-bold mb-4">No tienes pedidos</h1>
            <p className="text-muted-foreground mb-8">Realiza tu primera compra y aparecerá aquí</p>
            <Link href="/catalog">
              <Button size="lg">Explorar Catálogo</Button>
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <Link href="/catalog" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            Volver al catálogo
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <h1 className="font-serif text-4xl font-bold mb-8">Mis Pedidos</h1>

        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      {getStatusIcon(order.status)}
                    </div>
                    <div>
                      <CardTitle className="text-lg">Pedido #{order.id.slice(0, 8)}</CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        {format(new Date(order.created_at), "PPP 'a las' p", { locale: es })}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 items-end">
                    <Badge variant={statusLabels[order.status]?.variant || "outline"}>
                      {statusLabels[order.status]?.label || order.status}
                    </Badge>
                    <Badge variant={paymentStatusLabels[order.payment_status]?.variant || "outline"}>
                      {paymentStatusLabels[order.payment_status]?.label || order.payment_status}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {/* Status Message */}
                <div className={`mb-4 p-3 rounded-lg ${
                  order.status === "pending" ? "bg-amber-50 border border-amber-200" :
                  order.status === "confirmed" ? "bg-green-50 border border-green-200" :
                  "bg-red-50 border border-red-200"
                }`}>
                  <p className="text-sm">{getStatusMessage(order.status)}</p>
                </div>

                <div className="space-y-3">
                  {order.order_items.map((item) => (
                    <div key={item.id} className="flex justify-between items-center text-sm">
                      <span>
                        {item.product.name} x{item.quantity}
                      </span>
                      <span className="font-medium">${(item.unit_price * item.quantity).toLocaleString("es-CO")}</span>
                    </div>
                  ))}

                  {order.discount > 0 && (
                    <div className="flex justify-between items-center text-sm text-primary">
                      <span>Descuento</span>
                      <span className="font-medium">-${order.discount.toLocaleString("es-CO")}</span>
                    </div>
                  )}

                  <div className="flex justify-between items-center text-lg font-bold pt-2 border-t">
                    <span>Total</span>
                    <span className="text-primary">${order.total.toLocaleString("es-CO")}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  )
}
