import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { jwtVerify } from "jose"
import { getSupabaseServerClient } from "@/lib/supabase/server"

export async function PUT(request: NextRequest) {
  console.log("[API] User update endpoint called")
  
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get("authToken")?.value

    if (!token) {
      console.log("[API] No token found")
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    // Verify JWT token
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret")
    const { payload } = await jwtVerify(token, secret)
    const userId = payload.userId as string

    console.log("[API] Token verified for user:", userId)

    // Get update data
    const body = await request.json()
    const { name, phone, address } = body

    console.log("[API] Updating user data:", { name, phone, address })

    // Update user in database
    const supabase = await getSupabaseServerClient()
    const { data, error } = await supabase
      .from("users")
      .update({ name, phone, address })
      .eq("id", userId)
      .select()
      .single()

    if (error) {
      console.error("[API] Database error:", error)
      return NextResponse.json({ error: "Error al actualizar perfil" }, { status: 500 })
    }

    console.log("[API] User updated successfully")
    return NextResponse.json({ user: data })

  } catch (error) {
    console.error("[API] Update error:", error)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}