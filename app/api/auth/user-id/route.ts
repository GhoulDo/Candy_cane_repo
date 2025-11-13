import { type NextRequest, NextResponse } from "next/server"
import { jwtVerify } from "jose"

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "candy-cane-secret-key-change-in-production")

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("authToken")?.value

    if (!token) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 })
    }

    // Verificar JWT
    const { payload } = await jwtVerify(token, JWT_SECRET)

    return NextResponse.json({ userId: payload.userId })
  } catch (error) {
    console.error("[API] User ID verification error:", error)
    return NextResponse.json({ error: "Token inválido" }, { status: 401 })
  }
}

