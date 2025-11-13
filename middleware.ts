import { NextResponse, type NextRequest } from "next/server"
import { jwtVerify } from "jose"

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "candy-cane-secret-key-change-in-production")

export async function middleware(request: NextRequest) {
  const token = request.cookies.get("authToken")?.value
  const { pathname } = request.nextUrl

  console.log("[DEBUG] Middleware:", pathname, "Token present:", !!token)

  // Skip middleware for API routes and static files
  if (pathname.startsWith('/api') || pathname.startsWith('/_next') || pathname.includes('.')) {
    return NextResponse.next()
  }

  let user = null
  if (token) {
    try {
      const { payload } = await jwtVerify(token, JWT_SECRET)
      user = payload
      console.log("[DEBUG] Middleware: Token verified for user", payload.email)
    } catch (error) {
      // Token invalid or expired - only log in development
      console.log("[DEBUG] Middleware: Token verification failed", error instanceof Error ? error.message : String(error))
    }
  }

  // Redirect authenticated users away from auth pages and home page FIRST
  if (user && (pathname === "/login" || pathname === "/register" || pathname === "/")) {
    if (user.role === "admin") {
      return NextResponse.redirect(new URL("/admin", request.url))
    }
    return NextResponse.redirect(new URL("/catalog", request.url))
  }

  // Protect admin routes
  if (pathname.startsWith("/admin")) {
    if (!user) {
      return NextResponse.redirect(new URL("/login", request.url))
    }

    // Check if user has admin role
    if (user.role !== "admin") {
      return NextResponse.redirect(new URL("/catalog", request.url))
    }
  }

  // Protect client routes (catalog, cart, checkout, orders, profile)
  const protectedClientRoutes = ["/catalog", "/cart", "/checkout", "/orders", "/profile"]
  if (protectedClientRoutes.some((route) => pathname.startsWith(route))) {
    if (!user) {
      return NextResponse.redirect(new URL("/login", request.url))
    }
    // If user is authenticated and accessing these routes, allow access
    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
