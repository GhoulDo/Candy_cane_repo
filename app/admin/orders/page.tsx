import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { jwtVerify } from "jose"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import OrdersManagement from "@/components/admin/orders-management"

export default async function AdminOrdersPage() {
  console.log("[Admin Orders] Page rendering started")
  
  const cookieStore = await cookies()
  const token = cookieStore.get("authToken")?.value

  if (!token) {
    console.log("[Admin Orders] No token found, redirecting to login")
    redirect("/login")
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret")
    const { payload } = await jwtVerify(token, secret)
    const userId = payload.userId as string
    const userRole = payload.role as string
    
    console.log("[Admin Orders] Token verified for user:", userId, "role:", userRole)

    if (userRole !== "admin") {
      console.log("[Admin Orders] User is not admin, redirecting to catalog")
      redirect("/catalog")
    }

    const supabase = await getSupabaseServerClient()

    // Fetch orders with user details and items
    const { data: orders, error: ordersError } = await supabase
      .from("orders")
      .select(`
        *,
        user:users(full_name, email, phone, address),
        order_items(
          id,
          quantity,
          unit_price,
          product:products(name)
        )
      `)
      .order("created_at", { ascending: false })

    if (ordersError) {
      console.error("[Admin Orders] Error fetching orders:", ordersError)
    }

    console.log("[Admin Orders] Data loaded:", {
      orders: orders?.length || 0
    })

    return <OrdersManagement orders={orders || []} />
    
  } catch (error) {
    console.error("[Admin Orders] JWT verification failed:", error)
    redirect("/login")
  }
}
