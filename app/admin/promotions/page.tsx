import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { jwtVerify } from "jose"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import PromotionsManagement from "@/components/admin/promotions-management"

export default async function AdminPromotionsPage() {
  console.log("[Admin Promotions] Page rendering started")
  
  const cookieStore = await cookies()
  const token = cookieStore.get("authToken")?.value

  if (!token) {
    console.log("[Admin Promotions] No token found, redirecting to login")
    redirect("/login")
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret")
    const { payload } = await jwtVerify(token, secret)
    const userId = payload.userId as string
    const userRole = payload.role as string
    
    console.log("[Admin Promotions] Token verified for user:", userId, "role:", userRole)

    if (userRole !== "admin") {
      console.log("[Admin Promotions] User is not admin, redirecting to catalog")
      redirect("/catalog")
    }

    const supabase = await getSupabaseServerClient()

    // Fetch promotions
    const { data: promotions, error: promotionsError } = await supabase
      .from("promotions")
      .select("*")
      .order("created_at", { ascending: false })

    if (promotionsError) {
      console.error("[Admin Promotions] Error fetching promotions:", promotionsError)
    }

    console.log("[Admin Promotions] Data loaded:", {
      promotions: promotions?.length || 0
    })

    return <PromotionsManagement promotions={promotions || []} />
    
  } catch (error) {
    console.error("[Admin Promotions] JWT verification failed:", error)
    redirect("/login")
  }
}
