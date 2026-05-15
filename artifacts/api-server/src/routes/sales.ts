import { Router } from "express";
import { db, salesTable, saleItemsTable, productsTable, customersTable, usersTable, stockMovementsTable } from "@workspace/db";
import { eq, gte, lte, and, desc } from "drizzle-orm";
import { authenticate } from "../middlewares/auth.js";

const router = Router();
router.use(authenticate);

async function buildSaleResponse(sale: typeof salesTable.$inferSelect) {
  const items = await db
    .select({ item: saleItemsTable, productName: productsTable.name })
    .from(saleItemsTable)
    .leftJoin(productsTable, eq(saleItemsTable.productId, productsTable.id))
    .where(eq(saleItemsTable.saleId, sale.id));

  let customerName: string | null = null;
  if (sale.customerId) {
    const [c] = await db.select().from(customersTable).where(eq(customersTable.id, sale.customerId)).limit(1);
    customerName = c?.name ?? null;
  }

  let cashierName: string | null = null;
  if (sale.cashierId) {
    const [u] = await db.select().from(usersTable).where(eq(usersTable.id, sale.cashierId)).limit(1);
    cashierName = u?.name ?? null;
  }

  return {
    id: sale.id,
    total: parseFloat(sale.total),
    paymentMethod: sale.paymentMethod,
    status: sale.status,
    customerId: sale.customerId ?? null,
    customerName,
    cashierName,
    amountPaid: sale.amountPaid ? parseFloat(sale.amountPaid) : null,
    changeGiven: sale.changeGiven ? parseFloat(sale.changeGiven) : null,
    items: items.map(({ item, productName }) => ({
      id: item.id,
      productId: item.productId,
      productName: productName ?? null,
      quantity: item.quantity,
      unitPrice: parseFloat(item.unitPrice),
      subtotal: parseFloat(item.subtotal),
    })),
    createdAt: sale.createdAt.toISOString(),
  };
}

// GET /api/sales
router.get("/sales", async (req, res) => {
  const { dateFrom, dateTo, paymentMethod } = req.query as { dateFrom?: string; dateTo?: string; paymentMethod?: string };
  const conditions = [];
  if (dateFrom) conditions.push(gte(salesTable.createdAt, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(salesTable.createdAt, new Date(dateTo)));
  if (paymentMethod) conditions.push(eq(salesTable.paymentMethod, paymentMethod));

  const sales = await db.select().from(salesTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(salesTable.createdAt))
    .limit(100);

  res.json(await Promise.all(sales.map(buildSaleResponse)));
});

// POST /api/sales
router.post("/sales", async (req, res) => {
  const cashierId = (req as typeof req & { user: { userId: number } }).user.userId;
  const { paymentMethod, customerId, amountPaid, items } = req.body as {
    paymentMethod: string;
    customerId?: number;
    amountPaid?: number;
    items: { productId: number; quantity: number; unitPrice: number }[];
  };

  const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const changeGiven = amountPaid !== undefined ? amountPaid - total : null;

  const [sale] = await db.insert(salesTable).values({
    total: String(total),
    paymentMethod,
    status: "completed",
    customerId: customerId ?? null,
    cashierId,
    amountPaid: amountPaid !== undefined ? String(amountPaid) : null,
    changeGiven: changeGiven !== null ? String(changeGiven) : null,
  }).returning();

  // Insert sale items + deduct stock
  for (const item of items) {
    await db.insert(saleItemsTable).values({
      saleId: sale.id,
      productId: item.productId,
      quantity: item.quantity,
      unitPrice: String(item.unitPrice),
      subtotal: String(item.unitPrice * item.quantity),
    });

    // Deduct stock
    await db.execute(
      `UPDATE products SET stock = GREATEST(0, stock - ${item.quantity}) WHERE id = ${item.productId}`
    );

    // Record stock movement
    await db.insert(stockMovementsTable).values({
      productId: item.productId,
      type: "out",
      quantity: item.quantity,
      reason: `Vente #${sale.id}`,
      referenceId: sale.id,
    });
  }

  // Update customer loyalty and total spent
  if (customerId) {
    const loyaltyPoints = Math.floor(total / 500);
    await db.execute(
      `UPDATE customers SET total_spent = total_spent + ${total}, loyalty_points = loyalty_points + ${loyaltyPoints}, last_visit = NOW() WHERE id = ${customerId}`
    );
  }

  res.status(201).json(await buildSaleResponse(sale));
});

// GET /api/sales/:id
router.get("/sales/:id", async (req, res) => {
  const id = parseInt(req.params.id!);
  const [sale] = await db.select().from(salesTable).where(eq(salesTable.id, id)).limit(1);
  if (!sale) { res.status(404).json({ error: "Vente introuvable" }); return; }
  res.json(await buildSaleResponse(sale));
});

// DELETE /api/sales/:id (cancel)
router.delete("/sales/:id", async (req, res) => {
  const id = parseInt(req.params.id!);
  await db.update(salesTable).set({ status: "cancelled" }).where(eq(salesTable.id, id));

  // Restore stock for cancelled sale items
  const items = await db.select().from(saleItemsTable).where(eq(saleItemsTable.saleId, id));
  for (const item of items) {
    await db.execute(
      `UPDATE products SET stock = stock + ${item.quantity} WHERE id = ${item.productId}`
    );
    await db.insert(stockMovementsTable).values({
      productId: item.productId,
      type: "in",
      quantity: item.quantity,
      reason: `Annulation vente #${id}`,
      referenceId: id,
    });
  }

  res.status(204).end();
});

export default router;
