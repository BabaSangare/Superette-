import { Layout } from "@/components/layout";
import { useGetSale } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Printer } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function SaleDetail() {
  const { id } = useParams();
  const saleId = Number(id);
  const { data: sale, isLoading } = useGetSale(saleId, { query: { enabled: !!saleId } as any });

  if (isLoading) return <Layout><div className="p-8">Chargement...</div></Layout>;
  if (!sale) return <Layout><div className="p-8">Vente introuvable</div></Layout>;

  return (
    <Layout>
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/sales">
              <Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button>
            </Link>
            <h1 className="text-2xl font-bold text-foreground">Vente #{sale.id}</h1>
            <Badge variant={sale.status === 'completed' ? 'default' : 'destructive'}>
              {sale.status === 'completed' ? 'Complétée' : 'Annulée'}
            </Badge>
          </div>
          <Button variant="outline" onClick={() => window.print()}><Printer className="w-4 h-4 mr-2" /> Imprimer Reçu</Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Informations Générales</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between"><span className="text-muted-foreground">Date:</span> <span>{new Date(sale.createdAt).toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Caissier:</span> <span>{sale.cashierName || "-"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Client:</span> <span>{sale.customerName || "Passager"}</span></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Paiement</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between"><span className="text-muted-foreground">Méthode:</span> <span className="capitalize">{sale.paymentMethod === 'cash' ? 'Espèces' : sale.paymentMethod === 'card' ? 'Carte' : 'Mobile'}</span></div>
              {sale.paymentMethod === 'cash' && (
                <>
                  <div className="flex justify-between"><span className="text-muted-foreground">Montant payé:</span> <span>{(sale.amountPaid || 0).toLocaleString()} CFA</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Monnaie rendue:</span> <span>{(sale.changeGiven || 0).toLocaleString()} CFA</span></div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Détail des articles</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produit</TableHead>
                  <TableHead className="text-center">Quantité</TableHead>
                  <TableHead className="text-right">Prix Unitaire</TableHead>
                  <TableHead className="text-right">Sous-total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sale.items?.map(item => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.productName}</TableCell>
                    <TableCell className="text-center">{item.quantity}</TableCell>
                    <TableCell className="text-right">{item.unitPrice.toLocaleString()} CFA</TableCell>
                    <TableCell className="text-right font-medium">{item.subtotal.toLocaleString()} CFA</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
          <CardFooter className="flex justify-end p-6 bg-muted/10 border-t border-border mt-4">
            <div className="text-2xl font-bold flex gap-4">
              <span>Total:</span>
              <span className="text-primary">{sale.total.toLocaleString()} CFA</span>
            </div>
          </CardFooter>
        </Card>
      </div>
    </Layout>
  );
}