import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { jwtVerify } from "jose"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import AccountingManagement from "@/components/admin/accounting-management"

export default async function AdminAccountingPage() {
  console.log("[Admin Accounting] Page rendering started")
  
  const cookieStore = await cookies()
  const token = cookieStore.get("authToken")?.value

  if (!token) {
    console.log("[Admin Accounting] No token found, redirecting to login")
    redirect("/login")
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret")
    const { payload } = await jwtVerify(token, secret)
    const userId = payload.userId as string
    const userRole = payload.role as string
    
    console.log("[Admin Accounting] Token verified for user:", userId, "role:", userRole)

    if (userRole !== "admin") {
      console.log("[Admin Accounting] User is not admin, redirecting to catalog")
      redirect("/catalog")
    }

    const supabase = await getSupabaseServerClient()

    // Fetch accounting entries with details
    const { data: entries, error: entriesError } = await supabase
      .from("accounting_entries")
      .select(`
        *,
        period:financial_periods(name),
        order:orders(id, total),
        lines:accounting_entry_lines(
          id,
          description,
          debit_amount,
          credit_amount,
          account:chart_of_accounts(code, name)
        )
      `)
      .order("entry_date", { ascending: false })
      .limit(100)

    // Fetch chart of accounts
    const { data: chartOfAccounts, error: chartError } = await supabase
      .from("chart_of_accounts")
      .select("*")
      .order("code")

    // Fetch financial periods
    const { data: periods, error: periodsError } = await supabase
      .from("financial_periods")
      .select("*")
      .order("start_date", { ascending: false })

    console.log("[Admin Accounting] Data loaded:", {
      entries: entries?.length || 0,
      chartOfAccounts: chartOfAccounts?.length || 0,
      periods: periods?.length || 0
    })

    return (
      <AccountingManagement
        entries={entries || []}
        chartOfAccounts={chartOfAccounts || []}
        periods={periods || []}
      />
    )
    
  } catch (error) {
    console.error("[Admin Accounting] JWT verification failed:", error)
    redirect("/login")
  }
}

