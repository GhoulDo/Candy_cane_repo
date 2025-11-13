import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { jwtVerify } from "jose"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import ReportsAnalytics from "@/components/admin/reports-analytics"
import { startOfMonth, endOfMonth, subMonths } from "date-fns"

export default async function AdminReportsPage() {
  console.log("[Admin Reports] Page rendering started")
  
  const cookieStore = await cookies()
  const token = cookieStore.get("authToken")?.value

  if (!token) {
    console.log("[Admin Reports] No token found, redirecting to login")
    redirect("/login")
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret")
    const { payload } = await jwtVerify(token, secret)
    const userId = payload.userId as string
    const userRole = payload.role as string
    
    console.log("[Admin Reports] Token verified for user:", userId, "role:", userRole)

    if (userRole !== "admin") {
      console.log("[Admin Reports] User is not admin, redirecting to catalog")
      redirect("/catalog")
    }

    const supabase = await getSupabaseServerClient()

    // Get current month dates
    const startDate = startOfMonth(new Date())
    const endDate = endOfMonth(new Date())

    // Fetch sales data for current month (using correct field names)
    const { data: currentMonthOrders, error: currentError } = await supabase
      .from("orders")
      .select("total, created_at, status")
      .gte("created_at", startDate.toISOString())
      .lte("created_at", endDate.toISOString())
      .eq("status", "confirmed")

    if (currentError) {
      console.error("[Admin Reports] Error fetching current month orders:", currentError)
    }

    // Fetch sales data for last month
    const lastMonthStart = startOfMonth(subMonths(new Date(), 1))
    const lastMonthEnd = endOfMonth(subMonths(new Date(), 1))

    const { data: lastMonthOrders, error: lastError } = await supabase
      .from("orders")
      .select("total, created_at, status")
      .gte("created_at", lastMonthStart.toISOString())
      .lte("created_at", lastMonthEnd.toISOString())
      .eq("status", "confirmed")

    if (lastError) {
      console.error("[Admin Reports] Error fetching last month orders:", lastError)
    }

    // Fetch top selling products (adjusted query)
    const { data: topProducts, error: topError } = await supabase
      .from("order_items")
      .select(`
        product_id,
        quantity,
        unit_price,
        product:products(name)
      `)
      .order("created_at", { ascending: false })
      .limit(1000)

    if (topError) {
      console.error("[Admin Reports] Error fetching top products:", topError)
    }

    // Fetch all confirmed orders for analytics
    const { data: allOrders, error: allError } = await supabase
      .from("orders")
      .select("total, created_at, status")
      .eq("status", "confirmed")
      .order("created_at", { ascending: false })
      .limit(200)

    if (allError) {
      console.error("[Admin Reports] Error fetching all orders:", allError)
    }

    console.log("[Admin Reports] Data loaded:", {
      currentMonthOrders: currentMonthOrders?.length || 0,
      lastMonthOrders: lastMonthOrders?.length || 0,
      topProducts: topProducts?.length || 0,
      allOrders: allOrders?.length || 0
    })

    // Map top products to expected format
    const mappedTopProducts = topProducts?.map(item => ({
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      product: item.product || { name: 'Producto sin nombre', price: 0 }
    })) || []

    return (
      <ReportsAnalytics
        currentMonthOrders={currentMonthOrders || []}
        lastMonthOrders={lastMonthOrders || []}
        topProducts={mappedTopProducts}
        allOrders={allOrders || []}
      />
    )
    
  } catch (error) {
    console.error("[Admin Reports] JWT verification failed:", error)
    redirect("/login")
  }
}
