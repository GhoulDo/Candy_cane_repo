import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { jwtVerify } from "jose"
import ProfileClient from "@/components/profile/profile-client"
import { getSupabaseServerClient } from "@/lib/supabase/server"

export default async function ProfilePage() {
  console.log("[Profile] Page rendering started")
  
  const cookieStore = await cookies()
  const token = cookieStore.get("authToken")?.value

  if (!token) {
    console.log("[Profile] No token found, redirecting to login")
    redirect("/login")
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret")
    const { payload } = await jwtVerify(token, secret)
    const userId = payload.userId as string
    
    console.log("[Profile] Token verified for user:", userId)

    // Get user data from database
    const supabase = await getSupabaseServerClient()
    const { data: profile, error } = await supabase
      .from("users")
      .select("*")
      .eq("id", userId)
      .single()

    if (error) {
      console.error("[Profile] Error fetching user data:", error)
      redirect("/login")
    }

    console.log("[Profile] User profile loaded:", profile?.email)
    return <ProfileClient user={profile} />
    
  } catch (error) {
    console.error("[Profile] JWT verification failed:", error)
    redirect("/login")
  }
}
