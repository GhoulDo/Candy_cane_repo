"use client"

import { useState } from "react"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { ShoppingCart, Eye } from "lucide-react"
import Image from "next/image"
import { ProductDetailDialog } from "./product-detail-dialog"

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

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const [showDetail, setShowDetail] = useState(false)
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()
  const supabase = getSupabaseBrowserClient()

  const handleAddToCart = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/cart/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: product.id, quantity: 1 }),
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
        description: `${product.name} ha sido agregado a tu carrito`,
      })
    } catch (error: any) {
      console.error("[ProductCard] Add to cart error:", error)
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
    <>
      <Card className="overflow-hidden hover:shadow-lg transition-shadow">
        <div className="relative aspect-square bg-muted">
          {product.image_url ? (
            <Image src={product.image_url || "/placeholder.svg"} alt={product.name} fill className="object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-4xl">🍰</span>
            </div>
          )}
          {product.stock === 0 && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <Badge variant="destructive" className="text-lg px-4 py-2">
                Agotado
              </Badge>
            </div>
          )}
          {product.stock > 0 && product.stock <= 5 && (
            <Badge variant="secondary" className="absolute top-2 right-2">
              Últimas {product.stock} unidades
            </Badge>
          )}
        </div>

        <CardContent className="p-4">
          <div className="mb-2">
            <Badge variant="outline" className="text-xs">
              {product.category.name}
            </Badge>
          </div>
          <h3 className="font-semibold text-lg mb-2 line-clamp-1">{product.name}</h3>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{product.description}</p>
          <p className="text-2xl font-bold text-primary">${product.price.toLocaleString("es-CO")}</p>
        </CardContent>

        <CardFooter className="p-4 pt-0 flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowDetail(true)} className="flex-1">
            <Eye className="mr-2 h-4 w-4" />
            Ver
          </Button>
          <Button size="sm" onClick={handleAddToCart} disabled={loading || product.stock === 0} className="flex-1">
            <ShoppingCart className="mr-2 h-4 w-4" />
            Agregar
          </Button>
        </CardFooter>
      </Card>

      <ProductDetailDialog product={product} open={showDetail} onOpenChange={setShowDetail} />
    </>
  )
}
