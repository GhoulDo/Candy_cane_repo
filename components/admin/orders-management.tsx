"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AdminLayout } from "./admin-layout"
import { Search, Eye } from "lucide-react"
import { OrderDetailDialog } from "./order-detail-dialog"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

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

interface OrdersManagementProps {
  orders: Order[]
}

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "Pendiente", variant: "secondary" },
  confirmed: { label: "Confirmado", variant: "default" },
  rejected: { label: "Rechazado", variant: "destructive" },
}

export default function OrdersManagement({ orders: initialOrders }: OrdersManagementProps) {
  const [orders, setOrders] = useState(initialOrders)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      searchQuery === "" ||
      order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.user.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.user.email.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesStatus = statusFilter === "all" || order.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const handleViewOrder = (order: Order) => {
    setSelectedOrder(order)
    setDialogOpen(true)
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-bold">Gestión de Órdenes</h1>
          <p className="text-muted-foreground">Administra los pedidos de los clientes</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Buscar por ID, cliente o email..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="Filtrar por estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los estados</SelectItem>
              <SelectItem value="pending">Pendiente</SelectItem>
              <SelectItem value="confirmed">Confirmado</SelectItem>
              <SelectItem value="rejected">Rechazado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Orders Table */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID Orden</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOrders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    No se encontraron órdenes
                  </TableCell>
                </TableRow>
              ) : (
                filteredOrders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell>
                      <div className="font-mono text-sm">#{order.id.slice(0, 8)}</div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{order.user.full_name}</div>
                      <div className="text-sm text-muted-foreground">{order.user.email}</div>
                      {order.user.address && (
                        <div className="text-xs text-muted-foreground mt-1">
                          📍 {order.user.address}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">{format(new Date(order.created_at), "PPP", { locale: es })}</div>
                      <div className="text-xs text-muted-foreground">
                        {format(new Date(order.created_at), "p", { locale: es })}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">${order.total.toLocaleString("es-CO")}</div>
                      {order.discount > 0 && (
                        <div className="text-xs text-primary">-${order.discount.toLocaleString("es-CO")}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusLabels[order.status]?.variant || "outline"}>
                        {statusLabels[order.status]?.label || order.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleViewOrder(order)}>
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Summary */}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">Total Órdenes</p>
            <p className="text-2xl font-bold">{filteredOrders.length}</p>
          </div>
          <div className="border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">Órdenes Pendientes</p>
            <p className="text-2xl font-bold text-primary">
              {filteredOrders.filter((o) => o.status === "pending").length}
            </p>
          </div>
          <div className="border rounded-lg p-4">
            <p className="text-sm text-muted-foreground">Total Ventas</p>
            <p className="text-2xl font-bold">
              ${filteredOrders.reduce((sum, o) => sum + o.total, 0).toLocaleString("es-CO")}
            </p>
          </div>
        </div>
      </div>

      <OrderDetailDialog order={selectedOrder} open={dialogOpen} onOpenChange={setDialogOpen} />
    </AdminLayout>
  )
}
