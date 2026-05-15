import { Layout } from "@/components/layout";
import { useListSales, getListSalesQueryKey, useCancelSale } from "@workspace/api-client-react";
import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Eye, Ban } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function Sales() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("all");
  
  const { data: sales, isLoading } = useListSales({ 
    dateFrom: dateFrom || undefined, 
    dateTo: dateTo || undefined,
    paymentMethod: paymentMethod !== "all" ? paymentMethod : undefined
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const cancelMut = useCancelSale({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSalesQueryKey({}) });
        toast({ title: "Vente annulée" });
      }
    }
  });

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Historique des ventes</h1>
      </div>

      <div className="flex flex-wrap gap-4 mb-6">
        <div className="flex items-center gap-2">
          <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-[160px]" />
          <span className="text-muted-foreground">à</span>
          <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="w-[160px]" />
        </div>
        <Select value={paymentMethod} onValueChange={setPaymentMethod}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Paiement" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous paiements</SelectItem>
            <SelectItem value="cash">Espèces</SelectItem>
            <SelectItem value="card">Carte bancaire</SelectItem>
            <SelectItem value="mobile">Mobile Money</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="ghost" onClick={() => { setDateFrom(""); setDateTo(""); setPaymentMethod("all"); }}>Réinitialiser</Button>
      </div>

      <div className="bg-card rounded-lg border border-border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>N° Vente</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Caissier</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Paiement</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={8} className="text-center">Chargement...</TableCell></TableRow>
            ) : sales?.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center">Aucune vente trouvée</TableCell></TableRow>
            ) : (
              sales?.map(sale => (
                <TableRow key={sale.id}>
                  <TableCell className="font-medium">#{sale.id}</TableCell>
                  <TableCell>{new Date(sale.createdAt).toLocaleString()}</TableCell>
                  <TableCell>{sale.cashierName || "-"}</TableCell>
                  <TableCell>{sale.customerName || "Passager"}</TableCell>
                  <TableCell>
                    {sale.paymentMethod === 'cash' ? 'Espèces' : sale.paymentMethod === 'card' ? 'Carte' : 'Mobile'}
                  </TableCell>
                  <TableCell className="text-right font-bold text-primary">{sale.total.toLocaleString()} CFA</TableCell>
                  <TableCell>
                    <Badge variant={sale.status === 'completed' ? 'default' : 'destructive'}>
                      {sale.status === 'completed' ? 'Complétée' : 'Annulée'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/sales/${sale.id}`}>
                      <Button variant="ghost" size="icon"><Eye className="w-4 h-4" /></Button>
                    </Link>
                    {sale.status === 'completed' && (
                      <Button variant="ghost" size="icon" className="text-destructive" onClick={() => {
                        if (confirm("Annuler cette vente ? Les stocks seront restaurés.")) cancelMut.mutate({ id: sale.id });
                      }}>
                        <Ban className="w-4 h-4" />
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