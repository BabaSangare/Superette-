import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/lib/auth";

import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import POS from "@/pages/pos";
import Categories from "@/pages/categories";
import Products from "@/pages/products/index";
import NewProduct from "@/pages/products/new";
import EditProduct from "@/pages/products/edit";
import Inventory from "@/pages/inventory";
import Sales from "@/pages/sales/index";
import SaleDetail from "@/pages/sales/detail";
import Suppliers from "@/pages/suppliers";
import Customers from "@/pages/customers";
import Reports from "@/pages/reports";
import PurchaseOrders from "@/pages/purchase-orders";
import Users from "@/pages/users";
import Settings from "@/pages/settings";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Chargement...</div>;
  }
  
  if (!user) {
    return null; // AuthProvider handles redirect
  }
  
  return <Component />;
}

function Router() {
  const [location, setLocation] = useLocation();
  
  if (location === "/") {
    setLocation("/dashboard");
    return null;
  }

  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/dashboard"><ProtectedRoute component={Dashboard} /></Route>
      <Route path="/pos"><ProtectedRoute component={POS} /></Route>
      <Route path="/products"><ProtectedRoute component={Products} /></Route>
      <Route path="/products/new"><ProtectedRoute component={NewProduct} /></Route>
      <Route path="/products/:id"><ProtectedRoute component={EditProduct} /></Route>
      <Route path="/categories"><ProtectedRoute component={Categories} /></Route>
      <Route path="/inventory"><ProtectedRoute component={Inventory} /></Route>
      <Route path="/sales"><ProtectedRoute component={Sales} /></Route>
      <Route path="/sales/:id"><ProtectedRoute component={SaleDetail} /></Route>
      <Route path="/suppliers"><ProtectedRoute component={Suppliers} /></Route>
      <Route path="/purchase-orders"><ProtectedRoute component={PurchaseOrders} /></Route>
      <Route path="/customers"><ProtectedRoute component={Customers} /></Route>
      <Route path="/users"><ProtectedRoute component={Users} /></Route>
      <Route path="/reports"><ProtectedRoute component={Reports} /></Route>
      <Route path="/settings"><ProtectedRoute component={Settings} /></Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
