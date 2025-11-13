import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { jwtVerify } from "jose"
import AdminDashboard from "@/components/admin/admin-dashboard"
import { getSupabaseServerClient } from "@/lib/supabase/server"

export default async function AdminPage() {
  console.log("[Admin] Page rendering started")
  
  const cookieStore = await cookies()
  const token = cookieStore.get("authToken")?.value

  if (!token) {
    console.log("[Admin] No token found, redirecting to login")
    redirect("/login")
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret")
    const { payload } = await jwtVerify(token, secret)
    const userId = payload.userId as string
    
    console.log("[Admin] Token verified for user:", userId)

    const supabase = await getSupabaseServerClient()

    // Check if user is admin
    const { data: profile, error: profileError } = await supabase
      .from("users")
      .select("role")
      .eq("id", userId)
      .single()

    if (profileError || profile?.role !== "admin") {
      console.log("[Admin] User is not admin, redirecting to catalog")
      redirect("/catalog")
    }

    console.log("[Admin] Admin access granted for user:", userId)

    // Fetch dashboard stats
    const { count: totalProducts } = await supabase
      .from("products")
      .select("*", { count: "exact", head: true })

    const { count: totalOrders } = await supabase
      .from("orders")
      .select("*", { count: "exact", head: true })

    const { count: pendingOrders } = await supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending")

    const { data: lowStockProducts } = await supabase
      .from("products")
      .select("*")
      .lte("stock", 5)
      .eq("is_active", true)

    // Calculate total revenue from confirmed orders
    const { data: orders } = await supabase
      .from("orders")
      .select("total")
      .eq("status", "confirmed")

    const totalRevenue = orders?.reduce((sum, order) => sum + (order.total || 0), 0) || 0

    console.log("[Admin] Dashboard stats loaded:", {
      totalProducts: totalProducts || 0,
      totalOrders: totalOrders || 0,
      pendingOrders: pendingOrders || 0,
      lowStockProducts: lowStockProducts?.length || 0,
      totalRevenue
    })

    return (
      <AdminDashboard
        stats={{
          totalProducts: totalProducts || 0,
          totalOrders: totalOrders || 0,
          pendingOrders: pendingOrders || 0,
          lowStockProducts: lowStockProducts?.length || 0,
          totalRevenue,
        }}
      />
    )
    
  } catch (error) {
    console.error("[Admin] JWT verification failed:", error)
    redirect("/login")
  }
}
