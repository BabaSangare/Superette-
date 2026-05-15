import { Layout } from "@/components/layout";
import { useState, useMemo } from "react";
import { useListProducts, useCreateSale, Product, SaleInputPaymentMethod } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, Plus, Minus, Trash2, CreditCard, Banknote, Smartphone, ShoppingCart } from "lucide-react";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

interface CartItem extends Product {
  cartQuantity: number;
}

export default function POS() {
  const [searchQuery, setSearchQuery] = useState("");
  const { data: products } = useListProducts({ search: searchQuery });
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<SaleInputPaymentMethod>('cash');
  const [amountPaid, setAmountPaid] = useState<string>("");
  const { toast } = useToast();

  const createSale = useCreateSale({
    mutation: {
      onSuccess: () => {
        toast({ title: "Vente réussie", description: "La vente a été enregistrée." });
        setCart([]);
        setAmountPaid("");
        setSearchQuery("");
      },
      onError: () => {
        toast({ title: "Erreur", description: "Impossible d'enregistrer la vente.", variant: "destructive" });
      }
    }
  });

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, cartQuantity: item.cartQuantity + 1 } : item);
      }
      return [...prev, { ...product, cartQuantity: 1 }];
    });
  };

  const updateQuantity = (id: number, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQ = item.cartQuantity + delta;
        return newQ > 0 ? { ...item, cartQuantity: newQ } : item;
      }
      return item;
    }));
  };

  const removeFromCart = (id: number) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const total = useMemo(() => cart.reduce((sum, item) => sum + (item.sellingPrice * item.cartQuantity), 0), [cart]);

  const handleCheckout = () => {
    if (cart.length === 0) return;
    
    createSale.mutate({
      data: {
        paymentMethod,
        amountPaid: amountPaid ? Number(amountPaid) : undefined,
        items: cart.map(item => ({
          productId: item.id,
          quantity: item.cartQuantity,
          unitPrice: item.sellingPrice
        }))
      }
    });
  };

  return (
    <Layout>
      <div className="flex flex-col lg:flex-row gap-6 h-full">
        {/* Products Section */}
        <div className="flex-1 flex flex-col gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-muted-foreground" />
            <Input 
              placeholder="Rechercher ou scanner un code-barres..." 
              className="pl-10 h-12 text-lg bg-background"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 overflow-y-auto pb-4">
            {products?.map(product => (
              <div 
                key={product.id} 
                onClick={() => addToCart(product)}
                className="bg-card border border-card-border p-4 rounded-lg cursor-pointer hover:border-primary hover:shadow-md transition-all active:scale-95 flex flex-col justify-between"
              >
                <div>
                  <p className="font-semibold text-sm line-clamp-2">{product.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">{product.barcode || 'Sans code'}</p>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-bold text-primary">{product.sellingPrice} CFA</span>
                  <span className="text-xs bg-muted px-2 py-1 rounded">{product.stock} en stock</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Cart Section */}
        <div className="w-full lg:w-96 flex flex-col bg-card border border-card-border rounded-xl shadow-sm h-full overflow-hidden">
          <div className="p-4 border-b border-card-border bg-muted/30">
            <h2 className="font-bold text-lg">Panier Actuel</h2>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground space-y-2">
                <ShoppingCart className="w-12 h-12 opacity-20" />
                <p>Le panier est vide</p>
              </div>
            ) : (
              cart.map(item => (
                <div key={item.id} className="flex items-center gap-3 p-2 bg-background border border-border rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{item.name}</p>
                    <p className="text-primary font-semibold text-sm">{item.sellingPrice} CFA</p>
                  </div>
                  <div className="flex items-center gap-1 bg-muted rounded-md">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id, -1)}>
                      <Minus className="w-4 h-4" />
                    </Button>
                    <span className="w-6 text-center text-sm font-medium">{item.cartQuantity}</span>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => updateQuantity(item.id, 1)}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => removeFromCart(item.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))
            )}
          </div>

          <div className="p-4 border-t border-card-border bg-muted/20 space-y-4">
            <div className="flex justify-between items-center text-lg font-bold">
              <span>Total</span>
              <span className="text-primary text-2xl">{total.toLocaleString()} CFA</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Button 
                variant={paymentMethod === 'cash' ? 'default' : 'outline'} 
                className="flex flex-col h-auto py-3 gap-1"
                onClick={() => setPaymentMethod('cash')}
              >
                <Banknote className="w-5 h-5" />
                <span className="text-xs">Espèces</span>
              </Button>
              <Button 
                variant={paymentMethod === 'card' ? 'default' : 'outline'} 
                className="flex flex-col h-auto py-3 gap-1"
                onClick={() => setPaymentMethod('card')}
              >
                <CreditCard className="w-5 h-5" />
                <span className="text-xs">Carte</span>
              </Button>
              <Button 
                variant={paymentMethod === 'mobile' ? 'default' : 'outline'} 
                className="flex flex-col h-auto py-3 gap-1"
                onClick={() => setPaymentMethod('mobile')}
              >
                <Smartphone className="w-5 h-5" />
                <span className="text-xs">Mobile</span>
              </Button>
            </div>

            {paymentMethod === 'cash' && (
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">Montant reçu</Label>
                <Input 
                  type="number" 
                  placeholder="Ex: 10000" 
                  value={amountPaid} 
                  onChange={e => setAmountPaid(e.target.value)}
                  className="h-12 text-lg font-bold"
                />
                {Number(amountPaid) > total && (
                  <p className="text-sm font-medium text-orange-600 mt-1">
                    À rendre : {(Number(amountPaid) - total).toLocaleString()} CFA
                  </p>
                )}
              </div>
            )}

            <Button 
              className="w-full h-14 text-lg font-bold" 
              disabled={cart.length === 0 || createSale.isPending}
              onClick={handleCheckout}
            >
              {createSale.isPending ? "Validation..." : "Valider le paiement"}
            </Button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
