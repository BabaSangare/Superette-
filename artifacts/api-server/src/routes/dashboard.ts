import { Router } from "express";
import { db, salesTable, productsTable, customersTable, saleItemsTable } from "@workspace/db";
import { eq, gte, lte, and, sql, desc } from "drizzle-orm";
import { authenticate } from "../middlewares/auth.js";

const router = Router();
router.use(authenticate);

// GET /api/dashboard/summary
router.get("/dashboard/summary", async (_req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  const [todayStats] = await db
    .select({
      revenue: sql<number>`COALESCE(SUM(CASE WHEN status = 'completed' THEN total::numeric ELSE 0 END), 0)`,
      count: sql<number>`COUNT(CASE WHEN status = 'completed' THEN 1 END)::int`,
    })
    .from(salesTable)
    .where(and(gte(salesTable.createdAt, today), lte(salesTable.createdAt, tomorrow)));

  const [monthStats] = await db
    .select({
      revenue: sql<number>`COALESCE(SUM(CASE WHEN status = 'completed' THEN total::numeric ELSE 0 END), 0)`,
    })
    .from(salesTable)
    .where(and(gte(salesTable.createdAt, firstDayOfMonth), lte(salesTable.createdAt, tomorrow)));

  const [productCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(productsTable).where(eq(productsTable.isActive, true));
  const [customerCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(customersTable);
  const [lowStockCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(productsTable).where(sql`stock <= min_stock`);

  // Recent sales
  const recentSales = await db.select().from(salesTable).where(eq(salesTable.status, "completed")).orderBy(desc(salesTable.createdAt)).limit(5);

  res.json({
    todayRevenue: parseFloat(String(todayStats?.revenue ?? 0)),
    todaySalesCount: todayStats?.count ?? 0,
    monthRevenue: parseFloat(String(monthStats?.revenue ?? 0)),
    totalProducts: productCount?.count ?? 0,
    lowStockCount: lowStockCount?.count ?? 0,
    totalCustomers: customerCount?.count ?? 0,
    recentSales: recentSales.map(s => ({
      id: s.id,
      total: parseFloat(s.total),
      paymentMethod: s.paymentMethod,
      status: s.status,
      createdAt: s.createdAt.toISOString(),
      items: [],
      customerId: s.customerId ?? null,
      customerName: null,
      cashierName: null,
      amountPaid: s.amountPaid ? parseFloat(s.amountPaid) : null,
      changeGiven: s.changeGiven ? parseFloat(s.changeGiven) : null,
    })),
  });
});

// GET /api/dashboard/sales-chart
router.get("/dashboard/sales-chart", async (_req, res) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const rows = await db
    .select({
      date: sql<string>`DATE(created_at AT TIME ZONE 'UTC')::text`,
      revenue: sql<number>`COALESCE(SUM(CASE WHEN status = 'completed' THEN total::numeric ELSE 0 END), 0)`,
      count: sql<number>`COUNT(CASE WHEN status = 'completed' THEN 1 END)::int`,
    })
    .from(salesTable)
    .where(gte(salesTable.createdAt, thirtyDaysAgo))
    .groupBy(sql`DATE(created_at AT TIME ZONE 'UTC')`)
    .orderBy(sql`DATE(created_at AT TIME ZONE 'UTC')`);

  res.json(rows.map(r => ({ date: r.date, revenue: parseFloat(String(r.revenue)), count: r.count })));
});

// GET /api/dashboard/top-products
router.get("/dashboard/top-products", async (_req, res) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const rows = await db
    .select({
      productId: saleItemsTable.productId,
      name: productsTable.name,
      totalQuantity: sql<number>`SUM(${saleItemsTable.quantity})::int`,
      totalRevenue: sql<number>`SUM(${saleItemsTable.subtotal}::numeric)`,
    })
    .from(saleItemsTable)
    .innerJoin(salesTable, and(eq(saleItemsTable.saleId, salesTable.id), eq(salesTable.status, "completed"), gte(salesTable.createdAt, thirtyDaysAgo)))
    .innerJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .groupBy(saleItemsTable.productId, productsTable.name)
    .orderBy(desc(sql`SUM(${saleItemsTable.quantity})`))
    .limit(5);

  res.json(rows.map(r => ({
    productId: r.productId,
    name: r.name,
    totalQuantity: r.totalQuantity,
    totalRevenue: parseFloat(String(r.totalRevenue)),
  })));
});

// GET /api/reports/revenue
router.get("/reports/revenue", async (req, res) => {
  const { period = "month" } = req.query as { period?: string };

  let startDate = new Date();
  if (period === "day") { startDate.setHours(0, 0, 0, 0); }
  else if (period === "week") { startDate.setDate(startDate.getDate() - 7); }
  else if (period === "month") { startDate = new Date(startDate.getFullYear(), startDate.getMonth(), 1); }
  else if (period === "year") { startDate = new Date(startDate.getFullYear(), 0, 1); }

  const [stats] = await db
    .select({
      revenue: sql<number>`COALESCE(SUM(CASE WHEN status = 'completed' THEN total::numeric ELSE 0 END), 0)`,
      count: sql<number>`COUNT(CASE WHEN status = 'completed' THEN 1 END)::int`,
    })
    .from(salesTable)
    .where(gte(salesTable.createdAt, startDate));

  const [costStats] = await db
    .select({
      totalCost: sql<number>`COALESCE(SUM(${saleItemsTable.quantity} * ${productsTable.costPrice}::numeric), 0)`,
    })
    .from(saleItemsTable)
    .innerJoin(salesTable, and(eq(saleItemsTable.saleId, salesTable.id), eq(salesTable.status, "completed"), gte(salesTable.createdAt, startDate)))
    .innerJoin(productsTable, eq(saleItemsTable.productId, productsTable.id));

  const totalRevenue = parseFloat(String(stats?.revenue ?? 0));
  const totalCost = parseFloat(String(costStats?.totalCost ?? 0));

  res.json({
    period,
    totalRevenue,
    totalCost,
    grossProfit: totalRevenue - totalCost,
    salesCount: stats?.count ?? 0,
    data: [],
  });
});

// GET /api/reports/inventory-value
router.get("/reports/inventory-value", async (_req, res) => {
  const [stats] = await db
    .select({
      totalRetailValue: sql<number>`COALESCE(SUM(${productsTable.stock} * ${productsTable.sellingPrice}::numeric), 0)`,
      totalCostValue: sql<number>`COALESCE(SUM(${productsTable.stock} * ${productsTable.costPrice}::numeric), 0)`,
      totalItems: sql<number>`COALESCE(SUM(${productsTable.stock})::int, 0)`,
    })
    .from(productsTable)
    .where(eq(productsTable.isActive, true));

  res.json({
    totalRetailValue: parseFloat(String(stats?.totalRetailValue ?? 0)),
    totalCostValue: parseFloat(String(stats?.totalCostValue ?? 0)),
    totalItems: stats?.totalItems ?? 0,
  });
});

export default router;
