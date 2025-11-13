import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { jwtVerify } from "jose"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import CategoriesManagement from "@/components/admin/categories-management"

export default async function AdminCategoriesPage() {
  console.log("[Admin Categories] Page rendering started")
  
  const cookieStore = await cookies()
  const token = cookieStore.get("authToken")?.value

  if (!token) {
    console.log("[Admin Categories] No token found, redirecting to login")
    redirect("/login")
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret")
    const { payload } = await jwtVerify(token, secret)
    const userId = payload.userId as string
    const userRole = payload.role as string
    
    console.log("[Admin Categories] Token verified for user:", userId, "role:", userRole)

    if (userRole !== "admin") {
      console.log("[Admin Categories] User is not admin, redirecting to catalog")
      redirect("/catalog")
    }

    const supabase = await getSupabaseServerClient()

    // Fetch categories with product count
    const { data: categories, error: categoriesError } = await supabase
      .from("categories")
      .select(`
        *,
        products(count)
      `)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true })

    if (categoriesError) {
      console.error("[Admin Categories] Error fetching categories:", categoriesError)
    }

    console.log("[Admin Categories] Data loaded:", {
      categories: categories?.length || 0
    })

    return <CategoriesManagement categories={categories || []} />
    
  } catch (error) {
    console.error("[Admin Categories] JWT verification failed:", error)
    redirect("/login")
  }
}
