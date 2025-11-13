"use client"

import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { ArrowLeft, Tag, Loader2 } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

interface CartItem {
  id: string
  quantity: number
  unit_price: number
  product: {
    id: string
    name: string
    price: number
    stock: number
  }
}

interface Cart {
  id: string
  cart_items: CartItem[]
}

interface Promotion {
  id: string
  name: string
  description: string
  discount_type: "percentage" | "fixed"
  discount_value: number
  min_purchase_amount: number | null
}

interface CheckoutClientProps {
  user: any
  cart: Cart
  promotions: Promotion[]
}

export default function CheckoutClient({ user, cart, promotions }: CheckoutClientProps) {
  const [loading, setLoading] = useState(false)
  const [showQR, setShowQR] = useState(false)
  const [orderId, setOrderId] = useState<string | null>(null)
  const { toast } = useToast()
  const router = useRouter()
  const supabase = getSupabaseBrowserClient()

  // Calculate totals
  const { subtotal, discount, total, appliedPromotion } = useMemo(() => {
    const subtotal = cart.cart_items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0)

    let bestPromotion: Promotion | null = null
    let maxDiscount = 0

    for (const promo of promotions) {
      if (promo.min_purchase_amount && subtotal < promo.min_purchase_amount) {
        continue
      }

      let discount = 0
      if (promo.discount_type === "percentage") {
        discount = subtotal * (promo.discount_value / 100)
      } else {
        discount = promo.discount_value
      }

      if (discount > maxDiscount) {
        maxDiscount = discount
        bestPromotion = promo
      }
    }

    const discount = maxDiscount
    const total = subtotal - discount

    return { subtotal, discount, total, appliedPromotion: bestPromotion }
  }, [cart.cart_items, promotions])

  const handleCreateOrder = async () => {
    setLoading(true)

    try {
      // Validate stock for all items
      for (const item of cart.cart_items) {
        const { data: product } = await supabase.from("products").select("stock").eq("id", item.product.id).single()

        if (!product || product.stock < item.quantity) {
          toast({
            title: "Stock insuficiente",
            description: `No hay suficiente stock de ${item.product.name}`,
            variant: "destructive",
          })
          setLoading(false)
          return
        }
      }

      // Create order
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          user_id: user.id,
          total: total,
          subtotal: subtotal,
          discount: discount,
          status: "pending",
          payment_status: "pending",
        })
        .select()
        .single()

      if (orderError) throw orderError

      // Create order items
      const orderItems = cart.cart_items.map((item) => ({
        order_id: order.id,
        product_id: item.product.id,
        quantity: item.quantity,
        unit_price: item.unit_price,
      }))

      const { error: itemsError } = await supabase.from("order_items").insert(orderItems)

      if (itemsError) throw itemsError

      // Create payment record
      const { data: payment, error: paymentError } = await supabase
        .from("payments")
        .insert({
          order_id: order.id,
          method: "nequi",
          qr_image_url: "/nequi-qr.png",
          amount: total,
          status: "pending",
        })
        .select()
        .single()

      if (paymentError) throw paymentError

      setOrderId(order.id)
      setShowQR(true)

      toast({
        title: "Orden creada",
        description: "Escanea el código QR para completar el pago",
      })
    } catch (error: any) {
      console.error("[v0] Create order error:", error)
      toast({
        title: "Error",
        description: "No se pudo crear la orden. Intenta de nuevo.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleConfirmPayment = async () => {
    if (!orderId) return

    setLoading(true)

    try {
      // Update payment status
      const { error: paymentError } = await supabase
        .from("payments")
        .update({ status: "confirmed" })
        .eq("order_id", orderId)

      if (paymentError) throw paymentError

      // Update order payment status - NO cambiar status a "confirmed" aún, eso lo hace el admin
      const { error: orderError } = await supabase
        .from("orders")
        .update({ payment_status: "confirmed" })
        .eq("id", orderId)

      if (orderError) throw orderError

      // Clear cart by marking as checked out
      await supabase.from("carts").update({ checked_out: true }).eq("id", cart.id)

      toast({
        title: "Pago registrado",
        description: "Esperando confirmación del administrador",
      })

      // Redirect to orders page
      setTimeout(() => {
        router.push("/orders")
      }, 1500)
    } catch (error: any) {
      console.error("[v0] Confirm payment error:", error)
      toast({
        title: "Error",
        description: "No se pudo confirmar el pago. Contacta a soporte.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  if (showQR) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="font-serif text-2xl">Escanea para Pagar</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-white p-4 rounded-lg flex items-center justify-center">
              <Image
                src="/nequi-qr.png"
                alt="Código QR Nequi - Candy Cane"
                width={400}
                height={400}
                className="w-full h-auto max-w-sm"
              />
            </div>

            <div className="text-center space-y-2">
              <p className="text-2xl font-bold text-primary">${total.toLocaleString("es-CO")}</p>
              <p className="text-sm text-muted-foreground">Escanea este código QR con tu app de Nequi</p>
            </div>

            <Separator />

            <div className="space-y-3">
              <p className="text-sm text-center text-muted-foreground">
                Una vez realizado el pago, confirma para procesar tu orden
              </p>
              <Button className="w-full" size="lg" onClick={handleConfirmPayment} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Procesando...
                  </>
                ) : (
                  "Confirmar Pago Realizado"
                )}
              </Button>
              <Button
                variant="outline"
                className="w-full bg-transparent"
                onClick={() => setShowQR(false)}
                disabled={loading}
              >
                Cancelar
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <Link href="/cart" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            Volver al carrito
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <h1 className="font-serif text-4xl font-bold mb-8">Confirmar Pedido</h1>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Order Details */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Información de Entrega</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">Nombre</p>
                  <p className="font-medium">{user.full_name || "No especificado"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Teléfono</p>
                  <p className="font-medium">{user.phone || "No especificado"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Dirección</p>
                  <p className="font-medium">{user.address || "No especificada"}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Productos ({cart.cart_items.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {cart.cart_items.map((item) => (
                  <div key={item.id} className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">{item.product.name}</p>
                      <p className="text-sm text-muted-foreground">Cantidad: {item.quantity}</p>
                    </div>
                    <p className="font-medium">${(item.unit_price * item.quantity).toLocaleString("es-CO")}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>Resumen</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">${subtotal.toLocaleString("es-CO")}</span>
                </div>

                {appliedPromotion && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm text-primary">
                      <Tag className="h-4 w-4" />
                      <span className="font-medium">{appliedPromotion.name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Descuento</span>
                      <span className="font-medium text-primary">-${discount.toLocaleString("es-CO")}</span>
                    </div>
                  </div>
                )}

                <Separator />

                <div className="flex justify-between text-lg font-bold">
                  <span>Total a Pagar</span>
                  <span className="text-primary">${total.toLocaleString("es-CO")}</span>
                </div>

                <Button className="w-full" size="lg" onClick={handleCreateOrder} disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Procesando...
                    </>
                  ) : (
                    "Generar Código QR"
                  )}
                </Button>

                <p className="text-xs text-center text-muted-foreground">
                  Al continuar, se generará un código QR para pagar con Nequi
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
