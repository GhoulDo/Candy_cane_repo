import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { jwtVerify } from "jose"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import ProductsManagement from "@/components/admin/products-management"

export default async function AdminProductsPage() {
  console.log("[Admin Products] Page rendering started")
  
  const cookieStore = await cookies()
  const token = cookieStore.get("authToken")?.value

  if (!token) {
    console.log("[Admin Products] No token found, redirecting to login")
    redirect("/login")
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret")
    const { payload } = await jwtVerify(token, secret)
    const userId = payload.userId as string
    const userRole = payload.role as string
    
    console.log("[Admin Products] Token verified for user:", userId, "role:", userRole)

    if (userRole !== "admin") {
      console.log("[Admin Products] User is not admin, redirecting to catalog")
      redirect("/catalog")
    }

    const supabase = await getSupabaseServerClient()

    // Fetch products with categories
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select(`
        *,
        category:categories(id, name)
      `)
      .order("created_at", { ascending: false })

    if (productsError) {
      console.error("[Admin Products] Error fetching products:", productsError)
    }

    // Fetch categories
    const { data: categories, error: categoriesError } = await supabase
      .from("categories")
      .select("*")
      .order("name")

    if (categoriesError) {
      console.error("[Admin Products] Error fetching categories:", categoriesError)
    }

    console.log("[Admin Products] Data loaded:", {
      products: products?.length || 0,
      categories: categories?.length || 0
    })

    return <ProductsManagement products={products || []} categories={categories || []} />
    
  } catch (error) {
    console.error("[Admin Products] JWT verification failed:", error)
    redirect("/login")
  }
}
