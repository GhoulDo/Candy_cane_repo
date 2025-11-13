import { getSupabaseServerClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import CatalogClient from "@/components/catalog/catalog-client"
import { cookies } from "next/headers"
import { jwtVerify } from "jose"

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "candy-cane-secret-key-change-in-production")

export default async function CatalogPage() {
  console.log("[DEBUG] CatalogPage: Starting render")
  
  // Verificar autenticación usando nuestro JWT personalizado
  const cookieStore = await cookies()
  const token = cookieStore.get("authToken")?.value

  console.log("[DEBUG] CatalogPage: Token present:", !!token)

  if (!token) {
    console.log("[DEBUG] CatalogPage: No token, redirecting to login")
    redirect("/login")
  }

  let user = null
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    user = payload
    console.log("[DEBUG] CatalogPage: JWT verified for user", payload.email)
  } catch (error) {
    console.log("[DEBUG] CatalogPage: Invalid JWT, redirecting to login")
    redirect("/login")
  }

  if (!user) {
    console.log("[DEBUG] CatalogPage: No user in JWT, redirecting to login")
    redirect("/login")
  }

  // Ahora obtener datos de Supabase usando el user ID del JWT
  const supabase = await getSupabaseServerClient()

  // Fetch user profile usando el ID del JWT
  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.userId)
    .single()

  // Fetch categories
  const { data: categories } = await supabase
    .from("categories")
    .select("*")
    .order("name")

  // Fetch active products with their categories
  const { data: products } = await supabase
    .from("products")
    .select(
      `
      *,
      category:categories(id, name)
    `,
    )
    .eq("is_active", true)
    .order("name")

  console.log("[DEBUG] CatalogPage: Data fetched", {
    profile: !!profile,
    categories: categories?.length || 0,
    products: products?.length || 0
  })

  return <CatalogClient user={profile} categories={categories || []} initialProducts={products || []} />
}
