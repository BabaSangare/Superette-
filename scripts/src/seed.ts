/**
 * Script de seed — peuple la base de données avec des données de démo.
 * Usage : pnpm --filter @workspace/scripts run seed
 */

import "dotenv/config";
import { db } from "@workspace/db";
import {
  categoriesTable,
  productsTable,
  usersTable,
  suppliersTable,
  customersTable,
  salesTable,
  saleItemsTable,
  stockMovementsTable,
  purchaseOrdersTable,
  purchaseOrderItemsTable,
} from "@workspace/db";
import bcrypt from "bcryptjs";

async function seed() {
  console.log("🌱 Démarrage du seed...\n");

  // ── Nettoyage ──────────────────────────────────────────────────────────────
  console.log("🗑  Suppression des données existantes...");
  await db.delete(purchaseOrderItemsTable);
  await db.delete(purchaseOrdersTable);
  await db.delete(stockMovementsTable);
  await db.delete(saleItemsTable);
  await db.delete(salesTable);
  await db.delete(productsTable);
  await db.delete(categoriesTable);
  await db.delete(customersTable);
  await db.delete(suppliersTable);
  await db.delete(usersTable);
  console.log("   ✓ Tables vidées\n");

  // ── Utilisateurs ───────────────────────────────────────────────────────────
  console.log("👤 Création des utilisateurs...");
  const hash = await bcrypt.hash("admin123", 10);
  const [admin, manager, caissier] = await db.insert(usersTable).values([
    { name: "Admin Principal",   email: "admin@superette.com",   passwordHash: hash, role: "admin"   },
    { name: "Marie Diop",        email: "manager@superette.com", passwordHash: hash, role: "manager" },
    { name: "Ibou Ndiaye",       email: "caisse@superette.com",  passwordHash: hash, role: "cashier" },
  ]).returning();
  console.log(`   ✓ ${[admin, manager, caissier].length} utilisateurs créés\n`);

  // ── Catégories ─────────────────────────────────────────────────────────────
  console.log("📂 Création des catégories...");
  const cats = await db.insert(categoriesTable).values([
    { name: "Boissons",         description: "Eau, sodas, jus, lait" },
    { name: "Alimentation sèche", description: "Riz, pâtes, farine, sucre, huile" },
    { name: "Conserves",        description: "Tomate, sardines, thon, haricots" },
    { name: "Hygiène & Beauté", description: "Savon, dentifrice, shampoing" },
    { name: "Épicerie fine",    description: "Condiments, épices, sauces" },
    { name: "Produits laitiers", description: "Yaourt, beurre, fromage" },
    { name: "Snacks",           description: "Biscuits, chips, bonbons" },
  ]).returning();
  const catMap = Object.fromEntries(cats.map(c => [c.name, c.id]));
  console.log(`   ✓ ${cats.length} catégories créées\n`);

  // ── Fournisseurs ───────────────────────────────────────────────────────────
  console.log("🏭 Création des fournisseurs...");
  const suppliers = await db.insert(suppliersTable).values([
    { name: "Nestlé Sénégal",         contactName: "Amadou Sow",   phone: "+221 33 849 12 00", email: "contact@nestle.sn",    address: "Zone Industrielle, Dakar" },
    { name: "Patisen",                contactName: "Fatou Ndiaye",  phone: "+221 33 832 01 00", email: "info@patisen.sn",      address: "Rufisque, Dakar" },
    { name: "Marché Central Grossiste",contactName: "Mamadou Fall",  phone: "+221 77 312 45 67", email: "grossiste@marche.sn",  address: "Marché Sandaga, Dakar" },
    { name: "Coca-Cola SARDEM",       contactName: "Cheikh Ba",     phone: "+221 33 869 50 00", email: "sardem@coca-cola.sn",  address: "Route de Rufisque, Dakar" },
  ]).returning();
  console.log(`   ✓ ${suppliers.length} fournisseurs créés\n`);

  // ── Produits ───────────────────────────────────────────────────────────────
  console.log("📦 Création des produits...");
  const products = await db.insert(productsTable).values([
    // Boissons
    { name: "Eau minérale Evian 1.5L",         barcode: "3068320100011", categoryId: catMap["Boissons"],          sellingPrice: "600",  costPrice: "350",  stock: 120, minStock: 24, unit: "bouteille" },
    { name: "Coca-Cola 1.5L",                  barcode: "5449000054227", categoryId: catMap["Boissons"],          sellingPrice: "900",  costPrice: "550",  stock: 96,  minStock: 18, unit: "bouteille" },
    { name: "Jus de fruit Rani Orange 330ml",  barcode: "6281006510188", categoryId: catMap["Boissons"],          sellingPrice: "450",  costPrice: "280",  stock: 144, minStock: 36, unit: "canette"   },
    { name: "Lait Nestlé Gloria 500g",         barcode: "6281006510001", categoryId: catMap["Boissons"],          sellingPrice: "1200", costPrice: "850",  stock: 60,  minStock: 12, unit: "boîte"     },
    { name: "Eau Kirène 1.5L",                 barcode: "6111035001015", categoryId: catMap["Boissons"],          sellingPrice: "500",  costPrice: "300",  stock: 200, minStock: 48, unit: "bouteille" },
    { name: "Fanta Orange 33cl",               barcode: "5449000133328", categoryId: catMap["Boissons"],          sellingPrice: "500",  costPrice: "300",  stock: 72,  minStock: 12, unit: "canette"   },
    // Alimentation sèche
    { name: "Riz brisé 5kg",                   barcode: "6111035001016", categoryId: catMap["Alimentation sèche"], sellingPrice: "4500", costPrice: "3200", stock: 50,  minStock: 10, unit: "sac"       },
    { name: "Pâtes Spaghetti 500g",            barcode: "8076809513753", categoryId: catMap["Alimentation sèche"], sellingPrice: "700",  costPrice: "450",  stock: 80,  minStock: 20, unit: "paquet"    },
    { name: "Farine de blé 1kg",              barcode: "6111035001017", categoryId: catMap["Alimentation sèche"], sellingPrice: "900",  costPrice: "620",  stock: 60,  minStock: 15, unit: "paquet"    },
    { name: "Sucre cristallisé 1kg",          barcode: "3175681506807", categoryId: catMap["Alimentation sèche"], sellingPrice: "750",  costPrice: "500",  stock: 80,  minStock: 20, unit: "paquet"    },
    { name: "Huile végétale 1L",              barcode: "6111035001018", categoryId: catMap["Alimentation sèche"], sellingPrice: "1500", costPrice: "1100", stock: 60,  minStock: 15, unit: "bouteille" },
    { name: "Mil (Souna) 1kg",                barcode: "6111035001019", categoryId: catMap["Alimentation sèche"], sellingPrice: "600",  costPrice: "380",  stock: 40,  minStock: 10, unit: "paquet"    },
    // Conserves
    { name: "Tomate concentrée Heinz 140g",   barcode: "0057000000000", categoryId: catMap["Conserves"],         sellingPrice: "500",  costPrice: "310",  stock: 100, minStock: 20, unit: "boîte"     },
    { name: "Sardines à l'huile 125g",         barcode: "3564700004802", categoryId: catMap["Conserves"],         sellingPrice: "700",  costPrice: "450",  stock: 80,  minStock: 15, unit: "boîte"     },
    { name: "Thon naturel 185g",              barcode: "3760107461043", categoryId: catMap["Conserves"],         sellingPrice: "950",  costPrice: "620",  stock: 60,  minStock: 12, unit: "boîte"     },
    { name: "Haricots verts en conserve 400g", barcode: "3560070097513", categoryId: catMap["Conserves"],        sellingPrice: "800",  costPrice: "520",  stock: 48,  minStock: 10, unit: "boîte"     },
    // Hygiène
    { name: "Savon Lux 150g",                  barcode: "8717163597392", categoryId: catMap["Hygiène & Beauté"],  sellingPrice: "500",  costPrice: "300",  stock: 80,  minStock: 20, unit: "barre"     },
    { name: "Dentifrice Signal 75ml",          barcode: "8714100858349", categoryId: catMap["Hygiène & Beauté"],  sellingPrice: "800",  costPrice: "520",  stock: 60,  minStock: 12, unit: "tube"      },
    { name: "Shampoing Head & Shoulders 200ml", barcode: "5000174892084", categoryId: catMap["Hygiène & Beauté"], sellingPrice: "2500", costPrice: "1700", stock: 36,  minStock: 8,  unit: "flacon"    },
    // Épicerie fine
    { name: "Cube Maggi 100g",                 barcode: "6111035001020", categoryId: catMap["Épicerie fine"],     sellingPrice: "400",  costPrice: "240",  stock: 120, minStock: 30, unit: "paquet"    },
    { name: "Poivre noir moulu 50g",           barcode: "6111035001021", categoryId: catMap["Épicerie fine"],     sellingPrice: "600",  costPrice: "380",  stock: 48,  minStock: 10, unit: "sachet"    },
    // Produits laitiers
    { name: "Yaourt nature Délice 125g",       barcode: "6111035001022", categoryId: catMap["Produits laitiers"], sellingPrice: "350",  costPrice: "200",  stock: 48,  minStock: 12, unit: "pot"       },
    { name: "Beurre doux Président 250g",      barcode: "3228021100000", categoryId: catMap["Produits laitiers"], sellingPrice: "1800", costPrice: "1250", stock: 24,  minStock: 6,  unit: "plaquette" },
    // Snacks
    { name: "Biscuits Petit Beurre 200g",     barcode: "6111035001023", categoryId: catMap["Snacks"],            sellingPrice: "500",  costPrice: "300",  stock: 60,  minStock: 15, unit: "paquet"    },
  ]).returning();
  console.log(`   ✓ ${products.length} produits créés\n`);

  // ── Clients ────────────────────────────────────────────────────────────────
  console.log("👥 Création des clients...");
  const customers = await db.insert(customersTable).values([
    { name: "Moussa Diallo",   phone: "+221 77 123 45 67", email: "moussa.diallo@gmail.com",   loyaltyPoints: 120, totalSpent: "145000" },
    { name: "Aïssatou Balde", phone: "+221 70 234 56 78", email: "aissatou.balde@gmail.com",  loyaltyPoints: 80,  totalSpent: "96000"  },
    { name: "Omar Ba",        phone: "+221 76 345 67 89", email: null,                         loyaltyPoints: 200, totalSpent: "240000" },
    { name: "Mariama Diop",   phone: "+221 78 456 78 90", email: "mariama.diop@outlook.com",  loyaltyPoints: 45,  totalSpent: "54000"  },
    { name: "Cheikh Thiam",   phone: "+221 77 567 89 01", email: null,                         loyaltyPoints: 300, totalSpent: "360000" },
  ]).returning();
  console.log(`   ✓ ${customers.length} clients créés\n`);

  // ── Ventes ─────────────────────────────────────────────────────────────────
  console.log("🛒 Création des ventes...");
  const now = new Date();
  function daysAgo(n: number, h = 10): Date {
    const d = new Date(now);
    d.setDate(d.getDate() - n);
    d.setHours(h, 0, 0, 0);
    return d;
  }

  const salesData = [
    // Aujourd'hui
    { total: "6800",  payment: "cash",   amountPaid: "10000", change: "3200", customerId: customers[0]!.id, cashierId: caissier!.id, createdAt: daysAgo(0, 9), items: [{ p: 0, q: 6, u: "600" }, { p: 6, q: 2, u: "4500" }] },
    { total: "12500", payment: "card",   amountPaid: "12500", change: "0",    customerId: customers[2]!.id, cashierId: caissier!.id, createdAt: daysAgo(0, 11), items: [{ p: 1, q: 5, u: "900" }, { p: 9, q: 5, u: "750" }, { p: 10, q: 2, u: "1500" }] },
    { total: "3200",  payment: "mobile", amountPaid: "3200",  change: "0",    customerId: null,             cashierId: caissier!.id, createdAt: daysAgo(0, 14), items: [{ p: 12, q: 4, u: "500" }, { p: 19, q: 2, u: "400" }, { p: 23, q: 2, u: "500" }] },
    // Hier
    { total: "9450",  payment: "cash",   amountPaid: "10000", change: "550",  customerId: customers[1]!.id, cashierId: caissier!.id, createdAt: daysAgo(1, 10), items: [{ p: 2, q: 6, u: "450" }, { p: 3, q: 2, u: "1200" }, { p: 16, q: 3, u: "500" }] },
    { total: "15600", payment: "card",   amountPaid: "15600", change: "0",    customerId: customers[4]!.id, cashierId: caissier!.id, createdAt: daysAgo(1, 15), items: [{ p: 7, q: 4, u: "700" }, { p: 8, q: 3, u: "900" }, { p: 4, q: 5, u: "500" }, { p: 21, q: 5, u: "350" }] },
    { total: "4200",  payment: "cash",   amountPaid: "5000",  change: "800",  customerId: null,             cashierId: caissier!.id, createdAt: daysAgo(1, 17), items: [{ p: 13, q: 2, u: "700" }, { p: 14, q: 2, u: "950" }, { p: 19, q: 3, u: "400" }] },
    // Il y a 2 jours
    { total: "8700",  payment: "mobile", amountPaid: "8700",  change: "0",    customerId: customers[3]!.id, cashierId: caissier!.id, createdAt: daysAgo(2, 9),  items: [{ p: 0, q: 4, u: "600" }, { p: 9, q: 4, u: "750" }, { p: 10, q: 2, u: "1500" }] },
    { total: "11200", payment: "card",   amountPaid: "11200", change: "0",    customerId: customers[0]!.id, cashierId: manager!.id,  createdAt: daysAgo(2, 13), items: [{ p: 18, q: 1, u: "2500" }, { p: 17, q: 2, u: "800" }, { p: 16, q: 5, u: "500" }, { p: 22, q: 3, u: "1800" }] },
    // Semaine passée
    { total: "5400",  payment: "cash",   amountPaid: "6000",  change: "600",  customerId: null,             cashierId: caissier!.id, createdAt: daysAgo(5, 10), items: [{ p: 1, q: 3, u: "900" }, { p: 5, q: 3, u: "500" }, { p: 2, q: 4, u: "450" }] },
    { total: "18900", payment: "card",   amountPaid: "18900", change: "0",    customerId: customers[2]!.id, cashierId: caissier!.id, createdAt: daysAgo(5, 14), items: [{ p: 6, q: 2, u: "4500" }, { p: 7, q: 3, u: "700" }, { p: 8, q: 2, u: "900" }, { p: 9, q: 3, u: "750" }, { p: 10, q: 3, u: "1500" }] },
    { total: "7800",  payment: "mobile", amountPaid: "7800",  change: "0",    customerId: customers[1]!.id, cashierId: caissier!.id, createdAt: daysAgo(6, 11), items: [{ p: 3, q: 3, u: "1200" }, { p: 4, q: 3, u: "500" }, { p: 19, q: 6, u: "400" }] },
    // Semaines précédentes (30 derniers jours)
    { total: "13500", payment: "cash",   amountPaid: "15000", change: "1500", customerId: customers[4]!.id, cashierId: caissier!.id, createdAt: daysAgo(10, 9), items: [{ p: 6, q: 1, u: "4500" }, { p: 12, q: 6, u: "500" }, { p: 13, q: 4, u: "700" }, { p: 14, q: 2, u: "950" }] },
    { total: "6200",  payment: "card",   amountPaid: "6200",  change: "0",    customerId: null,             cashierId: caissier!.id, createdAt: daysAgo(12, 14), items: [{ p: 0, q: 5, u: "600" }, { p: 1, q: 2, u: "900" }, { p: 5, q: 3, u: "500" }] },
    { total: "9100",  payment: "cash",   amountPaid: "10000", change: "900",  customerId: customers[3]!.id, cashierId: caissier!.id, createdAt: daysAgo(15, 10), items: [{ p: 8, q: 2, u: "900" }, { p: 9, q: 3, u: "750" }, { p: 10, q: 2, u: "1500" }, { p: 11, q: 2, u: "600" }] },
    { total: "4800",  payment: "mobile", amountPaid: "4800",  change: "0",    customerId: customers[0]!.id, cashierId: caissier!.id, createdAt: daysAgo(18, 16), items: [{ p: 16, q: 4, u: "500" }, { p: 17, q: 3, u: "800" }] },
    { total: "22000", payment: "card",   amountPaid: "22000", change: "0",    customerId: customers[2]!.id, cashierId: manager!.id,  createdAt: daysAgo(20, 11), items: [{ p: 6, q: 3, u: "4500" }, { p: 22, q: 2, u: "1800" }, { p: 23, q: 4, u: "1800" }] },
    { total: "3600",  payment: "cash",   amountPaid: "4000",  change: "400",  customerId: null,             cashierId: caissier!.id, createdAt: daysAgo(22, 9), items: [{ p: 2, q: 4, u: "450" }, { p: 19, q: 4, u: "400" }, { p: 20, q: 2, u: "600" }] },
    { total: "11700", payment: "card",   amountPaid: "11700", change: "0",    customerId: customers[1]!.id, cashierId: caissier!.id, createdAt: daysAgo(25, 13), items: [{ p: 18, q: 1, u: "2500" }, { p: 7, q: 5, u: "700" }, { p: 12, q: 5, u: "500" }, { p: 13, q: 3, u: "700" }] },
    { total: "8500",  payment: "mobile", amountPaid: "8500",  change: "0",    customerId: customers[4]!.id, cashierId: caissier!.id, createdAt: daysAgo(28, 10), items: [{ p: 0, q: 6, u: "600" }, { p: 4, q: 5, u: "500" }, { p: 15, q: 3, u: "800" }] },
  ] as const;

  for (const sale of salesData) {
    const [savedSale] = await db.insert(salesTable).values({
      total: sale.total,
      paymentMethod: sale.payment,
      status: "completed",
      customerId: sale.customerId,
      cashierId: sale.cashierId,
      amountPaid: sale.amountPaid,
      changeGiven: sale.change,
      createdAt: sale.createdAt,
    }).returning();

    for (const item of sale.items) {
      const product = products[item.p]!;
      const subtotal = (Number(item.u) * item.q).toString();
      await db.insert(saleItemsTable).values({
        saleId: savedSale!.id,
        productId: product.id,
        quantity: item.q,
        unitPrice: item.u,
        subtotal,
      });
    }
  }
  console.log(`   ✓ ${salesData.length} ventes créées\n`);

  // ── Commandes fournisseurs ─────────────────────────────────────────────────
  console.log("📋 Création des commandes fournisseurs...");
  const orders = [
    {
      supplierId: suppliers[0]!.id,
      status: "pending" as const,
      total: "87500",
      notes: "Commande mensuelle Nestlé — lait + eau",
      expectedDelivery: daysAgo(-5),
      items: [
        { productId: products[3]!.id, quantity: 50, unitCost: "850",  subtotal: "42500" },
        { productId: products[0]!.id, quantity: 100, unitCost: "350", subtotal: "35000" },
        { productId: products[4]!.id, quantity: 20,  unitCost: "500", subtotal: "10000" },
      ],
    },
    {
      supplierId: suppliers[1]!.id,
      status: "ordered" as const,
      total: "156000",
      notes: "Réapprovisionnement produits secs",
      expectedDelivery: daysAgo(-3),
      items: [
        { productId: products[6]!.id,  quantity: 30, unitCost: "3200", subtotal: "96000" },
        { productId: products[7]!.id,  quantity: 40, unitCost: "450",  subtotal: "18000" },
        { productId: products[8]!.id,  quantity: 40, unitCost: "620",  subtotal: "24800" },
        { productId: products[9]!.id,  quantity: 35, unitCost: "500",  subtotal: "17500" },
      ],
    },
    {
      supplierId: suppliers[3]!.id,
      status: "received" as const,
      total: "249000",
      notes: "Commande boissons — livraison OK",
      expectedDelivery: daysAgo(10),
      items: [
        { productId: products[1]!.id, quantity: 200, unitCost: "550", subtotal: "110000" },
        { productId: products[2]!.id, quantity: 300, unitCost: "280", subtotal: "84000"  },
        { productId: products[5]!.id, quantity: 150, unitCost: "300", subtotal: "45000"  },
        { productId: products[10]!.id, quantity: 10, unitCost: "1100", subtotal: "11000" },
      ],
    },
  ];

  for (const order of orders) {
    const [savedOrder] = await db.insert(purchaseOrdersTable).values({
      supplierId: order.supplierId,
      status: order.status,
      total: order.total,
      notes: order.notes,
      expectedDelivery: order.expectedDelivery,
    }).returning();

    for (const item of order.items) {
      await db.insert(purchaseOrderItemsTable).values({
        orderId: savedOrder!.id,
        productId: item.productId,
        quantity: item.quantity,
        unitCost: item.unitCost,
        subtotal: item.subtotal,
      });
    }
  }
  console.log(`   ✓ ${orders.length} commandes fournisseurs créées\n`);

  // ── Mouvements de stock (inventaire initial) ───────────────────────────────
  console.log("📊 Création des mouvements de stock initiaux...");
  const stockEntries = products.slice(0, 8).map(p => ({
    productId: p.id,
    type: "in" as const,
    quantity: p.stock,
    reason: "Inventaire initial — ouverture magasin",
  }));
  await db.insert(stockMovementsTable).values(stockEntries);
  console.log(`   ✓ ${stockEntries.length} mouvements de stock créés\n`);

  console.log("✅ Seed terminé avec succès !");
  console.log("\nIdentifiants de connexion :");
  console.log("  admin@superette.com    / admin123  (Admin)");
  console.log("  manager@superette.com  / admin123  (Manager)");
  console.log("  caisse@superette.com   / admin123  (Caissier)");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌ Erreur lors du seed :", err);
    process.exit(1);
  });
