import { NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function POST() {
  console.log("[API] Logout endpoint called")
  
  try {
    const cookieStore = await cookies()
    
    // Clear the auth token cookie multiple ways to ensure it's removed
    cookieStore.delete("authToken")
    
    // Also set it to empty with past expiration as backup
    cookieStore.set("authToken", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: new Date(0),
      path: "/",
      maxAge: 0
    })

    console.log("[API] Auth token cleared successfully")

    // Return success JSON response
    const response = NextResponse.json({ success: true })
    
    // Also clear cookie in response headers as additional security
    response.cookies.set("authToken", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: new Date(0),
      path: "/",
      maxAge: 0
    })

    return response
  } catch (error) {
    console.error("[API] Logout error:", error)
    return NextResponse.json({ error: "Error en el servidor" }, { status: 500 })
  }
}
