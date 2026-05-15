import { Router } from "express";
import { db, purchaseOrdersTable, purchaseOrderItemsTable, productsTable, suppliersTable, stockMovementsTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { authenticate } from "../middlewares/auth.js";

const router = Router();
router.use(authenticate);

async function buildOrderResponse(order: typeof purchaseOrdersTable.$inferSelect) {
  const items = await db
    .select({ item: purchaseOrderItemsTable, productName: productsTable.name })
    .from(purchaseOrderItemsTable)
    .leftJoin(productsTable, eq(purchaseOrderItemsTable.productId, productsTable.id))
    .where(eq(purchaseOrderItemsTable.orderId, order.id));

  const [supplier] = await db.select().from(suppliersTable).where(eq(suppliersTable.id, order.supplierId)).limit(1);

  return {
    id: order.id,
    supplierId: order.supplierId,
    supplierName: supplier?.name ?? null,
    status: order.status,
    total: parseFloat(order.total),
    notes: order.notes ?? null,
    expectedDelivery: order.expectedDelivery?.toISOString() ?? null,
    items: items.map(({ item, productName }) => ({
      id: item.id,
      productId: item.productId,
      productName: productName ?? null,
      quantity: item.quantity,
      unitCost: parseFloat(item.unitCost),
      subtotal: parseFloat(item.subtotal),
    })),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

router.get("/purchase-orders", async (req, res) => {
  const { status, supplierId } = req.query as { status?: string; supplierId?: string };
  const conditions = [];
  if (status) conditions.push(eq(purchaseOrdersTable.status, status));
  if (supplierId) conditions.push(eq(purchaseOrdersTable.supplierId, parseInt(supplierId)));

  const orders = await db.select().from(purchaseOrdersTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(purchaseOrdersTable.createdAt);

  res.json(await Promise.all(orders.map(buildOrderResponse)));
});

router.post("/purchase-orders", async (req, res) => {
  const { supplierId, notes, expectedDelivery, items } = req.body as {
    supplierId: number;
    notes?: string;
    expectedDelivery?: string;
    items: { productId: number; quantity: number; unitCost: number }[];
  };

  const total = items.reduce((sum, i) => sum + i.quantity * i.unitCost, 0);

  const [order] = await db.insert(purchaseOrdersTable).values({
    supplierId,
    notes,
    expectedDelivery: expectedDelivery ? new Date(expectedDelivery) : null,
    total: String(total),
  }).returning();

  for (const item of items) {
    await db.insert(purchaseOrderItemsTable).values({
      orderId: order.id,
      productId: item.productId,
      quantity: item.quantity,
      unitCost: String(item.unitCost),
      subtotal: String(item.quantity * item.unitCost),
    });
  }

  res.status(201).json(await buildOrderResponse(order));
});

router.get("/purchase-orders/:id", async (req, res) => {
  const [order] = await db.select().from(purchaseOrdersTable).where(eq(purchaseOrdersTable.id, parseInt(req.params.id!))).limit(1);
  if (!order) { res.status(404).json({ error: "Commande introuvable" }); return; }
  res.json(await buildOrderResponse(order));
});

router.patch("/purchase-orders/:id", async (req, res) => {
  const id = parseInt(req.params.id!);
  const { status, notes, expectedDelivery } = req.body;
  const update: Record<string, unknown> = {};
  if (status) update.status = status;
  if (notes !== undefined) update.notes = notes;
  if (expectedDelivery !== undefined) update.expectedDelivery = new Date(expectedDelivery);
  const [order] = await db.update(purchaseOrdersTable).set(update).where(eq(purchaseOrdersTable.id, id)).returning();
  if (!order) { res.status(404).json({ error: "Commande introuvable" }); return; }
  res.json(await buildOrderResponse(order));
});

// POST /api/purchase-orders/:id/receive
router.post("/purchase-orders/:id/receive", async (req, res) => {
  const id = parseInt(req.params.id!);
  const [order] = await db.update(purchaseOrdersTable).set({ status: "received" }).where(eq(purchaseOrdersTable.id, id)).returning();
  if (!order) { res.status(404).json({ error: "Commande introuvable" }); return; }

  // Update stock for each item
  const items = await db.select().from(purchaseOrderItemsTable).where(eq(purchaseOrderItemsTable.orderId, id));
  for (const item of items) {
    await db.update(productsTable)
      .set({ stock: sql`${productsTable.stock} + ${item.quantity}` })
      .where(eq(productsTable.id, item.productId));
    await db.insert(stockMovementsTable).values({
      productId: item.productId,
      type: "in",
      quantity: item.quantity,
      reason: `Réception commande #${id}`,
      referenceId: id,
    });
  }

  res.json(await buildOrderResponse(order));
});

export default router;
