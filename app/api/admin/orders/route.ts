import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { jwtVerify } from "jose"
import { getSupabaseServerClient } from "@/lib/supabase/server"

// GET - Listar órdenes
export async function GET(request: NextRequest) {
  console.log("[API Admin Orders] GET request received")
  
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get("authToken")?.value

    if (!token) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret")
    const { payload } = await jwtVerify(token, secret)
    const userRole = payload.role as string

    if (userRole !== "admin") {
      return NextResponse.json({ error: "Acceso denegado" }, { status: 403 })
    }

    const supabase = await getSupabaseServerClient()
    
    const { data: orders, error } = await supabase
      .from("orders")
      .select(`
        *,
        user:users(full_name, email, phone),
        order_items(
          id,
          quantity,
          unit_price,
          product:products(name, price)
        )
      `)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("[API Admin Orders] Error:", error)
      return NextResponse.json({ error: "Error al obtener órdenes" }, { status: 500 })
    }

    return NextResponse.json({ orders })

  } catch (error) {
    console.error("[API Admin Orders] Error:", error)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}

// PATCH - Actualizar estado de orden
export async function PATCH(request: NextRequest) {
  console.log("[API Admin Orders] PATCH request received")
  
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get("authToken")?.value

    if (!token) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret")
    const { payload } = await jwtVerify(token, secret)
    const userRole = payload.role as string

    if (userRole !== "admin") {
      return NextResponse.json({ error: "Acceso denegado" }, { status: 403 })
    }

    const body = await request.json()
    const { orderId, status } = body

    if (!orderId || !status) {
      return NextResponse.json({ error: "ID de orden y estado son requeridos" }, { status: 400 })
    }

    const validStatuses = ["pending", "confirmed", "rejected"]
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: "Estado inválido" }, { status: 400 })
    }

    const supabase = await getSupabaseServerClient()
    
    const { data: order, error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", orderId)
      .select()
      .single()

    if (error) {
      console.error("[API Admin Orders] Update error:", error)
      return NextResponse.json({ error: "Error al actualizar orden" }, { status: 500 })
    }

    console.log("[API Admin Orders] Order updated:", orderId, "status:", status)
    return NextResponse.json({ order })

  } catch (error) {
    console.error("[API Admin Orders] Error:", error)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}