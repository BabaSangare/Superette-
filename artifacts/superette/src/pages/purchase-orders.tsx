import { Layout } from "@/components/layout";
import { useListPurchaseOrders, useCreatePurchaseOrder, useUpdatePurchaseOrder, useReceivePurchaseOrder, useListSuppliers, useListProducts, getListPurchaseOrdersQueryKey } from "@workspace/api-client-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, CheckCircle, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function PurchaseOrders() {
  const [statusFilter, setStatusFilter] = useState("all");
  const { data: orders, isLoading } = useListPurchaseOrders({ status: statusFilter !== "all" ? statusFilter : undefined });
  const { data: suppliers } = useListSuppliers();
  const { data: products } = useListProducts();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  
  // Basic form for simplicity
  const [formData, setFormData] = useState({ supplierId: "", expectedDelivery: "", notes: "" });
  const [items, setItems] = useState([{ productId: "", quantity: 1, unitCost: 0 }]);

  const createMut = useCreatePurchaseOrder({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPurchaseOrdersQueryKey() });
        setIsOpen(false);
        toast({ title: "Commande créée" });
      }
    }
  });

  const receiveMut = useReceivePurchaseOrder({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPurchaseOrdersQueryKey() });
        toast({ title: "Commande réceptionnée, stock mis à jour" });
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMut.mutate({
      data: {
        supplierId: Number(formData.supplierId),
        expectedDelivery: formData.expectedDelivery || undefined,
        notes: formData.notes || undefined,
        items: items.filter(i => i.productId).map(i => ({
          productId: Number(i.productId),
          quantity: Number(i.quantity),
          unitCost: Number(i.unitCost)
        }))
      }
    });
  };

  const updateStatusMut = useUpdatePurchaseOrder({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPurchaseOrdersQueryKey() });
      }
    }
  });

  return (
    <Layout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-foreground">Commandes Fournisseurs</h1>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> Nouvelle commande</Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Nouvelle commande fournisseur</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-6 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Fournisseur *</Label>
                  <Select required value={formData.supplierId} onValueChange={v => setFormData({ ...formData, supplierId: v })}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
                    <SelectContent>
                      {suppliers?.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Date de livraison prévue</Label>
                  <Input type="date" value={formData.expectedDelivery} onChange={e => setFormData({ ...formData, expectedDelivery: e.target.value })} />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Notes</Label>
                <Input value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} />
              </div>

              <div className="space-y-4 border border-border p-4 rounded-lg bg-muted/20">
                <div className="flex items-center justify-between">
                  <Label className="font-bold">Articles</Label>
                  <Button type="button" variant="outline" size="sm" onClick={() => setItems([...items, { productId: "", quantity: 1, unitCost: 0 }])}>Ajouter ligne</Button>
                </div>
                {items.map((item, index) => (
                  <div key={index} className="grid grid-cols-12 gap-2 items-end">
                    <div className="col-span-6 space-y-1">
                      <Label className="text-xs">Produit</Label>
                      <Select value={item.productId} onValueChange={v => {
                        const product = products?.find(p => p.id.toString() === v);
                        const newItems = [...items];
                        newItems[index] = { ...item, productId: v, unitCost: product?.costPrice || 0 };
                        setItems(newItems);
                      }}>
                        <SelectTrigger><SelectValue placeholder="Choisir..." /></SelectTrigger>
                        <SelectContent>
                          {products?.map(p => <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="col-span-3 space-y-1">
                      <Label className="text-xs">Quantité</Label>
                      <Input type="number" min="1" value={item.quantity} onChange={e => {
                        const newItems = [...items];
                        newItems[index].quantity = Number(e.target.value);
                        setItems(newItems);
                      }} />
                    </div>
                    <div className="col-span-3 space-y-1">
                      <Label className="text-xs">Coût Unit.</Label>
                      <Input type="number" min="0" value={item.unitCost} onChange={e => {
                        const newItems = [...items];
                        newItems[index].unitCost = Number(e.target.value);
                        setItems(newItems);
                      }} />
                    </div>
                  </div>
                ))}
              </div>

              <Button type="submit" className="w-full" disabled={createMut.isPending || !formData.supplierId}>
                Créer la commande
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mb-6 max-w-xs">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger>
            <SelectValue placeholder="Filtrer par statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value="pending">En attente</SelectItem>
            <SelectItem value="ordered">Commandé</SelectItem>
            <SelectItem value="received">Réceptionné</SelectItem>
            <SelectItem value="cancelled">Annulé</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="bg-card rounded-lg border border-border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>N°</TableHead>
              <TableHead>Fournisseur</TableHead>
              <TableHead>Date Création</TableHead>
              <TableHead>Livraison Prévue</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center">Chargement...</TableCell></TableRow>
            ) : orders?.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center">Aucune commande</TableCell></TableRow>
            ) : (
              orders?.map(order => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">#{order.id}</TableCell>
                  <TableCell className="font-bold text-primary">{order.supplierName}</TableCell>
                  <TableCell>{new Date(order.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell>{order.expectedDelivery ? new Date(order.expectedDelivery).toLocaleDateString() : "-"}</TableCell>
                  <TableCell className="text-right font-medium">{order.total.toLocaleString()} CFA</TableCell>
                  <TableCell>
                    <Badge variant={order.status === 'received' ? 'default' : order.status === 'cancelled' ? 'destructive' : 'secondary'}>
                      {order.status === 'pending' ? 'Brouillon' : order.status === 'ordered' ? 'Commandé' : order.status === 'received' ? 'Reçu' : 'Annulé'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {order.status === 'pending' && (
                      <Button variant="outline" size="sm" className="mr-2" onClick={() => updateStatusMut.mutate({ id: order.id, data: { status: 'ordered' } })}>
                        Marquer Commandé
                      </Button>
                    )}
                    {order.status === 'ordered' && (
                      <Button variant="default" size="sm" onClick={() => receiveMut.mutate({ id: order.id })}>
                        <Package className="w-4 h-4 mr-2" /> Réceptionner
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Layout>
  );
}