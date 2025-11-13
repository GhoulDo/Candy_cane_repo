import { getSupabaseServerClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import CartClient from "@/components/cart/cart-client"
import { cookies } from "next/headers"
import { jwtVerify } from "jose"

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "candy-cane-secret-key-change-in-production")

export default async function CartPage() {
  console.log("[DEBUG] CartPage: Starting render")
  
  // Verificar autenticación usando nuestro JWT personalizado
  const cookieStore = await cookies()
  const token = cookieStore.get("authToken")?.value

  if (!token) {
    redirect("/login")
  }

  let user = null
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    user = payload
    console.log("[DEBUG] CartPage: JWT verified for user", payload.email)
  } catch (error) {
    console.log("[DEBUG] CartPage: Invalid JWT, redirecting to login")
    redirect("/login")
  }

  const supabase = await getSupabaseServerClient()

  // Fetch user profile usando el ID del JWT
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
          description,
          price,
          stock,
          category:categories(name)
        )
      )
    `,
    )
    .eq("user_id", user.userId)
    .eq("checked_out", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .single()

  // Fetch active promotions
  const { data: promotions } = await supabase
    .from("promotions")
    .select("*")
    .eq("active", true)

  return <CartClient user={profile} cart={cart} promotions={promotions || []} />
}
