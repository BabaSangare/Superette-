import { Router } from "express";
import { db, stockMovementsTable, productsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { authenticate } from "../middlewares/auth.js";

const router = Router();
router.use(authenticate);

function formatMovement(m: typeof stockMovementsTable.$inferSelect, productName?: string | null) {
  return {
    id: m.id,
    productId: m.productId,
    productName: productName ?? null,
    type: m.type,
    quantity: m.quantity,
    reason: m.reason,
    referenceId: m.referenceId ?? null,
    createdAt: m.createdAt.toISOString(),
  };
}

// GET /api/stock-movements
router.get("/stock-movements", async (req, res) => {
  const { productId } = req.query as { productId?: string };

  const movements = productId
    ? await db
        .select({ movement: stockMovementsTable, productName: productsTable.name })
        .from(stockMovementsTable)
        .leftJoin(productsTable, eq(stockMovementsTable.productId, productsTable.id))
        .where(eq(stockMovementsTable.productId, parseInt(productId)))
        .orderBy(desc(stockMovementsTable.createdAt))
        .limit(200)
    : await db
        .select({ movement: stockMovementsTable, productName: productsTable.name })
        .from(stockMovementsTable)
        .leftJoin(productsTable, eq(stockMovementsTable.productId, productsTable.id))
        .orderBy(desc(stockMovementsTable.createdAt))
        .limit(200);

  res.json(movements.map(({ movement, productName }) => formatMovement(movement, productName)));
});

// POST /api/stock-movements
router.post("/stock-movements", async (req, res) => {
  const { productId, type, quantity, reason } = req.body as {
    productId: number;
    type: string;
    quantity: number;
    reason: string;
  };

  const [movement] = await db
    .insert(stockMovementsTable)
    .values({ productId, type, quantity, reason })
    .returning();

  // Update product stock based on movement type
  const delta = type === "in" ? quantity : type === "out" ? -quantity : quantity;
  await db.update(productsTable)
    .set({ stock: sql`GREATEST(0, ${productsTable.stock} + ${delta})` })
    .where(eq(productsTable.id, productId));

  const [product] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.id, productId))
    .limit(1);

  res.status(201).json(formatMovement(movement, product?.name));
});

export default router;
