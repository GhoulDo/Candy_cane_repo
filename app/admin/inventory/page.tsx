import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { jwtVerify } from "jose"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import InventoryManagement from "@/components/admin/inventory-management"

export default async function AdminInventoryPage() {
  console.log("[Admin Inventory] Page rendering started")
  
  const cookieStore = await cookies()
  const token = cookieStore.get("authToken")?.value

  if (!token) {
    console.log("[Admin Inventory] No token found, redirecting to login")
    redirect("/login")
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret")
    const { payload } = await jwtVerify(token, secret)
    const userId = payload.userId as string
    const userRole = payload.role as string
    
    console.log("[Admin Inventory] Token verified for user:", userId, "role:", userRole)

    if (userRole !== "admin") {
      console.log("[Admin Inventory] User is not admin, redirecting to catalog")
      redirect("/catalog")
    }

    const supabase = await getSupabaseServerClient()

    // Fetch products with inventory info, ordered by stock level
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select(`
        *,
        category:categories(name)
      `)
      .order("stock", { ascending: true })

    if (productsError) {
      console.error("[Admin Inventory] Error fetching products:", productsError)
    }

    // Fetch recent inventory movements with product details
    const { data: movements, error: movementsError } = await supabase
      .from("inventory_movements")
      .select(`
        *,
        product:products(name)
      `)
      .order("created_at", { ascending: false })
      .limit(100)

    if (movementsError) {
      console.error("[Admin Inventory] Error fetching movements:", movementsError)
    }

    console.log("[Admin Inventory] Data loaded:", {
      products: products?.length || 0,
      movements: movements?.length || 0
    })

    return <InventoryManagement products={products || []} movements={movements || []} />
    
  } catch (error) {
    console.error("[Admin Inventory] JWT verification failed:", error)
    redirect("/login")
  }
}
