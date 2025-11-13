"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { createBrowserClient } from "@/lib/supabase/client"

export function AuthRedirect() {
  const router = useRouter()

  useEffect(() => {
    const checkUserAndRedirect = async () => {
      const supabase = createBrowserClient()

      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        // Get user role from users table
        const { data: userData } = await supabase.from("users").select("role").eq("auth_id", user.id).single()

        if (userData?.role === "admin") {
          router.push("/admin")
        } else {
          router.push("/catalog")
        }
      }
    }

    checkUserAndRedirect()
  }, [router])

  return null
}
