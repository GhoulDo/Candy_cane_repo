import { NextRequest, NextResponse } from "next/server"
import { jwtVerify } from "jose"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import { cookies } from "next/headers"

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "candy-cane-secret-key-change-in-production")

export async function POST(request: NextRequest) {
  try {
    // Verify JWT
    const cookieStore = await cookies()
    const token = cookieStore.get("authToken")?.value

    if (!token) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 })
    }

    const { payload } = await jwtVerify(token, JWT_SECRET)
    const userId = payload.userId as string

    // Get request data
    const { product_id, quantity = 1 } = await request.json()

    if (!product_id) {
      return NextResponse.json({ error: "product_id es requerido" }, { status: 400 })
    }

    const supabase = await getSupabaseServerClient()

    // Get product to check stock
    const { data: product } = await supabase
      .from("products")
      .select("stock, price")
      .eq("id", product_id)
      .single()

    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 })
    }

    // Get or create cart
    let { data: cart } = await supabase
      .from("carts")
      .select("id")
      .eq("user_id", userId)
      .eq("checked_out", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .single()

    if (!cart) {
      const { data: newCart, error: cartError } = await supabase
        .from("carts")
        .insert({ user_id: userId, checked_out: false })
        .select("id")
        .single()

      if (cartError) {
        console.error("[API] Cart creation error:", cartError)
        return NextResponse.json({ error: "Error al crear carrito" }, { status: 500 })
      }
      cart = newCart
    }

    // Check if product already in cart
    const { data: existingItem } = await supabase
      .from("cart_items")
      .select("*")
      .eq("cart_id", cart.id)
      .eq("product_id", product_id)
      .single()

    if (existingItem) {
      // Update quantity
      const newQuantity = existingItem.quantity + quantity

      if (newQuantity > product.stock) {
        return NextResponse.json(
          { error: `Stock insuficiente. Solo hay ${product.stock} unidades disponibles` },
          { status: 400 }
        )
      }

      const { error } = await supabase
        .from("cart_items")
        .update({ quantity: newQuantity })
        .eq("id", existingItem.id)

      if (error) {
        console.error("[API] Cart item update error:", error)
        return NextResponse.json({ error: "Error al actualizar carrito" }, { status: 500 })
      }
    } else {
      // Add new item
      if (quantity > product.stock) {
        return NextResponse.json(
          { error: `Stock insuficiente. Solo hay ${product.stock} unidades disponibles` },
          { status: 400 }
        )
      }

      const { error } = await supabase.from("cart_items").insert({
        cart_id: cart.id,
        product_id: product_id,
        quantity: quantity,
        unit_price: product.price,
      })

      if (error) {
        console.error("[API] Cart item insert error:", error)
        return NextResponse.json({ error: "Error al agregar al carrito" }, { status: 500 })
      }
    }

    return NextResponse.json({ success: true, message: "Producto agregado al carrito" })
  } catch (error: any) {
    console.error("[API] Add to cart error:", error)
    return NextResponse.json({ error: error.message || "Error en el servidor" }, { status: 500 })
  }
}

