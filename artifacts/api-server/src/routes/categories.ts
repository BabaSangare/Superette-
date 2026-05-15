import { Router } from "express";
import { db, categoriesTable, productsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { authenticate } from "../middlewares/auth.js";

const router = Router();
router.use(authenticate);

// GET /api/categories
router.get("/categories", async (_req, res) => {
  const cats = await db.select().from(categoriesTable).orderBy(categoriesTable.name);
  const counts = await db
    .select({ categoryId: productsTable.categoryId, count: sql<number>`count(*)::int` })
    .from(productsTable)
    .groupBy(productsTable.categoryId);
  const countMap = new Map(counts.map(c => [c.categoryId, c.count]));
  res.json(cats.map(c => ({ ...c, productCount: countMap.get(c.id) ?? 0, createdAt: c.createdAt.toISOString() })));
});

// POST /api/categories
router.post("/categories", async (req, res) => {
  const { name, description } = req.body as { name: string; description?: string };
  const [cat] = await db.insert(categoriesTable).values({ name, description }).returning();
  res.status(201).json({ ...cat, createdAt: cat.createdAt.toISOString() });
});

// GET /api/categories/:id
router.get("/categories/:id", async (req, res) => {
  const id = parseInt(req.params.id!);
  const [cat] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, id)).limit(1);
  if (!cat) { res.status(404).json({ error: "Catégorie introuvable" }); return; }
  res.json({ ...cat, createdAt: cat.createdAt.toISOString() });
});

// PATCH /api/categories/:id
router.patch("/categories/:id", async (req, res) => {
  const id = parseInt(req.params.id!);
  const { name, description } = req.body as { name?: string; description?: string };
  const update: Record<string, unknown> = {};
  if (name !== undefined) update.name = name;
  if (description !== undefined) update.description = description;
  const [cat] = await db.update(categoriesTable).set(update).where(eq(categoriesTable.id, id)).returning();
  if (!cat) { res.status(404).json({ error: "Catégorie introuvable" }); return; }
  res.json({ ...cat, createdAt: cat.createdAt.toISOString() });
});

// DELETE /api/categories/:id
router.delete("/categories/:id", async (req, res) => {
  const id = parseInt(req.params.id!);
  await db.delete(categoriesTable).where(eq(categoriesTable.id, id));
  res.status(204).end();
});

export default router;
