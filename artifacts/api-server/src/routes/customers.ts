import { Router } from "express";
import { db, customersTable } from "@workspace/db";
import { eq, ilike } from "drizzle-orm";
import { authenticate } from "../middlewares/auth.js";

const router = Router();
router.use(authenticate);

function fmt(c: typeof customersTable.$inferSelect) {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone ?? null,
    email: c.email ?? null,
    loyaltyPoints: c.loyaltyPoints,
    totalSpent: c.totalSpent ? parseFloat(c.totalSpent) : 0,
    lastVisit: c.lastVisit?.toISOString() ?? null,
    createdAt: c.createdAt.toISOString(),
  };
}

router.get("/customers", async (req, res) => {
  const { search } = req.query as { search?: string };
  const customers = search
    ? await db.select().from(customersTable).where(ilike(customersTable.name, `%${search}%`)).orderBy(customersTable.name)
    : await db.select().from(customersTable).orderBy(customersTable.name);
  res.json(customers.map(fmt));
});

router.post("/customers", async (req, res) => {
  const { name, phone, email } = req.body;
  const [item] = await db.insert(customersTable).values({ name, phone, email }).returning();
  res.status(201).json(fmt(item));
});

router.get("/customers/:id", async (req, res) => {
  const [item] = await db.select().from(customersTable).where(eq(customersTable.id, parseInt(req.params.id!))).limit(1);
  if (!item) { res.status(404).json({ error: "Client introuvable" }); return; }
  res.json(fmt(item));
});

router.patch("/customers/:id", async (req, res) => {
  const id = parseInt(req.params.id!);
  const body = req.body;
  const update: Record<string, unknown> = {};
  for (const f of ["name", "phone", "email", "loyaltyPoints"]) {
    if (body[f] !== undefined) update[f] = body[f];
  }
  const [item] = await db.update(customersTable).set(update).where(eq(customersTable.id, id)).returning();
  if (!item) { res.status(404).json({ error: "Client introuvable" }); return; }
  res.json(fmt(item));
});

router.delete("/customers/:id", async (req, res) => {
  await db.delete(customersTable).where(eq(customersTable.id, parseInt(req.params.id!)));
  res.status(204).end();
});

export default router;
