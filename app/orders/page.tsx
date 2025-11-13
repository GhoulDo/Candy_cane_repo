import { getSupabaseServerClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import OrdersClient from "@/components/orders/orders-client"
import { cookies } from "next/headers"
import { jwtVerify } from "jose"

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "candy-cane-secret-key-change-in-production")

export default async function OrdersPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get("authToken")?.value

  if (!token) {
    redirect("/login")
  }

  let user = null
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    user = payload
  } catch (error) {
    redirect("/login")
  }

  const supabase = await getSupabaseServerClient()

  // Fetch user orders
  const { data: orders } = await supabase
    .from("orders")
    .select(
      `
      *,
      order_items (
        id,
        quantity,
        unit_price,
        product:products (
          name
        )
      )
    `,
    )
    .eq("user_id", user.userId)
    .order("created_at", { ascending: false })

  return <OrdersClient orders={orders || []} />
}
