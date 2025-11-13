"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { AdminLayout } from "./admin-layout"
import { Plus, Edit, Trash2 } from "lucide-react"
import { PromotionDialog } from "./promotion-dialog"
import { useToast } from "@/hooks/use-toast"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import { es } from "date-fns/locale"

interface Promotion {
  id: string
  name: string
  description: string | null
  discount_type: "percentage" | "fixed"
  discount_value: number
  min_quantity: number
  min_total: number
  applies_to_product: string | null
  applies_to_category: string | null
  start_date: string | null
  end_date: string | null
  active: boolean
}

interface PromotionsManagementProps {
  promotions: Promotion[]
}

export default function PromotionsManagement({ promotions: initialPromotions }: PromotionsManagementProps) {
  const [promotions, setPromotions] = useState(initialPromotions)
  const [selectedPromotion, setSelectedPromotion] = useState<Promotion | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const { toast } = useToast()
  const router = useRouter()
  const supabase = getSupabaseBrowserClient()

  const handleDelete = async (promotionId: string) => {
    if (!confirm("¿Estás seguro de que deseas eliminar esta promoción?")) return

    try {
      const { error } = await supabase.from("promotions").delete().eq("id", promotionId)

      if (error) throw error

      setPromotions(promotions.filter((p) => p.id !== promotionId))

      toast({
        title: "Promoción eliminada",
        description: "La promoción ha sido eliminada correctamente",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo eliminar la promoción",
        variant: "destructive",
      })
    }
  }

  const handleEdit = (promotion: Promotion) => {
    setSelectedPromotion(promotion)
    setDialogOpen(true)
  }

  const handleCreate = () => {
    setSelectedPromotion(null)
    setDialogOpen(true)
  }

  const handleSuccess = () => {
    router.refresh()
    setDialogOpen(false)
  }

  const isPromotionActive = (promotion: Promotion) => {
    if (!promotion.active) return false
    if (!promotion.start_date || !promotion.end_date) return false
    const now = new Date()
    const start = new Date(promotion.start_date)
    const end = new Date(promotion.end_date)
    return now >= start && now <= end
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-3xl font-bold">Gestión de Promociones</h1>
            <p className="text-muted-foreground">Crea y administra descuentos y ofertas</p>
          </div>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Nueva Promoción
          </Button>
        </div>

        {/* Promotions Table */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Descuento</TableHead>
                <TableHead>Compra Mínima</TableHead>
                <TableHead>Vigencia</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {promotions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    No hay promociones registradas
                  </TableCell>
                </TableRow>
              ) : (
                promotions.map((promotion) => (
                  <TableRow key={promotion.id}>
                    <TableCell>
                      <div className="font-medium">{promotion.name}</div>
                      <div className="text-sm text-muted-foreground">{promotion.description}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {promotion.discount_type === "percentage"
                          ? `${promotion.discount_value}%`
                          : `$${promotion.discount_value.toLocaleString("es-CO")}`}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {promotion.min_total > 0
                        ? `$${promotion.min_total.toLocaleString("es-CO")}`
                        : "Sin mínimo"}
                    </TableCell>
                    <TableCell className="text-sm">
                      {promotion.start_date && promotion.end_date ? (
                        <>
                          <div>{format(new Date(promotion.start_date), "PP", { locale: es })}</div>
                          <div className="text-muted-foreground">
                            hasta {format(new Date(promotion.end_date), "PP", { locale: es })}
                          </div>
                        </>
                      ) : (
                        <span className="text-muted-foreground">Sin fecha</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={isPromotionActive(promotion) ? "default" : "secondary"}>
                        {isPromotionActive(promotion) ? "Activa" : "Inactiva"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(promotion)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(promotion.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <PromotionDialog
        promotion={selectedPromotion}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSuccess={handleSuccess}
      />
    </AdminLayout>
  )
}
