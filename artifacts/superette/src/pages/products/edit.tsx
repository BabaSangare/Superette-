import { Layout } from "@/components/layout";
import { useGetProduct, useUpdateProduct, useListCategories, getGetProductQueryKey, getListProductsQueryKey, useListStockMovements } from "@workspace/api-client-react";
import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function EditProduct() {
  const { id } = useParams();
  const productId = Number(id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: product, isLoading } = useGetProduct(productId, { query: { enabled: !!productId } as any });
  const { data: categories } = useListCategories();
  const { data: stockMovements } = useListStockMovements({ productId }, { query: { enabled: !!productId } as any });

  const [formData, setFormData] = useState({
    name: "",
    barcode: "",
    categoryId: "",
    sellingPrice: "",
    costPrice: "",
    minStock: "",
    unit: "unité",
    description: "",
    isActive: true
  });

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name,
        barcode: product.barcode || "",
        categoryId: product.categoryId?.toString() || "",
        sellingPrice: product.sellingPrice.toString(),
        costPrice: product.costPrice.toString(),
        minStock: product.minStock.toString(),
        unit: product.unit,
        description: product.description || "",
        isActive: product.isActive ?? true
      });
    }
  }, [product]);

  const updateMut = useUpdateProduct({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetProductQueryKey(productId) });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        toast({ title: "Produit mis à jour" });
      },
      onError: () => {
        toast({ title: "Erreur", description: "Impossible de modifier le produit.", variant: "destructive" });
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMut.mutate({
      id: productId,
      data: {
        name: formData.name,
        barcode: formData.barcode || undefined,
        categoryId: formData.categoryId ? Number(formData.categoryId) : undefined,
        sellingPrice: Number(formData.sellingPrice),
        costPrice: Number(formData.costPrice),
        minStock: Number(formData.minStock),
        unit: formData.unit,
        description: formData.description || undefined,
        isActive: formData.isActive
      }
    });
  };

  if (isLoading) {
    return <Layout><div className="p-8">Chargement...</div></Layout>;
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/products">
              <Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-foreground">{product?.name}</h1>
              <p className="text-muted-foreground text-sm">Stock actuel: <strong className="text-primary">{product?.stock} {product?.unit}</strong></p>
            </div>
          </div>
        </div>

        <Tabs defaultValue="details">
          <TabsList className="mb-4">
            <TabsTrigger value="details">Détails</TabsTrigger>
            <TabsTrigger value="movements">Historique des mouvements</TabsTrigger>
          </TabsList>
          
          <TabsContent value="details">
            <form onSubmit={handleSubmit} className="bg-card border border-border p-6 rounded-lg shadow-sm space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nom du produit *</Label>
                  <Input required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Code-barres</Label>
                  <Input value={formData.barcode} onChange={e => setFormData({ ...formData, barcode: e.target.value })} />
                </div>
                
                <div className="space-y-2">
                  <Label>Catégorie</Label>
                  <Select value={formData.categoryId} onValueChange={v => setFormData({ ...formData, categoryId: v })}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
                    <SelectContent>
                      {categories?.map(c => (
                        <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label>Unité de mesure *</Label>
                  <Select value={formData.unit} onValueChange={v => setFormData({ ...formData, unit: v })}>
                    <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unité">Unité</SelectItem>
                      <SelectItem value="kg">Kilogramme (kg)</SelectItem>
                      <SelectItem value="g">Gramme (g)</SelectItem>
                      <SelectItem value="L">Litre (L)</SelectItem>
                      <SelectItem value="mL">Millilitre (mL)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Prix d'achat *</Label>
                  <Input type="number" required min="0" value={formData.costPrice} onChange={e => setFormData({ ...formData, costPrice: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Prix de vente *</Label>
                  <Input type="number" required min="0" value={formData.sellingPrice} onChange={e => setFormData({ ...formData, sellingPrice: e.target.value })} />
                </div>

                <div className="space-y-2">
                  <Label>Stock minimum (alerte) *</Label>
                  <Input type="number" required min="0" value={formData.minStock} onChange={e => setFormData({ ...formData, minStock: e.target.value })} />
                </div>
                <div className="space-y-2 flex flex-col justify-end pb-2">
                  <Label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="w-4 h-4 rounded border-border" 
                      checked={formData.isActive}
                      onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                    />
                    Produit actif
                  </Label>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label>Description</Label>
                <Input value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Link href="/products">
                  <Button type="button" variant="outline">Annuler</Button>
                </Link>
                <Button type="submit" disabled={updateMut.isPending}>
                  {updateMut.isPending ? "Enregistrement..." : "Enregistrer"}
                </Button>
              </div>
            </form>
          </TabsContent>
          
          <TabsContent value="movements">
            <div className="bg-card rounded-lg border border-border shadow-sm">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Quantité</TableHead>
                    <TableHead>Motif / Référence</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stockMovements?.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-8">Aucun mouvement</TableCell></TableRow>
                  ) : (
                    stockMovements?.map(mov => (
                      <TableRow key={mov.id}>
                        <TableCell>{new Date(mov.createdAt).toLocaleString()}</TableCell>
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
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}