import { Layout } from "@/components/layout";
import { useListProducts, useDeleteProduct, getListProductsQueryKey, useListCategories } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Search, Edit, Trash2, AlertCircle } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

export default function Products() {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string>("all");
  const [lowStock, setLowStock] = useState<boolean>(false);
  
  const { data: categories } = useListCategories();
  const { data: products, isLoading } = useListProducts({ 
    search: search || undefined, 
    categoryId: categoryId !== "all" ? Number(categoryId) : undefined,
    lowStock: lowStock ? true : undefined
  });
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const deleteMut = useDeleteProduct({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        toast({ title: "Produit supprimé" });
      }
    }
  });

  return (
    <Layout>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-foreground">Produits</h1>
        <Link href="/products/new">
          <Button><Plus className="w-4 h-4 mr-2" /> Nouveau produit</Button>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Rechercher un produit..." 
            className="pl-9"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Select value={categoryId} onValueChange={setCategoryId}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Catégorie" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les catégories</SelectItem>
            {categories?.map(c => (
              <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant={lowStock ? "default" : "outline"} onClick={() => setLowStock(!lowStock)}>
          <AlertCircle className="w-4 h-4 mr-2" />
          Stock bas
        </Button>
      </div>

      <div className="bg-card rounded-lg border border-border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Produit</TableHead>
              <TableHead>Code-barres</TableHead>
              <TableHead>Catégorie</TableHead>
              <TableHead className="text-right">Prix Achat</TableHead>
              <TableHead className="text-right">Prix Vente</TableHead>
              <TableHead className="text-right">Stock</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center">Chargement...</TableCell></TableRow>
            ) : products?.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center">Aucun produit trouvé</TableCell></TableRow>
            ) : (
              products?.map(p => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    <Link href={`/products/${p.id}`} className="hover:underline">{p.name}</Link>
                  </TableCell>
                  <TableCell>{p.barcode || "-"}</TableCell>
                  <TableCell>{p.categoryName || "-"}</TableCell>
                  <TableCell className="text-right">{p.costPrice} CFA</TableCell>
                  <TableCell className="text-right">{p.sellingPrice} CFA</TableCell>
                  <TableCell className="text-right">
                    <Badge variant={p.stock <= p.minStock ? "destructive" : "secondary"}>
                      {p.stock} {p.unit}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/products/${p.id}`}>
                      <Button variant="ghost" size="icon"><Edit className="w-4 h-4" /></Button>
                    </Link>
                    <Button variant="ghost" size="icon" className="text-destructive" onClick={() => {
                      if (confirm("Supprimer ce produit ?")) deleteMut.mutate({ id: p.id });
                    }}><Trash2 className="w-4 h-4" /></Button>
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