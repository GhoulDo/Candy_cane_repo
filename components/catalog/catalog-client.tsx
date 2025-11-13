"use client"

import { useState, useMemo, memo, useCallback } from "react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Search, ShoppingCart, User, LogOut } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { ProductCard } from "@/components/catalog/product-card"
import { useRouter } from "next/navigation"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface Category {
  id: string
  name: string
}

interface Product {
  id: string
  name: string
  description: string
  price: number
  stock: number
  image_url: string | null
  category_id: string
  category: Category
}

interface CatalogClientProps {
  user: any
  categories: Category[]
  initialProducts: Product[]
}

// Memoize props to prevent unnecessary re-renders
const CatalogClient = memo(function CatalogClient({ user, categories, initialProducts }: CatalogClientProps) {
  console.log("[DEBUG] CatalogClient: Rendering", {
    user: !!user,
    categories: categories?.length || 0,
    products: initialProducts?.length || 0
  })
  
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const router = useRouter()

  // Memoize logout handler to prevent recreation
  const handleLogout = useCallback(async () => {
    try {
      console.log("[Catalog] Logout initiated")
      
      // Use form submission to ensure proper redirect and cookie clearing
      const form = document.createElement('form')
      form.method = 'POST'
      form.action = '/api/auth/logout'
      document.body.appendChild(form)
      form.submit()
      
    } catch (error) {
      console.error("[Catalog] Error during logout:", error)
      // Force redirect with full page reload
      window.location.href = "/login"
    }
  }, [])

  // Filter products based on search and category - memoize to prevent re-computation
  const filteredProducts = useMemo(() => {
    if (!initialProducts || !Array.isArray(initialProducts)) {
      return []
    }
    
    return initialProducts.filter((product) => {
      const matchesSearch =
        searchQuery === "" ||
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description?.toLowerCase().includes(searchQuery.toLowerCase())

      const matchesCategory = selectedCategory === null || product.category_id === selectedCategory

      return matchesSearch && matchesCategory
    })
  }, [initialProducts, searchQuery, selectedCategory])

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <Link href="/catalog" className="flex items-center gap-3">
              <Image src="/logo.png" alt="Candy Cane" width={40} height={40} className="rounded-full" />
              <span className="font-serif text-xl font-bold text-primary hidden sm:inline">Candy Cane</span>
            </Link>

            {/* Search Bar */}
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Buscar postres..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link href="/cart">
                <Button variant="outline" size="icon">
                  <ShoppingCart className="h-5 w-5" />
                </Button>
              </Link>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon">
                    <User className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col">
                      <span className="font-medium">{user?.name}</span>
                      <span className="text-xs text-muted-foreground">{user?.email}</span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/profile">Mi Perfil</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/orders">Mis Pedidos</Link>
                  </DropdownMenuItem>
                  {user?.role === "admin" && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/admin" className="text-blue-600 font-medium">
                          🔧 Dashboard Admin
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-destructive">
                    <LogOut className="mr-2 h-4 w-4" />
                    Cerrar Sesión
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Categories Filter */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold mb-4">Categorías</h2>
          <div className="flex flex-wrap gap-2">
            <Badge
              variant={selectedCategory === null ? "default" : "outline"}
              className="cursor-pointer px-4 py-2"
              onClick={() => setSelectedCategory(null)}
            >
              Todos
            </Badge>
            {categories && categories.length > 0 && categories.map((category) => (
              <Badge
                key={category.id}
                variant={selectedCategory === category.id ? "default" : "outline"}
                className="cursor-pointer px-4 py-2"
                onClick={() => setSelectedCategory(category.id)}
              >
                {category.name}
              </Badge>
            ))}
          </div>
        </div>

        {/* Products Grid */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-serif font-bold">
              {selectedCategory ? categories?.find((c) => c.id === selectedCategory)?.name || "Categoría" : "Todos los Postres"}
            </h2>
            <p className="text-muted-foreground">
              {filteredProducts.length} {filteredProducts.length === 1 ? "producto" : "productos"}
            </p>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-muted-foreground text-lg">No se encontraron productos</p>
              <Button
                variant="link"
                onClick={() => {
                  setSearchQuery("")
                  setSelectedCategory(null)
                }}
                className="mt-4"
              >
                Limpiar filtros
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}, (prevProps, nextProps) => {
  // Custom comparison to prevent unnecessary re-renders
  return (
    prevProps.user?.id === nextProps.user?.id &&
    prevProps.categories?.length === nextProps.categories?.length &&
    prevProps.initialProducts?.length === nextProps.initialProducts?.length &&
    JSON.stringify(prevProps.categories) === JSON.stringify(nextProps.categories) &&
    JSON.stringify(prevProps.initialProducts) === JSON.stringify(nextProps.initialProducts)
  )
})

export default CatalogClient
