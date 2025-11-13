import { NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { jwtVerify } from "jose"
import { getSupabaseServerClient } from "@/lib/supabase/server"

// GET - Listar productos
export async function GET(request: NextRequest) {
  console.log("[API Admin Products] GET request received")
  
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
    
    const { data: products, error } = await supabase
      .from("products")
      .select(`
        *,
        category:categories(id, name)
      `)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("[API Admin Products] Error:", error)
      return NextResponse.json({ error: "Error al obtener productos" }, { status: 500 })
    }

    return NextResponse.json({ products })

  } catch (error) {
    console.error("[API Admin Products] Error:", error)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}

// POST - Crear producto
export async function POST(request: NextRequest) {
  console.log("[API Admin Products] POST request received")
  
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
    const { name, description, price, stock, category_id, is_active = true } = body

    if (!name || !price) {
      return NextResponse.json({ error: "Nombre y precio son requeridos" }, { status: 400 })
    }

    const supabase = await getSupabaseServerClient()
    
    // Generar slug único
    const slug = name.toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .trim()

    const { data: product, error } = await supabase
      .from("products")
      .insert({
        name,
        slug,
        description,
        price: parseFloat(price),
        stock: parseInt(stock) || 0,
        category_id: category_id || null,
        is_active
      })
      .select()
      .single()

    if (error) {
      console.error("[API Admin Products] Insert error:", error)
      return NextResponse.json({ error: "Error al crear producto" }, { status: 500 })
    }

    console.log("[API Admin Products] Product created:", product.id)
    return NextResponse.json({ product })

  } catch (error) {
    console.error("[API Admin Products] Error:", error)
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 })
  }
}