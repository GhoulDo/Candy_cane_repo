"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { ShoppingCart, Minus, Plus } from "lucide-react"
import Image from "next/image"

interface Product {
  id: string
  name: string
  description: string
  price: number
  stock: number
  image_url: string | null
  category: {
    id: string
    name: string
  }
}

interface ProductDetailDialogProps {
  product: Product
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ProductDetailDialog({ product, open, onOpenChange }: ProductDetailDialogProps) {
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()
  const supabase = getSupabaseBrowserClient()

  const handleAddToCart = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/cart/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: product.id, quantity: quantity }),
      })

      const data = await response.json()

      if (!response.ok) {
        toast({
          title: "Error",
          description: data.error || "No se pudo agregar el producto al carrito",
          variant: "destructive",
        })
        return
      }

      toast({
        title: "Agregado al carrito",
        description: `${quantity} ${quantity === 1 ? "unidad" : "unidades"} de ${product.name} agregadas`,
      })

      onOpenChange(false)
      setQuantity(1)
    } catch (error: any) {
      console.error("[ProductDetailDialog] Add to cart error:", error)
      toast({
        title: "Error",
        description: "No se pudo agregar el producto al carrito",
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
          <DialogTitle className="font-serif text-2xl">{product.name}</DialogTitle>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="outline">
              {product.category.name}
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Product Image */}
          <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
            {product.image_url ? (
              <Image src={product.image_url || "/placeholder.svg"} alt={product.name} fill className="object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-8xl">🍰</span>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <h3 className="font-semibold mb-2">Descripción</h3>
            <p className="text-muted-foreground">{product.description}</p>
          </div>

          {/* Price and Stock */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-bold text-primary">${product.price.toLocaleString("es-CO")}</p>
              <p className="text-sm text-muted-foreground mt-1">
                {product.stock > 0 ? `${product.stock} unidades disponibles` : "Agotado"}
              </p>
            </div>

            {product.stock > 0 && (
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="text-xl font-semibold w-12 text-center">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  disabled={quantity >= product.stock}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {/* Add to Cart Button */}
          <Button className="w-full" size="lg" onClick={handleAddToCart} disabled={loading || product.stock === 0}>
            <ShoppingCart className="mr-2 h-5 w-5" />
            {product.stock === 0
              ? "Producto Agotado"
              : `Agregar al carrito - $${(product.price * quantity).toLocaleString("es-CO")}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
