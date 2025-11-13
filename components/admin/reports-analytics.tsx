"use client"

import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AdminLayout } from "./admin-layout"
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, Package } from "lucide-react"
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts"
import { format, startOfDay, parseISO } from "date-fns"
import { es } from "date-fns/locale"

interface Order {
  total: number
  created_at: string
  status: string
}

interface TopProduct {
  product_id: string
  quantity: number
  unit_price: number
  product: {
    name: string
    price?: number
  }
}

interface ReportsAnalyticsProps {
  currentMonthOrders: Order[]
  lastMonthOrders: Order[]
  topProducts: TopProduct[]
  allOrders: Order[]
}

export default function ReportsAnalytics({
  currentMonthOrders,
  lastMonthOrders,
  topProducts,
  allOrders,
}: ReportsAnalyticsProps) {
  // Calculate metrics
  const currentMonthRevenue = currentMonthOrders.reduce((sum, order) => sum + order.total, 0)
  const lastMonthRevenue = lastMonthOrders.reduce((sum, order) => sum + order.total, 0)
  const revenueChange = lastMonthRevenue > 0 ? ((currentMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 : 0

  const currentMonthOrdersCount = currentMonthOrders.length
  const lastMonthOrdersCount = lastMonthOrders.length
  const ordersChange =
    lastMonthOrdersCount > 0 ? ((currentMonthOrdersCount - lastMonthOrdersCount) / lastMonthOrdersCount) * 100 : 0

  const averageOrderValue = currentMonthOrdersCount > 0 ? currentMonthRevenue / currentMonthOrdersCount : 0

  // Process top products
  const productSales = useMemo(() => {
    const salesMap = new Map<string, { name: string; quantity: number; revenue: number }>()

    topProducts.forEach((item) => {
      const existing = salesMap.get(item.product_id)
      const revenue = item.quantity * item.unit_price
      if (existing) {
        existing.quantity += item.quantity
        existing.revenue += revenue
      } else {
        salesMap.set(item.product_id, {
          name: item.product.name,
          quantity: item.quantity,
          revenue: revenue,
        })
      }
    })

    return Array.from(salesMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
  }, [topProducts])

  // Process daily sales for chart
  const dailySales = useMemo(() => {
    const salesByDay = new Map<string, number>()

    allOrders.forEach((order) => {
      const day = format(startOfDay(parseISO(order.created_at)), "dd MMM", { locale: es })
      salesByDay.set(day, (salesByDay.get(day) || 0) + order.total)
    })

    return Array.from(salesByDay.entries())
      .map(([date, amount]) => ({ date, amount }))
      .reverse()
      .slice(0, 30)
  }, [allOrders])

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="font-serif text-3xl font-bold">Reportes y Análisis</h1>
          <p className="text-muted-foreground">Estadísticas y métricas del negocio</p>
        </div>

        {/* Key Metrics */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ingresos del Mes</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${currentMonthRevenue.toLocaleString("es-CO")}</div>
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                {revenueChange >= 0 ? (
                  <>
                    <TrendingUp className="h-3 w-3 text-green-600" />
                    <span className="text-green-600">+{revenueChange.toFixed(1)}%</span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="h-3 w-3 text-red-600" />
                    <span className="text-red-600">{revenueChange.toFixed(1)}%</span>
                  </>
                )}
                <span>vs mes anterior</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Órdenes del Mes</CardTitle>
              <ShoppingCart className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{currentMonthOrdersCount}</div>
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                {ordersChange >= 0 ? (
                  <>
                    <TrendingUp className="h-3 w-3 text-green-600" />
                    <span className="text-green-600">+{ordersChange.toFixed(1)}%</span>
                  </>
                ) : (
                  <>
                    <TrendingDown className="h-3 w-3 text-red-600" />
                    <span className="text-red-600">{ordersChange.toFixed(1)}%</span>
                  </>
                )}
                <span>vs mes anterior</span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ticket Promedio</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${averageOrderValue.toLocaleString("es-CO")}</div>
              <p className="text-xs text-muted-foreground mt-1">Por orden</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Productos Vendidos</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{topProducts.reduce((sum, item) => sum + item.quantity, 0)}</div>
              <p className="text-xs text-muted-foreground mt-1">Unidades este mes</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Ventas Diarias (Últimos 30 días)</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={dailySales}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value: number) => `$${value.toLocaleString("es-CO")}`}
                    labelStyle={{ color: "#000" }}
                  />
                  <Line type="monotone" dataKey="amount" stroke="hsl(var(--primary))" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Top 5 Productos Más Vendidos</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={productSales} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tick={{ fontSize: 12 }} />
                  <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(value: number) => `$${value.toLocaleString("es-CO")}`}
                    labelStyle={{ color: "#000" }}
                  />
                  <Bar dataKey="revenue" fill="hsl(var(--primary))" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Top Products Table */}
        <Card>
          <CardHeader>
            <CardTitle>Productos Más Vendidos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {productSales.map((product, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">{index + 1}</span>
                    </div>
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-sm text-muted-foreground">{product.quantity} unidades vendidas</p>
                    </div>
                  </div>
                  <p className="text-lg font-bold text-primary">${product.revenue.toLocaleString("es-CO")}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  )
}
