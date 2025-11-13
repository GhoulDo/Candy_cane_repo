"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { AdminLayout } from "./admin-layout"
import { Search, FileText, Calendar, DollarSign, TrendingUp, TrendingDown, Book } from "lucide-react"
import { format } from "date-fns"
import { es } from "date-fns/locale"

interface AccountingEntry {
  id: string
  entry_number: string
  description: string
  entry_date: string
  is_balanced: boolean
  total_debit: number
  total_credit: number
  order: {
    id: string
    total: number
  } | null
  period: {
    name: string
  } | null
  lines: Array<{
    id: string
    description: string
    debit_amount: number
    credit_amount: number
    account: {
      code: string
      name: string
    }
  }>
}

interface ChartOfAccount {
  id: string
  code: string
  name: string
  account_type: string
  is_active: boolean
}

interface FinancialPeriod {
  id: string
  name: string
  start_date: string
  end_date: string
  is_closed: boolean
}

interface AccountingManagementProps {
  entries: AccountingEntry[]
  chartOfAccounts: ChartOfAccount[]
  periods: FinancialPeriod[]
}

const accountTypeLabels: Record<string, { label: string; color: string }> = {
  asset: { label: "Activo", color: "bg-blue-100 text-blue-800" },
  liability: { label: "Pasivo", color: "bg-red-100 text-red-800" },
  equity: { label: "Patrimonio", color: "bg-green-100 text-green-800" },
  revenue: { label: "Ingreso", color: "bg-purple-100 text-purple-800" },
  expense: { label: "Gasto", color: "bg-orange-100 text-orange-800" },
}

export default function AccountingManagement({
  entries,
  chartOfAccounts,
  periods
}: AccountingManagementProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedEntry, setSelectedEntry] = useState<AccountingEntry | null>(null)

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) =>
      entry.entry_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.description.toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [entries, searchQuery])

  // Calculate accounting summary
  const totalDebits = useMemo(() => filteredEntries.reduce((sum, e) => sum + e.total_debit, 0), [filteredEntries])
  const totalCredits = useMemo(() => filteredEntries.reduce((sum, e) => sum + e.total_credit, 0), [filteredEntries])
  const isBalanced = Math.abs(totalDebits - totalCredits) < 0.01

  // Group accounts by type
  const accountsByType = useMemo(() => {
    const grouped: Record<string, ChartOfAccount[]> = {}
    chartOfAccounts.forEach((account) => {
      if (!grouped[account.account_type]) {
        grouped[account.account_type] = []
      }
      grouped[account.account_type].push(account)
    })
    return grouped
  }, [chartOfAccounts])

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="font-serif text-4xl font-bold mb-2">Contabilidad</h1>
          <p className="text-muted-foreground">Gestión de asientos contables y plan de cuentas</p>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Débitos</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                ${totalDebits.toLocaleString("es-CO")}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Créditos</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                ${totalCredits.toLocaleString("es-CO")}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Balance</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${Math.abs(totalDebits - totalCredits).toLocaleString("es-CO")}
              </div>
              <Badge variant={isBalanced ? "default" : "destructive"} className="mt-1">
                {isBalanced ? "Balanceado" : "Desbalanceado"}
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Asientos</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{entries.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Registrados</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="entries" className="space-y-4">
          <TabsList>
            <TabsTrigger value="entries">Asientos Contables</TabsTrigger>
            <TabsTrigger value="chart">Plan de Cuentas</TabsTrigger>
            <TabsTrigger value="periods">Períodos Fiscales</TabsTrigger>
          </TabsList>

          {/* Accounting Entries Tab */}
          <TabsContent value="entries" className="space-y-4">
            {/* Search */}
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Buscar por número o descripción..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Entries Table */}
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Número</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead>Débito</TableHead>
                    <TableHead>Crédito</TableHead>
                    <TableHead>Período</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEntries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                        No se encontraron asientos contables
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredEntries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-mono text-sm">{entry.entry_number}</TableCell>
                        <TableCell>
                          {format(new Date(entry.entry_date), "PPP", { locale: es })}
                        </TableCell>
                        <TableCell>{entry.description}</TableCell>
                        <TableCell className="font-medium text-blue-600">
                          ${entry.total_debit.toLocaleString("es-CO")}
                        </TableCell>
                        <TableCell className="font-medium text-red-600">
                          ${entry.total_credit.toLocaleString("es-CO")}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{entry.period?.name || "N/A"}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant={entry.is_balanced ? "default" : "destructive"}>
                            {entry.is_balanced ? "Balanceado" : "Desbalanceado"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* Chart of Accounts Tab */}
          <TabsContent value="chart" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Book className="h-5 w-5" />
                  Plan de Cuentas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {Object.entries(accountsByType).map(([type, accounts]) => (
                    <div key={type}>
                      <h3 className="font-semibold text-lg mb-3">
                        {accountTypeLabels[type]?.label || type}
                      </h3>
                      <div className="space-y-2">
                        {accounts.map((account) => (
                          <div
                            key={account.id}
                            className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent"
                          >
                            <div className="flex items-center gap-3">
                              <code className="text-sm font-mono bg-muted px-2 py-1 rounded">
                                {account.code}
                              </code>
                              <span className="font-medium">{account.name}</span>
                            </div>
                            <Badge
                              variant={account.is_active ? "default" : "secondary"}
                            >
                              {account.is_active ? "Activo" : "Inactivo"}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Financial Periods Tab */}
          <TabsContent value="periods" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Períodos Fiscales
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {periods.map((period) => (
                    <div
                      key={period.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div>
                        <p className="font-medium">{period.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(period.start_date), "PP", { locale: es })} -{" "}
                          {format(new Date(period.end_date), "PP", { locale: es })}
                        </p>
                      </div>
                      <Badge variant={period.is_closed ? "secondary" : "default"}>
                        {period.is_closed ? "Cerrado" : "Abierto"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  )
}

