import { Layout } from "@/components/layout";
import { useHealthCheck } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Server, ShieldCheck, Database } from "lucide-react";

export default function Settings() {
  const { data: health, isLoading, isError } = useHealthCheck();

  return (
    <Layout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Paramètres Système</h1>
        <p className="text-muted-foreground text-sm">Informations techniques et état des services.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="w-5 h-5 text-primary" />
              État du Serveur API
            </CardTitle>
            <CardDescription>Statut de connectivité avec le backend</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 bg-muted/20 border border-border rounded-lg">
              <div className="font-medium">Statut API</div>
              {isLoading ? (
                <Badge variant="outline">Vérification...</Badge>
              ) : isError ? (
                <Badge variant="destructive">Hors ligne</Badge>
              ) : (
                <Badge variant="default" className="bg-green-600 hover:bg-green-700">En ligne ({health?.status})</Badge>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5 text-secondary" />
              Base de données
            </CardTitle>
            <CardDescription>Configuration de stockage</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 bg-muted/20 border border-border rounded-lg">
              <div className="font-medium">Mode</div>
              <Badge variant="secondary">PostgreSQL (Drizzle)</Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-muted-foreground" />
              À propos de l'application
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p><strong>Superette Pro</strong> est un système de point de vente et de gestion d'inventaire conçu pour les commerces de détail.</p>
            <p>Version: 1.0.0</p>
            <p>License: Propriétaire</p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}