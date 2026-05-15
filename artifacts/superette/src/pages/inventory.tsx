import { Layout } from "@/components/layout";
import { useGetInventoryValue, useListStockMovements, useCreateStockMovement, useListProducts, getListStockMovementsQueryKey, getGetInventoryValueQueryKey, getListProductsQueryKey } from "@workspace/api-client-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";

export default function Inventory() {
  const { data: value } = useGetInventoryValue();
  const { data: movements, isLoading } = useListStockMovements({});
  const { data: products } = useListProducts({});
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    productId: "",
    type: "adjustment" as "in" | "out" | "adjustment",
    quantity: "",
    reason: ""
  });

  const createMut = useCreateStockMovement({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListStockMovementsQueryKey({}) });
        queryClient.invalidateQueries({ queryKey: getGetInventoryValueQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        setIsOpen(false);
        setFormData({ productId: "", type: "adjustment", quantity: "", reason: "" });
        toast({ title: "Mouvement enregistré" });
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMut.mutate({
      data: {
        productId: Number(formData.productId),
        type: formData.type,
        quantity: Number(formData.quantity),
        reason: formData.reason
      }
    });
  };

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Inventaire</h1>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> Nouveau mouvement</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Enregistrer un mouvement de stock</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label>Produit</Label>
                <Select value={formData.productId} onValueChange={v => setFormData({ ...formData, productId: v })}>
                  <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
                  <SelectContent>
                    {products?.map(p => (
                      <SelectItem key={p.id} value={p.id.toString()}>{p.name} ({p.stock} en stock)</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Type de mouvement</Label>
                <Select value={formData.type} onValueChange={v => setFormData({ ...formData, type: v as any })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="in">Entrée (Retour, etc.)</SelectItem>
                    <SelectItem value="out">Sortie (Perte, casse)</SelectItem>
                    <SelectItem value="adjustment">Ajustement d'inventaire</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Quantité</Label>
                <Input type="number" required min="1" value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Motif</Label>
                <Input required value={formData.reason} onChange={e => setFormData({ ...formData, reason: e.target.value })} placeholder="Ex: Inventaire mensuel" />
              </div>
              <Button type="submit" className="w-full" disabled={createMut.isPending || !formData.productId}>
                Enregistrer
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Valeur Totale (Prix de vente)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{value?.totalRetailValue.toLocaleString()} CFA</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Valeur Totale (Coût)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-secondary">{value?.totalCostValue.toLocaleString()} CFA</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Nombre d'articles en stock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{value?.totalItems.toLocaleString()}</div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-card rounded-lg border border-border shadow-sm">
        <div className="p-4 border-b border-border flex justify-between items-center bg-muted/20">
          <h2 className="font-semibold">Derniers mouvements</h2>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Produit</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Quantité</TableHead>
              <TableHead>Motif</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} className="text-center">Chargement...</TableCell></TableRow>
            ) : movements?.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center">Aucun mouvement</TableCell></TableRow>
            ) : (
              movements?.map(mov => (
                <TableRow key={mov.id}>
                  <TableCell>{new Date(mov.createdAt).toLocaleString()}</TableCell>
                  <TableCell className="font-medium">{mov.productName}</TableCell>
                  <TableCell>
                    <Badge variant={mov.type === 'in' ? 'default' : mov.type === 'out' ? 'destructive' : 'secondary'}>
                      {mov.type === 'in' ? 'Entrée' : mov.type === 'out' ? 'Sortie' : 'Ajustement'}
                    </Badge>
                  </TableCell>
                  <TableCell className={`text-right font-medium ${mov.type === 'in' ? 'text-green-600' : mov.type === 'out' ? 'text-red-600' : ''}`}>
                    {mov.type === 'out' ? '-' : '+'}{mov.quantity}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{mov.reason}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Layout>
  );
}