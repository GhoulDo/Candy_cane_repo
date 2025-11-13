"use client"

import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { ArrowLeft, ShoppingBag, Trash2, Minus, Plus, Tag } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

interface CartItem {
  id: string
  quantity: number
  unit_price: number
  product: {
    id: string
    name: string
    description: string
    price: number
    stock: number
    category: { name: string }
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

interface CartClientProps {
  user: any
  cart: Cart | null
  promotions: Promotion[]
}

export default function CartClient({ user, cart, promotions }: CartClientProps) {
  const [items, setItems] = useState<CartItem[]>(cart?.cart_items || [])
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()
  const router = useRouter()
  const supabase = getSupabaseBrowserClient()

  // Calculate totals
  const { subtotal, discount, total, appliedPromotion } = useMemo(() => {
    const subtotal = items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0)

    // Find best applicable promotion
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
  }, [items, promotions])

  const updateQuantity = async (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return

    const item = items.find((i) => i.id === itemId)
    if (!item) return

    if (newQuantity > item.product.stock) {
      toast({
        title: "Stock insuficiente",
        description: `Solo hay ${item.product.stock} unidades disponibles`,
        variant: "destructive",
      })
      return
    }

    try {
      const { error } = await supabase.from("cart_items").update({ quantity: newQuantity }).eq("id", itemId)

      if (error) throw error

      setItems(items.map((i) => (i.id === itemId ? { ...i, quantity: newQuantity } : i)))

      toast({
        title: "Cantidad actualizada",
        description: "El carrito ha sido actualizado",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo actualizar la cantidad",
        variant: "destructive",
      })
    }
  }

  const removeItem = async (itemId: string) => {
    try {
      const { error } = await supabase.from("cart_items").delete().eq("id", itemId)

      if (error) throw error

      setItems(items.filter((i) => i.id !== itemId))

      toast({
        title: "Producto eliminado",
        description: "El producto ha sido eliminado del carrito",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo eliminar el producto",
        variant: "destructive",
      })
    }
  }

  const handleCheckout = () => {
    if (items.length === 0) {
      toast({
        title: "Carrito vacío",
        description: "Agrega productos antes de continuar",
        variant: "destructive",
      })
      return
    }

    router.push("/checkout")
  }

  if (items.length === 0) {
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
              <ShoppingBag className="h-12 w-12 text-muted-foreground" />
            </div>
            <h1 className="font-serif text-3xl font-bold mb-4">Tu carrito está vacío</h1>
            <p className="text-muted-foreground mb-8">
              Explora nuestro catálogo y encuentra los postres perfectos para ti
            </p>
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
        <h1 className="font-serif text-4xl font-bold mb-8">Mi Carrito</h1>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => (
              <Card key={item.id}>
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="relative w-24 h-24 bg-muted rounded-lg overflow-hidden flex-shrink-0">
                      {item.product.image_url ? (
                        <Image
                          src={item.product.image_url || "/placeholder.svg"}
                          alt={item.product.name}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <span className="text-3xl">🍰</span>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div>
                          <h3 className="font-semibold text-lg">{item.product.name}</h3>
                          <Badge variant="outline" className="text-xs mt-1">
                            {item.product.category.name}
                          </Badge>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => removeItem(item.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>

                      <div className="flex items-center justify-between mt-4">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8 bg-transparent"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="text-sm font-medium w-8 text-center">{item.quantity}</span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8 bg-transparent"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            disabled={item.quantity >= item.product.stock}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>

                        <p className="text-lg font-bold text-primary">
                          ${(item.unit_price * item.quantity).toLocaleString("es-CO")}
                        </p>
                      </div>

                      {item.quantity >= item.product.stock && (
                        <p className="text-xs text-destructive mt-2">Stock máximo alcanzado</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-4">
              <CardHeader>
                <CardTitle>Resumen del Pedido</CardTitle>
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
                  <span>Total</span>
                  <span className="text-primary">${total.toLocaleString("es-CO")}</span>
                </div>

                {promotions.length > 0 && !appliedPromotion && (
                  <div className="bg-accent/50 p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">
                      {promotions.map((promo) => {
                        if (promo.min_purchase_amount && subtotal < promo.min_purchase_amount) {
                          const remaining = promo.min_purchase_amount - subtotal
                          return (
                            <span key={promo.id} className="block mb-1">
                              Agrega ${remaining.toLocaleString("es-CO")} más para obtener {promo.name}
                            </span>
                          )
                        }
                        return null
                      })}
                    </p>
                  </div>
                )}
              </CardContent>
              <CardFooter>
                <Button className="w-full" size="lg" onClick={handleCheckout} disabled={loading}>
                  Proceder al Pago
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
