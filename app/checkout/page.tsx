import { getSupabaseServerClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import CheckoutClient from "@/components/checkout/checkout-client"
import { cookies } from "next/headers"
import { jwtVerify } from "jose"

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "candy-cane-secret-key-change-in-production")

export default async function CheckoutPage() {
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

  // Fetch user profile using JWT user ID
  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.userId)
    .single()

  // Fetch cart with items
  const { data: cart } = await supabase
    .from("carts")
    .select(
      `
      id,
      cart_items (
        id,
        quantity,
        unit_price,
        product:products (
          id,
          name,
          price,
          stock
        )
      )
    `,
    )
    .eq("user_id", user.userId)
    .eq("checked_out", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .single()

  if (!cart || !cart.cart_items || cart.cart_items.length === 0) {
    redirect("/cart")
  }

  // Fetch active promotions
  const { data: promotions } = await supabase
    .from("promotions")
    .select("*")
    .eq("active", true)

  return <CheckoutClient user={profile} cart={cart} promotions={promotions || []} />
}
