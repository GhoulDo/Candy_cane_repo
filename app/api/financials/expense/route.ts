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
    const userRole = payload.role as string

    if (userRole !== "admin") {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 })
    }

    // Get request data
    const { account_id, category, description, amount } = await request.json()

    if (!account_id || !category || !description || !amount) {
      return NextResponse.json({ error: "Todos los campos son requeridos" }, { status: 400 })
    }

    const supabase = await getSupabaseServerClient()

    // Get account to check balance
    const { data: account } = await supabase
      .from("financial_accounts")
      .select("current_balance")
      .eq("id", account_id)
      .single()

    if (!account) {
      return NextResponse.json({ error: "Cuenta no encontrada" }, { status: 404 })
    }

    if (account.current_balance < amount) {
      return NextResponse.json(
        { error: `Saldo insuficiente. Disponible: $${account.current_balance.toLocaleString("es-CO")}` },
        { status: 400 }
      )
    }

    // Call the RPC function
    const { data, error } = await supabase.rpc('fn_record_expense', {
      p_account_id: account_id,
      p_category: category,
      p_description: description,
      p_amount: parseFloat(amount.toString()),
      p_created_by: userId
    })

    if (error) {
      console.error("[API] Expense record error:", error)
      return NextResponse.json({ error: error.message || "Error al registrar el egreso" }, { status: 500 })
    }

    return NextResponse.json({ success: true, transaction_id: data })
  } catch (error: any) {
    console.error("[API] Record expense error:", error)
    return NextResponse.json({ error: error.message || "Error en el servidor" }, { status: 500 })
  }
}


