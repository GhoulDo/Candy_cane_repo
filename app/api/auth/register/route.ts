import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase/server"
import bcrypt from "bcryptjs"

export async function POST(request: NextRequest) {
  try {
    const { email, password, full_name, phone, address, role } = await request.json()

    if (!email || !password || !full_name) {
      return NextResponse.json({ error: "Email, password y nombre completo son requeridos" }, { status: 400 })
    }

    // Validar rol
    const validRoles = ["client", "admin"]
    const userRole = role && validRoles.includes(role) ? role : "client"

    // Verificar si el usuario ya existe
    const supabase = await createServerClient()

    const { data: existingUser } = await supabase.from("users").select("id").eq("email", email.toLowerCase()).single()

    if (existingUser) {
      return NextResponse.json({ error: "El correo electrónico ya está registrado" }, { status: 400 })
    }

    // Hash de la contraseña
    const password_hash = await bcrypt.hash(password, 10)

    // Crear usuario en la base de datos
    const { data: newUser, error: insertError } = await supabase
      .from("users")
      .insert({
        email: email.toLowerCase(),
        password_hash,
        full_name,
        phone: phone || null,
        address: address || null,
        role: userRole, // Use the validated role
        is_active: true,
      })
      .select()
      .single()

    if (insertError) {
      console.error("[v0] Error creating user:", insertError)
      return NextResponse.json({ error: "Error al crear el usuario" }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Usuario registrado exitosamente",
      user: {
        id: newUser.id,
        email: newUser.email,
        full_name: newUser.full_name,
        role: newUser.role,
      },
    })
  } catch (error) {
    console.error("[v0] Registration error:", error)
    return NextResponse.json({ error: "Error en el servidor" }, { status: 500 })
  }
}
