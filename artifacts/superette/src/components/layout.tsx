import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  Tags, 
  Boxes, 
  History, 
  Truck, 
  FileText,
  Users,
  UserCircle,
  Settings,
  LogOut,
  Menu
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/pos", label: "Caisse (POS)", icon: ShoppingCart },
  { href: "/products", label: "Produits", icon: Package },
  { href: "/categories", label: "Catégories", icon: Tags },
  { href: "/inventory", label: "Inventaire", icon: Boxes },
  { href: "/sales", label: "Ventes", icon: History },
  { href: "/suppliers", label: "Fournisseurs", icon: Truck },
  { href: "/purchase-orders", label: "Commandes", icon: FileText },
  { href: "/customers", label: "Clients", icon: UserCircle },
  { href: "/users", label: "Utilisateurs", icon: Users },
  { href: "/reports", label: "Rapports", icon: FileText },
  { href: "/settings", label: "Paramètres", icon: Settings },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();

  if (!user) return null;

  const NavLinks = () => (
    <>
      {NAV_ITEMS.map((item) => (
        <Link key={item.href} href={item.href}>
          <div
            className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${
              location.startsWith(item.href)
                ? "bg-primary text-primary-foreground font-medium"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            }`}
          >
            <item.icon className="w-5 h-5" />
            <span>{item.label}</span>
          </div>
        </Link>
      ))}
    </>
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-sidebar border-r border-sidebar-border h-full">
        <div className="p-4 flex items-center gap-2 border-b border-sidebar-border">
          <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <span className="font-bold text-lg text-sidebar-foreground">Superette Pro</span>
        </div>
        
        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          <NavLinks />
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
              {user.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate text-foreground">{user.name}</p>
              <p className="text-xs text-muted-foreground truncate">{user.role}</p>
            </div>
          </div>
          <Button variant="outline" className="w-full justify-start text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20" onClick={logout}>
            <LogOut className="w-4 h-4 mr-2" />
            Déconnexion
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Mobile Header */}
        <header className="md:hidden flex items-center justify-between p-4 border-b bg-sidebar">
          <div className="flex items-center gap-2">
            <div className="bg-primary text-primary-foreground p-1 rounded">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <span className="font-bold text-sidebar-foreground">Superette Pro</span>
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0 bg-sidebar">
              <div className="flex flex-col h-full">
                <div className="p-4 border-b">
                  <span className="font-bold text-lg">Menu</span>
                </div>
                <nav className="flex-1 overflow-y-auto p-4 space-y-1">
                  <NavLinks />
                </nav>
                <div className="p-4 border-t">
                  <Button variant="outline" className="w-full text-destructive" onClick={logout}>
                    <LogOut className="w-4 h-4 mr-2" />
                    Déconnexion
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </header>

        <div className="flex-1 overflow-auto bg-background p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
