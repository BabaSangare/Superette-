import { Layout } from "@/components/layout";
import { useCreateProduct, useListCategories, getListProductsQueryKey } from "@workspace/api-client-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

export default function NewProduct() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: categories } = useListCategories();

  const [formData, setFormData] = useState({
    name: "",
    barcode: "",
    categoryId: "",
    sellingPrice: "",
    costPrice: "",
    stock: "",
    minStock: "",
    unit: "unité",
    description: ""
  });

  const createMut = useCreateProduct({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        toast({ title: "Produit créé avec succès" });
        setLocation("/products");
      },
      onError: () => {
        toast({ title: "Erreur", description: "Impossible de créer le produit.", variant: "destructive" });
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMut.mutate({
      data: {
        name: formData.name,
        barcode: formData.barcode || undefined,
        categoryId: formData.categoryId ? Number(formData.categoryId) : undefined,
        sellingPrice: Number(formData.sellingPrice),
        costPrice: Number(formData.costPrice),
        stock: Number(formData.stock),
        minStock: Number(formData.minStock),
        unit: formData.unit,
        description: formData.description || undefined,
        isActive: true
      }
    });
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/products">
            <Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button>
          </Link>
          <h1 className="text-2xl font-bold text-foreground">Nouveau Produit</h1>
        </div>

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
              <Label>Stock initial *</Label>
              <Input type="number" required min="0" value={formData.stock} onChange={e => setFormData({ ...formData, stock: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Stock minimum (alerte) *</Label>
              <Input type="number" required min="0" value={formData.minStock} onChange={e => setFormData({ ...formData, minStock: e.target.value })} />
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
            <Button type="submit" disabled={createMut.isPending}>
              {createMut.isPending ? "Création..." : "Enregistrer"}
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
}