import { type NextRequest, NextResponse } from "next/server"
import { jwtVerify } from "jose"
import { createServerClient } from "@/lib/supabase/server"

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "candy-cane-secret-key-change-in-production")

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("auth-token")?.value

    if (!token) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 })
    }

    // Verificar JWT
    const { payload } = await jwtVerify(token, JWT_SECRET)

    const supabase = await createServerClient()

    // Obtener datos actualizados del usuario
    const { data: user, error } = await supabase
      .from("users")
      .select("id, email, full_name, phone, address, role, is_active")
      .eq("id", payload.userId as string)
      .eq("is_active", true)
      .single()

    if (error || !user) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
    }

    return NextResponse.json({ user })
  } catch (error) {
    console.error("[v0] Auth verification error:", error)
    return NextResponse.json({ error: "Token inválido" }, { status: 401 })
  }
}
