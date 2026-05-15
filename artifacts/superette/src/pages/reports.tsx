import { Layout } from "@/components/layout";
import { useGetRevenueReport, useGetInventoryValue } from "@workspace/api-client-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { FileText, TrendingUp, TrendingDown, DollarSign } from "lucide-react";

export default function Reports() {
  const [period, setPeriod] = useState<"day"|"week"|"month"|"year">("month");
  
  const { data: revenue } = useGetRevenueReport({ period });
  const { data: inventory } = useGetInventoryValue();

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Rapports & Analyses</h1>
          <p className="text-muted-foreground text-sm">Aperçu financier de votre activité</p>
        </div>
        <Select value={period} onValueChange={v => setPeriod(v as any)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="day">Aujourd'hui</SelectItem>
            <SelectItem value="week">Cette semaine</SelectItem>
            <SelectItem value="month">Ce mois</SelectItem>
            <SelectItem value="year">Cette année</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Chiffre d'Affaires</CardTitle>
            <DollarSign className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{revenue?.totalRevenue.toLocaleString() || 0} CFA</div>
            <p className="text-xs text-muted-foreground mt-1">sur la période</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Coût des Ventes</CardTitle>
            <TrendingDown className="w-4 h-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{revenue?.totalCost.toLocaleString() || 0} CFA</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Marge Brute</CardTitle>
            <TrendingUp className="w-4 h-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{revenue?.grossProfit.toLocaleString() || 0} CFA</div>
            {revenue && revenue.totalRevenue > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                Soit {Math.round((revenue.grossProfit / revenue.totalRevenue) * 100)}% de marge
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Ventes</CardTitle>
            <FileText className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{revenue?.salesCount || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">tickets de caisse</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="col-span-1 lg:col-span-2">
          <CardHeader>
            <CardTitle>Évolution du CA</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[350px] w-full">
              {revenue?.data && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenue.data}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                    <XAxis dataKey="date" stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'var(--color-card)', borderColor: 'var(--color-border)' }}
                      cursor={{fill: 'var(--color-muted)', opacity: 0.2}}
                    />
                    <Bar dataKey="revenue" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Valeur de l'Inventaire</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Valeur à la revente (CA Potentiel)</p>
                <p className="text-xl font-bold text-primary">{inventory?.totalRetailValue.toLocaleString() || 0} CFA</p>
              </div>
              <div className="pt-4 border-t border-border">
                <p className="text-sm text-muted-foreground">Coût d'achat immobilisé</p>
                <p className="text-xl font-bold">{inventory?.totalCostValue.toLocaleString() || 0} CFA</p>
              </div>
              <div className="pt-4 border-t border-border">
                <p className="text-sm text-muted-foreground">Volume total</p>
                <p className="text-xl font-bold">{inventory?.totalItems.toLocaleString() || 0} articles</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}