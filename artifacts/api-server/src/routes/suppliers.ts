import { Router } from "express";
import { db, suppliersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authenticate } from "../middlewares/auth.js";

const router = Router();
router.use(authenticate);

function fmt(s: typeof suppliersTable.$inferSelect) {
  return { ...s, createdAt: s.createdAt.toISOString() };
}

router.get("/suppliers", async (_req, res) => {
  const items = await db.select().from(suppliersTable).orderBy(suppliersTable.name);
  res.json(items.map(fmt));
});

router.post("/suppliers", async (req, res) => {
  const { name, contactName, phone, email, address, notes } = req.body;
  const [item] = await db.insert(suppliersTable).values({ name, contactName, phone, email, address, notes }).returning();
  res.status(201).json(fmt(item));
});

router.get("/suppliers/:id", async (req, res) => {
  const [item] = await db.select().from(suppliersTable).where(eq(suppliersTable.id, parseInt(req.params.id!))).limit(1);
  if (!item) { res.status(404).json({ error: "Fournisseur introuvable" }); return; }
  res.json(fmt(item));
});

router.patch("/suppliers/:id", async (req, res) => {
  const id = parseInt(req.params.id!);
  const body = req.body;
  const update: Record<string, unknown> = {};
  for (const f of ["name", "contactName", "phone", "email", "address", "notes", "isActive"]) {
    if (body[f] !== undefined) update[f] = body[f];
  }
  const [item] = await db.update(suppliersTable).set(update).where(eq(suppliersTable.id, id)).returning();
  if (!item) { res.status(404).json({ error: "Fournisseur introuvable" }); return; }
  res.json(fmt(item));
});

router.delete("/suppliers/:id", async (req, res) => {
  await db.delete(suppliersTable).where(eq(suppliersTable.id, parseInt(req.params.id!)));
  res.status(204).end();
});

export default router;
