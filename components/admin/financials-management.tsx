"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AdminLayout } from "./admin-layout"
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  CreditCard,
  Search,
  Plus,
  ArrowRight,
  ArrowLeft
} from "lucide-react"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { useToast } from "@/hooks/use-toast"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

interface FinancialAccount {
  id: string
  name: string
  account_type: string
  current_balance: number
  is_personal: boolean
  is_active: boolean
}

interface FinancialTransaction {
  id: string
  transaction_number: string
  transaction_type: string
  category: string
  description: string
  amount: number
  balance_before: number
  balance_after: number
  created_at: string
  account: {
    name: string
  } | null
}

interface FinancialCategory {
  id: string
  name: string
  type: string
}

interface FinancialsManagementProps {
  accounts: FinancialAccount[]
  transactions: FinancialTransaction[]
  categories: FinancialCategory[]
  summary: {
    businessBalance: number
    personalBalance: number
    totalIncome: number
    totalExpenses: number
    netProfit: number
  }
}

export default function FinancialsManagement({
  accounts,
  transactions,
  categories,
  summary
}: FinancialsManagementProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [closures, setClosures] = useState<any[]>([])
  const [selectedClosureId, setSelectedClosureId] = useState<string>("")
  const [selectedClosure, setSelectedClosure] = useState<any | null>(null)
  const [closureForm, setClosureForm] = useState({
    date: "",
    site: "",
    opening: "",
    bank: "",
    notes: ""
  })
  const [closureMovements, setClosureMovements] = useState<any[]>([])
  const [movementForm, setMovementForm] = useState({
    description: "",
    category: "misc",
    movement_type: "income",
    quantity: "",
    unit_price: "",
    manual_amount: "",
    observations: "",
    movement_date: ""
  })
  const [showExpenseDialog, setShowExpenseDialog] = useState(false)
  const [expenseForm, setExpenseForm] = useState({
    account_id: "",
    category: "",
    description: "",
    amount: ""
  })
  const { toast } = useToast()
  const router = useRouter()
  const supabase = getSupabaseBrowserClient()

  const filteredTransactions = transactions.filter(t =>
    t.transaction_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.description.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const businessAccounts = accounts.filter(a => !a.is_personal && a.is_active)
  const personalAccounts = accounts.filter(a => a.is_personal && a.is_active)

  const handleRecordExpense = async () => {
    if (!expenseForm.account_id || !expenseForm.category || !expenseForm.amount) {
      toast({
        title: "Error",
        description: "Completa todos los campos requeridos",
        variant: "destructive"
      })
      return
    }

    try {
      const response = await fetch('/api/financials/expense', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          account_id: expenseForm.account_id,
          category: expenseForm.category,
          description: expenseForm.description,
          amount: parseFloat(expenseForm.amount)
        })
      })

      const data = await response.json()

      if (!response.ok) {
        toast({
          title: "Error",
          description: data.error || "No se pudo registrar el egreso",
          variant: "destructive"
        })
        return
      }

      toast({
        title: "Egreso registrado",
        description: "El gasto ha sido registrado correctamente"
      })

      setShowExpenseDialog(false)
      setExpenseForm({ account_id: "", category: "", description: "", amount: "" })
      router.refresh()
    } catch (error: any) {
      console.error('[Financials] Record expense error:', error)
      toast({
        title: "Error",
        description: "No se pudo registrar el egreso",
        variant: "destructive"
      })
    }
  }

  const loadClosures = async () => {
    const res = await fetch(`/api/financials/closures`)
    if (!res.ok) return
    const json = await res.json()
    setClosures(json.closures || [])
  }

  const loadClosureDetail = async (closureId: string) => {
    if (!closureId) return
    const res = await fetch(`/api/financials/closures/${closureId}`)
    if (!res.ok) return
    const json = await res.json()
    setSelectedClosure(json.closure)
    setClosureMovements(json.movements || [])
  }

  // init
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useState(() => {
    loadClosures()
  })

  const handleCreateClosure = async () => {
    if (!closureForm.date) {
      toast({ title: "Error", description: "Fecha requerida", variant: "destructive" })
      return
    }
    const res = await fetch(`/api/financials/closures`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        closure_date: closureForm.date,
        site: closureForm.site || null,
        opening_cash_balance: closureForm.opening ? parseFloat(closureForm.opening) : 0,
        bank_amount_day: closureForm.bank ? parseFloat(closureForm.bank) : 0,
        notes: closureForm.notes || null
      })
    })
    if (!res.ok) {
      const e = await res.json().catch(() => ({}))
      toast({ title: "Error", description: e?.error || "No se pudo crear el cierre", variant: "destructive" })
      return
    }
    const json = await res.json()
    toast({ title: "Cierre creado", description: format(new Date(json.closure.closure_date), 'PP', { locale: es }) })
    setClosureForm({ date: "", site: "", opening: "", bank: "", notes: "" })
    await loadClosures()
    setSelectedClosureId(json.closure.id)
    loadClosureDetail(json.closure.id)
  }

  const handleAddMovement = async () => {
    if (!selectedClosureId) {
      toast({ title: "Selecciona un cierre", description: "Elige un cierre primero", variant: "destructive" })
      return
    }
    if (!movementForm.description) {
      toast({ title: "Descripción requerida", description: "Agrega una descripción", variant: "destructive" })
      return
    }
    const hasManual = movementForm.manual_amount !== ""
    const hasQtyPrice = movementForm.quantity !== "" && movementForm.unit_price !== ""
    if (!(hasManual || hasQtyPrice) || (hasManual && hasQtyPrice)) {
      toast({ title: "Datos inválidos", description: "Usa monto manual o cantidad×precio (no ambos)", variant: "destructive" })
      return
    }
    const res = await fetch(`/api/financials/closures/${selectedClosureId}/movements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        description: movementForm.description,
        category: movementForm.category,
        movement_type: movementForm.movement_type,
        quantity: hasManual ? null : parseFloat(movementForm.quantity),
        unit_price: hasManual ? null : parseFloat(movementForm.unit_price),
        manual_amount: hasManual ? parseFloat(movementForm.manual_amount) : null,
        observations: movementForm.observations || null,
        movement_date: movementForm.movement_date || null
      })
    })
    if (!res.ok) {
      const e = await res.json().catch(() => ({}))
      toast({ title: "Error", description: e?.error || "No se pudo registrar el movimiento", variant: "destructive" })
      return
    }
    toast({ title: "Movimiento registrado" })
    setMovementForm({ description: "", category: "misc", movement_type: "income", quantity: "", unit_price: "", manual_amount: "", observations: "", movement_date: "" })
    await loadClosureDetail(selectedClosureId)
  }

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-4xl font-bold mb-2">Finanzas</h1>
            <p className="text-muted-foreground">Control de dinero del negocio</p>
          </div>
          <Button onClick={() => setShowExpenseDialog(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Registrar Egreso
          </Button>
        </div>

        {/* Cierres de caja */}
        <Card>
          <CardHeader>
            <CardTitle>Cierres de caja</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <div>
                <Label>Fecha</Label>
                <Input type="date" value={closureForm.date} onChange={(e) => setClosureForm({ ...closureForm, date: e.target.value })} />
              </div>
              <div>
                <Label>Sede</Label>
                <Input placeholder="Sede" value={closureForm.site} onChange={(e) => setClosureForm({ ...closureForm, site: e.target.value })} />
              </div>
              <div>
                <Label>Saldo anterior</Label>
                <Input type="number" inputMode="decimal" placeholder="0" value={closureForm.opening} onChange={(e) => setClosureForm({ ...closureForm, opening: e.target.value })} />
              </div>
              <div>
                <Label>Cuenta bancaria del día</Label>
                <Input type="number" inputMode="decimal" placeholder="0" value={closureForm.bank} onChange={(e) => setClosureForm({ ...closureForm, bank: e.target.value })} />
              </div>
              <div className="flex items-end">
                <Button onClick={handleCreateClosure}>Crear cierre</Button>
              </div>
            </div>
            <div>
              <Label>Seleccionar cierre</Label>
              <Select value={selectedClosureId} onValueChange={(v) => { setSelectedClosureId(v); loadClosureDetail(v) }}>
                <SelectTrigger>
                  <SelectValue placeholder="Elige un cierre" />
                </SelectTrigger>
                <SelectContent>
                  {closures.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {format(new Date(c.closure_date), 'PP', { locale: es })} {c.site ? `- ${c.site}` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedClosure && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <Card>
                  <CardHeader className="py-2"><CardTitle className="text-sm">Ingresos</CardTitle></CardHeader>
                  <CardContent className="py-2 text-lg font-semibold text-green-600">${selectedClosure.total_income?.toLocaleString('es-CO') || '0'}</CardContent>
                </Card>
                <Card>
                  <CardHeader className="py-2"><CardTitle className="text-sm">Egresos</CardTitle></CardHeader>
                  <CardContent className="py-2 text-lg font-semibold text-red-600">${selectedClosure.total_expense?.toLocaleString('es-CO') || '0'}</CardContent>
                </Card>
                <Card>
                  <CardHeader className="py-2"><CardTitle className="text-sm">Neto día</CardTitle></CardHeader>
                  <CardContent className="py-2 text-lg font-semibold">${selectedClosure.net_day?.toLocaleString('es-CO') || '0'}</CardContent>
                </Card>
                <Card>
                  <CardHeader className="py-2"><CardTitle className="text-sm">Caja menor final</CardTitle></CardHeader>
                  <CardContent className="py-2 text-lg font-semibold">${selectedClosure.petty_cash_final?.toLocaleString('es-CO') || '0'}</CardContent>
                </Card>
                <Card>
                  <CardHeader className="py-2"><CardTitle className="text-sm">Saldo disponible</CardTitle></CardHeader>
                  <CardContent className="py-2 text-lg font-semibold">${selectedClosure.total_available?.toLocaleString('es-CO') || '0'}</CardContent>
                </Card>
              </div>
            )}

            {selectedClosure && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                  <div className="md:col-span-2">
                    <Label>Descripción</Label>
                    <Input value={movementForm.description} onChange={(e) => setMovementForm({ ...movementForm, description: e.target.value })} />
                  </div>
                  <div>
                    <Label>Tipo</Label>
                    <Select value={movementForm.movement_type} onValueChange={(v) => setMovementForm({ ...movementForm, movement_type: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="income">Ingreso</SelectItem>
                        <SelectItem value="expense">Egreso</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Categoría</Label>
                    <Select value={movementForm.category} onValueChange={(v) => setMovementForm({ ...movementForm, category: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sales">Ventas</SelectItem>
                        <SelectItem value="supplies">Insumos</SelectItem>
                        <SelectItem value="services">Servicios</SelectItem>
                        <SelectItem value="production">Producción</SelectItem>
                        <SelectItem value="bank">Bancario</SelectItem>
                        <SelectItem value="admin">Administrativo</SelectItem>
                        <SelectItem value="misc">Varios</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Fecha movimiento</Label>
                    <Input type="date" value={movementForm.movement_date} onChange={(e) => setMovementForm({ ...movementForm, movement_date: e.target.value })} />
                  </div>
                  <div className="flex items-end">
                    <Button onClick={handleAddMovement}>Agregar movimiento</Button>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  <div>
                    <Label>Cantidad</Label>
                    <Input type="number" inputMode="decimal" value={movementForm.quantity} onChange={(e) => setMovementForm({ ...movementForm, quantity: e.target.value })} />
                  </div>
                  <div>
                    <Label>Precio unitario</Label>
                    <Input type="number" inputMode="decimal" value={movementForm.unit_price} onChange={(e) => setMovementForm({ ...movementForm, unit_price: e.target.value })} />
                  </div>
                  <div>
                    <Label>Monto manual</Label>
                    <Input type="number" inputMode="decimal" value={movementForm.manual_amount} onChange={(e) => setMovementForm({ ...movementForm, manual_amount: e.target.value })} />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Observaciones</Label>
                    <Input value={movementForm.observations} onChange={(e) => setMovementForm({ ...movementForm, observations: e.target.value })} />
                  </div>
                </div>

                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Descripción</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead>Categoría</TableHead>
                        <TableHead className="text-right">Monto</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {closureMovements.map((m) => (
                        <TableRow key={m.id}>
                          <TableCell>{m.movement_date ? format(new Date(m.movement_date), 'PP', { locale: es }) : '-'}</TableCell>
                          <TableCell>{m.description}</TableCell>
                          <TableCell>
                            <Badge variant={m.movement_type === 'income' ? 'default' : 'destructive'}>
                              {m.movement_type === 'income' ? 'Ingreso' : 'Egreso'}
                            </Badge>
                          </TableCell>
                          <TableCell>{m.category}</TableCell>
                          <TableCell className="text-right">${Number(m.computed_amount ?? 0).toLocaleString('es-CO')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Dinero del Negocio</CardTitle>
              <Wallet className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                ${summary.businessBalance.toLocaleString("es-CO")}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Saldo disponible</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ingresos Totales</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                ${summary.totalIncome.toLocaleString("es-CO")}
              </div>
              <p className="text-xs text-muted-foreground mt-1">En total</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Egresos Totales</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                ${summary.totalExpenses.toLocaleString("es-CO")}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Gastos</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Utilidad Neta</CardTitle>
              <DollarSign className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${summary.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                ${summary.netProfit.toLocaleString("es-CO")}
              </div>
              <Badge variant={summary.netProfit >= 0 ? "default" : "destructive"} className="mt-1">
                {summary.netProfit >= 0 ? "Ganancia" : "Pérdida"}
              </Badge>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="accounts" className="space-y-4">
          <TabsList>
            <TabsTrigger value="accounts">Cuentas</TabsTrigger>
            <TabsTrigger value="transactions">Movimientos</TabsTrigger>
          </TabsList>

          {/* Accounts Tab */}
          <TabsContent value="accounts" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-green-600" />
                    Dinero del Negocio
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {businessAccounts.map((account) => (
                    <div key={account.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{account.name}</p>
                        <p className="text-sm text-muted-foreground capitalize">{account.account_type}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-green-600">
                          ${account.current_balance.toLocaleString("es-CO")}
                        </p>
                        <Badge variant="outline" className="text-xs">Negocio</Badge>
                      </div>
                    </div>
                  ))}
                  <div className="pt-3 border-t">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">Total Negocio</span>
                      <span className="text-xl font-bold text-green-600">
                        ${summary.businessBalance.toLocaleString("es-CO")}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Wallet className="h-5 w-5 text-blue-600" />
                    Dinero Personal
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {personalAccounts.map((account) => (
                    <div key={account.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{account.name}</p>
                        <p className="text-sm text-muted-foreground capitalize">{account.account_type}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-blue-600">
                          ${account.current_balance.toLocaleString("es-CO")}
                        </p>
                        <Badge variant="outline" className="text-xs">Personal</Badge>
                      </div>
                    </div>
                  ))}
                  <div className="pt-3 border-t">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">Total Personal</span>
                      <span className="text-xl font-bold text-blue-600">
                        ${summary.personalBalance.toLocaleString("es-CO")}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Transactions Tab */}
          <TabsContent value="transactions" className="space-y-4">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Buscar transacciones..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Número</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead>Monto</TableHead>
                    <TableHead>Saldo</TableHead>
                    <TableHead>Cuenta</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTransactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                        No se encontraron transacciones
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredTransactions.map((transaction) => (
                      <TableRow key={transaction.id}>
                        <TableCell className="font-mono text-sm">
                          {transaction.transaction_number}
                        </TableCell>
                        <TableCell>
                          {format(new Date(transaction.created_at), "PPp", { locale: es })}
                        </TableCell>
                        <TableCell>
                          <Badge variant={
                            transaction.transaction_type === 'income' ? 'default' : 
                            transaction.transaction_type === 'expense' ? 'destructive' : 
                            'outline'
                          }>
                            {transaction.transaction_type === 'income' ? 'Ingreso' :
                             transaction.transaction_type === 'expense' ? 'Egreso' : 'Transferencia'}
                          </Badge>
                        </TableCell>
                        <TableCell>{transaction.category}</TableCell>
                        <TableCell className="max-w-[200px]">
                          <div className="text-sm text-muted-foreground truncate" title={transaction.description}>
                            {transaction.description}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          <span className={
                            transaction.transaction_type === 'income' ? 'text-green-600' : 'text-red-600'
                          }>
                            {transaction.transaction_type === 'income' ? '+' : '-'}
                            ${transaction.amount.toLocaleString("es-CO")}
                          </span>
                        </TableCell>
                        <TableCell>
                          ${transaction.balance_after.toLocaleString("es-CO")}
                        </TableCell>
                        <TableCell>
                          {transaction.account?.name || 'N/A'}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Expense Dialog */}
      {showExpenseDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle>Registrar Egreso</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="account">Cuenta</Label>
                <Select value={expenseForm.account_id} onValueChange={(v) => setExpenseForm({...expenseForm, account_id: v})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una cuenta" />
                  </SelectTrigger>
                  <SelectContent>
                    {businessAccounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.name} - ${account.current_balance.toLocaleString("es-CO")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Categoría</Label>
                <Select value={expenseForm.category} onValueChange={(v) => setExpenseForm({...expenseForm, category: v})}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona una categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.filter(c => c.type === 'expense').map((category) => (
                      <SelectItem key={category.id} value={category.name}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Monto</Label>
                <Input
                  id="amount"
                  type="number"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({...expenseForm, amount: e.target.value})}
                  placeholder="0.00"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Descripción</Label>
                <Textarea
                  id="description"
                  value={expenseForm.description}
                  onChange={(e) => setExpenseForm({...expenseForm, description: e.target.value})}
                  placeholder="Descripción del egreso"
                />
              </div>

              <div className="flex gap-3">
                <Button variant="outline" onClick={() => setShowExpenseDialog(false)} className="flex-1">
                  Cancelar
                </Button>
                <Button onClick={handleRecordExpense} className="flex-1">
                  Registrar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </AdminLayout>
  )
}

