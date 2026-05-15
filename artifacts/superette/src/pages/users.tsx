import { Layout } from "@/components/layout";
import { useListUsers, useCreateUser, useUpdateUser, useDeleteUser, getListUsersQueryKey, UserRole, UserInputRole, UserUpdateRole } from "@workspace/api-client-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";

export default function Users() {
  const { data: users, isLoading } = useListUsers();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const [formData, setFormData] = useState({ 
    name: "", 
    email: "", 
    role: "cashier" as UserInputRole | UserUpdateRole, 
    password: "", 
    isActive: true 
  });

  const createMut = useCreateUser({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        setIsOpen(false);
        toast({ title: "Utilisateur créé" });
      }
    }
  });

  const updateMut = useUpdateUser({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        setIsOpen(false);
        toast({ title: "Utilisateur modifié" });
      }
    }
  });

  const deleteMut = useDeleteUser({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        toast({ title: "Utilisateur supprimé" });
      }
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      updateMut.mutate({ 
        id: editingId, 
        data: { 
          name: formData.name, 
          email: formData.email, 
          role: formData.role as UserUpdateRole, 
          password: formData.password || undefined, 
          isActive: formData.isActive 
        } 
      });
    } else {
      createMut.mutate({ 
        data: { 
          name: formData.name, 
          email: formData.email, 
          role: formData.role as UserInputRole, 
          password: formData.password 
        } 
      });
    }
  };

  const openEdit = (u: any) => {
    setEditingId(u.id);
    setFormData({ name: u.name, email: u.email, role: u.role, password: "", isActive: u.isActive });
    setIsOpen(true);
  };

  const openNew = () => {
    setEditingId(null);
    setFormData({ name: "", email: "", role: "cashier", password: "", isActive: true });
    setIsOpen(true);
  };

  return (
    <Layout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">Utilisateurs</h1>
        {currentUser?.role === 'admin' && (
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button onClick={openNew}><Plus className="w-4 h-4 mr-2" /> Nouvel utilisateur</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingId ? "Modifier utilisateur" : "Nouvel utilisateur"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Nom complet *</Label>
                  <Input required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Email *</Label>
                  <Input required type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Rôle *</Label>
                  <Select value={formData.role} onValueChange={v => setFormData({ ...formData, role: v as any })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Administrateur</SelectItem>
                      <SelectItem value="manager">Gérant</SelectItem>
                      <SelectItem value="cashier">Caissier</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>{editingId ? "Nouveau mot de passe (laisser vide si inchangé)" : "Mot de passe *"}</Label>
                  <Input type="password" required={!editingId} value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} minLength={6} />
                </div>
                {editingId && (
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2 cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 rounded border-border" 
                        checked={formData.isActive}
                        onChange={e => setFormData({ ...formData, isActive: e.target.checked })}
                      />
                      Compte actif
                    </Label>
                  </div>
                )}
                <Button type="submit" className="w-full" disabled={createMut.isPending || updateMut.isPending}>
                  Enregistrer
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="bg-card rounded-lg border border-border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nom</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Rôle</TableHead>
              <TableHead>Statut</TableHead>
              {currentUser?.role === 'admin' && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} className="text-center">Chargement...</TableCell></TableRow>
            ) : users?.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center">Aucun utilisateur</TableCell></TableRow>
            ) : (
              users?.map(u => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">
                    {u.name} {u.id === currentUser?.id && <Badge variant="outline" className="ml-2">Vous</Badge>}
                  </TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>
                    <Badge variant={u.role === 'admin' ? 'destructive' : u.role === 'manager' ? 'default' : 'secondary'}>
                      {u.role === 'admin' ? 'Admin' : u.role === 'manager' ? 'Gérant' : 'Caissier'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span className={`flex items-center gap-1.5 text-sm ${u.isActive ? 'text-green-600' : 'text-muted-foreground'}`}>
                      <span className={`w-2 h-2 rounded-full ${u.isActive ? 'bg-green-600' : 'bg-muted-foreground'}`}></span>
                      {u.isActive ? 'Actif' : 'Inactif'}
                    </span>
                  </TableCell>
                  {currentUser?.role === 'admin' && (
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(u)}><Edit className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" className="text-destructive" disabled={u.id === currentUser?.id} onClick={() => {
                        if (confirm("Désactiver / Supprimer cet utilisateur ?")) deleteMut.mutate({ id: u.id });
                      }}><Trash2 className="w-4 h-4" /></Button>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Layout>
  );
}