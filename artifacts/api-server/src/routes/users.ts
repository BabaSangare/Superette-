import { Router } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { authenticate, requireRole } from "../middlewares/auth.js";

const router = Router();

function fmt(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    isActive: u.isActive,
    lastLogin: u.lastLogin?.toISOString() ?? null,
    createdAt: u.createdAt.toISOString(),
  };
}

router.use(authenticate);

router.get("/users", requireRole("admin", "manager"), async (_req, res) => {
  const users = await db.select().from(usersTable).orderBy(usersTable.name);
  res.json(users.map(fmt));
});

router.post("/users", requireRole("admin"), async (req, res) => {
  const { name, email, role, password } = req.body;
  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({ name, email, role, passwordHash }).returning();
  res.status(201).json(fmt(user));
});

router.get("/users/:id", requireRole("admin", "manager"), async (req, res) => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, parseInt(String(req.params.id)))).limit(1);
  if (!user) { res.status(404).json({ error: "Utilisateur introuvable" }); return; }
  res.json(fmt(user));
});

router.patch("/users/:id", requireRole("admin"), async (req, res) => {
  const id = parseInt(String(req.params.id));
  const body = req.body;
  const update: Record<string, unknown> = {};
  for (const f of ["name", "email", "role", "isActive"]) {
    if (body[f] !== undefined) update[f] = body[f];
  }
  if (body.password) {
    update.passwordHash = await bcrypt.hash(body.password, 10);
  }
  const [user] = await db.update(usersTable).set(update).where(eq(usersTable.id, id)).returning();
  if (!user) { res.status(404).json({ error: "Utilisateur introuvable" }); return; }
  res.json(fmt(user));
});

router.delete("/users/:id", requireRole("admin"), async (req, res) => {
  await db.delete(usersTable).where(eq(usersTable.id, parseInt(String(req.params.id))));
  res.status(204).end();
});

export default router;
