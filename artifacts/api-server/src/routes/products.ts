import { Router } from "express";
import { db, productsTable, categoriesTable } from "@workspace/db";
import { eq, ilike, and, lte, sql } from "drizzle-orm";
import { authenticate } from "../middlewares/auth.js";

const router = Router();
router.use(authenticate);

function formatProduct(p: Record<string, unknown>, categoryName?: string | null) {
  return {
    id: p.id,
    name: p.name,
    barcode: p.barcode ?? null,
    categoryId: p.categoryId ?? null,
    categoryName: categoryName ?? null,
    sellingPrice: parseFloat(p.sellingPrice as string),
    costPrice: parseFloat(p.costPrice as string),
    stock: p.stock,
    minStock: p.minStock,
    unit: p.unit,
    description: p.description ?? null,
    isActive: p.isActive,
    createdAt: (p.createdAt as Date).toISOString(),
    updatedAt: (p.updatedAt as Date).toISOString(),
  };
}

// GET /api/products
router.get("/products", async (req, res) => {
  const { search, categoryId, lowStock } = req.query as { search?: string; categoryId?: string; lowStock?: string };
  const conditions = [];
  if (search) conditions.push(ilike(productsTable.name, `%${search}%`));
  if (categoryId) conditions.push(eq(productsTable.categoryId, parseInt(categoryId)));
  if (lowStock === "true") conditions.push(lte(productsTable.stock, productsTable.minStock));

  const products = await db
    .select({ product: productsTable, categoryName: categoriesTable.name })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(productsTable.name);

  res.json(products.map(({ product, categoryName }) => formatProduct(product as unknown as Record<string, unknown>, categoryName)));
});

// POST /api/products
router.post("/products", async (req, res) => {
  const body = req.body;
  const [product] = await db.insert(productsTable).values({
    name: body.name,
    barcode: body.barcode,
    categoryId: body.categoryId,
    sellingPrice: String(body.sellingPrice),
    costPrice: String(body.costPrice),
    stock: body.stock ?? 0,
    minStock: body.minStock ?? 5,
    unit: body.unit ?? "pcs",
    description: body.description,
    isActive: body.isActive ?? true,
  }).returning();
  res.status(201).json(formatProduct(product as unknown as Record<string, unknown>));
});

// GET /api/products/barcode/:barcode — must be BEFORE /api/products/:id
router.get("/products/barcode/:barcode", async (req, res) => {
  const { barcode } = req.params;
  const result = await db
    .select({ product: productsTable, categoryName: categoriesTable.name })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.barcode, barcode!))
    .limit(1);
  if (!result[0]) { res.status(404).json({ error: "Produit introuvable" }); return; }
  res.json(formatProduct(result[0].product as unknown as Record<string, unknown>, result[0].categoryName));
});

// GET /api/products/:id
router.get("/products/:id", async (req, res) => {
  const id = parseInt(req.params.id!);
  const result = await db
    .select({ product: productsTable, categoryName: categoriesTable.name })
    .from(productsTable)
    .leftJoin(categoriesTable, eq(productsTable.categoryId, categoriesTable.id))
    .where(eq(productsTable.id, id))
    .limit(1);
  if (!result[0]) { res.status(404).json({ error: "Produit introuvable" }); return; }
  res.json(formatProduct(result[0].product as unknown as Record<string, unknown>, result[0].categoryName));
});

// PATCH /api/products/:id
router.patch("/products/:id", async (req, res) => {
  const id = parseInt(req.params.id!);
  const body = req.body;
  const update: Record<string, unknown> = {};
  const fields = ["name", "barcode", "categoryId", "sellingPrice", "costPrice", "stock", "minStock", "unit", "description", "isActive"];
  for (const f of fields) {
    if (body[f] !== undefined) {
      update[f] = (f === "sellingPrice" || f === "costPrice") ? String(body[f]) : body[f];
    }
  }
  const [product] = await db.update(productsTable).set(update).where(eq(productsTable.id, id)).returning();
  if (!product) { res.status(404).json({ error: "Produit introuvable" }); return; }
  res.json(formatProduct(product as unknown as Record<string, unknown>));
});

// DELETE /api/products/:id
router.delete("/products/:id", async (req, res) => {
  const id = parseInt(req.params.id!);
  await db.delete(productsTable).where(eq(productsTable.id, id));
  res.status(204).end();
});

export default router;
