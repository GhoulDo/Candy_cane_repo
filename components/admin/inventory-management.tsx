"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { AdminLayout } from "./admin-layout"
import { Search, AlertTriangle, TrendingUp, TrendingDown } from "lucide-react"
import { StockAdjustmentDialog } from "./stock-adjustment-dialog"
import { format } from "date-fns"
import { es } from "date-fns/locale"

interface Product {
  id: string
  name: string
  stock: number
  category: {
    name: string
  }
}

interface Movement {
  id: string
  reason: "sale" | "restock" | "adjustment" | "initial"
  change: number
  notes: string | null
  related_order: string | null
  created_at: string
  created_by: string | null
  product: {
    name: string
  }
}

interface InventoryManagementProps {
  products: Product[]
  movements: Movement[]
}

export default function InventoryManagement({ products, movements }: InventoryManagementProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const lowStockProducts = products.filter((p) => p.stock <= 5)

  const filteredProducts = products.filter((product) => product.name.toLowerCase().includes(searchQuery.toLowerCase()))

  const handleAdjustStock = (product: Product) => {
    setSelectedProduct(product)
    setDialogOpen(true)
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-bold">Control de Inventario</h1>
          <p className="text-muted-foreground">Gestiona el stock y movimientos de productos</p>
        </div>

        {/* Alert for low stock */}
        {lowStockProducts.length > 0 && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-destructive">Alerta de Stock Bajo</p>
              <p className="text-sm text-muted-foreground">
                {lowStockProducts.length} {lowStockProducts.length === 1 ? "producto tiene" : "productos tienen"} stock
                bajo (≤5 unidades)
              </p>
            </div>
          </div>
        )}

        <Tabs defaultValue="products" className="space-y-6">
          <TabsList>
            <TabsTrigger value="products">Productos</TabsTrigger>
            <TabsTrigger value="movements">Movimientos</TabsTrigger>
          </TabsList>

          <TabsContent value="products" className="space-y-4">
            {/* Search */}
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Buscar productos..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Products Table */}
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Stock Actual</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                        No se encontraron productos
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredProducts.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{product.category.name}</Badge>
                        </TableCell>
                        <TableCell>
                          <span className={product.stock <= 5 ? "text-destructive font-bold" : "font-medium"}>
                            {product.stock} unidades
                          </span>
                        </TableCell>
                        <TableCell>
                          {product.stock === 0 ? (
                            <Badge variant="destructive">Agotado</Badge>
                          ) : product.stock <= 5 ? (
                            <Badge variant="secondary">Stock Bajo</Badge>
                          ) : (
                            <Badge variant="default">Disponible</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" onClick={() => handleAdjustStock(product)}>
                            Ajustar Stock
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="movements" className="space-y-4">
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Producto</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead>Cambio</TableHead>
                    <TableHead>Orden</TableHead>
                    <TableHead>Notas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                        No hay movimientos registrados
                      </TableCell>
                    </TableRow>
                  ) : (
                    movements.map((movement) => (
                      <TableRow key={movement.id}>
                        <TableCell className="text-sm">
                          {format(new Date(movement.created_at), "PPp", { locale: es })}
                        </TableCell>
                        <TableCell className="font-medium">{movement.product.name}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              movement.reason === "restock" || movement.reason === "initial"
                                ? "default"
                                : "secondary"
                            }
                          >
                            {movement.reason === "sale"
                              ? "Venta"
                              : movement.reason === "restock"
                                ? "Reabastecimiento"
                                : movement.reason === "adjustment"
                                  ? "Ajuste"
                                  : "Inicial"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {movement.change > 0 ? (
                              <TrendingUp className="h-4 w-4 text-green-600" />
                            ) : (
                              <TrendingDown className="h-4 w-4 text-red-600" />
                            )}
                            <span className={movement.change > 0 ? "text-green-600" : "text-red-600"}>
                              {movement.change > 0 ? "+" : ""}
                              {movement.change}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">Ref: {movement.related_order?.slice(0, 8) || "N/A"}</Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{movement.notes || "-"}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <StockAdjustmentDialog product={selectedProduct} open={dialogOpen} onOpenChange={setDialogOpen} />
    </AdminLayout>
  )
}
