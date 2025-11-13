import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { jwtVerify } from "jose"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import FinancialsManagement from "@/components/admin/financials-management"

export default async function AdminFinancialsPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get("authToken")?.value

  if (!token) {
    redirect("/login")
  }

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret")
    const { payload } = await jwtVerify(token, secret)
    const userId = payload.userId as string
    const userRole = payload.role as string
    
    if (userRole !== "admin") {
      redirect("/catalog")
    }

    const supabase = await getSupabaseServerClient()

    // Fetch financial accounts
    const { data: accounts, error: accountsError } = await supabase
      .from("financial_accounts")
      .select("*")
      .order("created_at")

    // Fetch recent transactions
    const { data: transactions, error: transactionsError } = await supabase
      .from("financial_transactions")
      .select(`
        *,
        account:financial_accounts(name),
        created_by_user:users(full_name)
      `)
      .order("created_at", { ascending: false })
      .limit(50)

    // Fetch categories
    const { data: categories, error: categoriesError } = await supabase
      .from("financial_categories")
      .select("*")
      .order("type", { ascending: false })

    // Calculate financial summary
    const businessBalance = accounts?.filter(a => !a.is_personal)
      .reduce((sum, a) => sum + (a.current_balance || 0), 0) || 0
    const personalBalance = accounts?.filter(a => a.is_personal)
      .reduce((sum, a) => sum + (a.current_balance || 0), 0) || 0

    const totalIncome = transactions?.filter(t => t.transaction_type === 'income')
      .reduce((sum, t) => sum + (t.amount || 0), 0) || 0
    const totalExpenses = transactions?.filter(t => t.transaction_type === 'expense')
      .reduce((sum, t) => sum + (t.amount || 0), 0) || 0

    return (
      <FinancialsManagement
        accounts={accounts || []}
        transactions={transactions || []}
        categories={categories || []}
        summary={{
          businessBalance,
          personalBalance,
          totalIncome,
          totalExpenses,
          netProfit: totalIncome - totalExpenses
        }}
      />
    )
  } catch (error) {
    console.error("[Admin Financials] Error:", error)
    redirect("/login")
  }
}

