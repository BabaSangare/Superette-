import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authenticate, signToken } from "../middlewares/auth.js";

const router = Router();

// POST /api/auth/login
router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };
  if (!email || !password) {
    res.status(400).json({ error: "Email et mot de passe requis" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (!user || !user.isActive) {
    res.status(401).json({ error: "Identifiants invalides" });
    return;
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Identifiants invalides" });
    return;
  }
  await db.update(usersTable).set({ lastLogin: new Date() }).where(eq(usersTable.id, user.id));
  const token = signToken({ userId: user.id, role: user.role });
  res.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive, lastLogin: user.lastLogin?.toISOString() ?? null, createdAt: user.createdAt.toISOString() },
    token,
  });
});

// POST /api/auth/logout
router.post("/auth/logout", (_req, res) => {
  res.status(204).end();
});

// GET /api/auth/me
router.get("/auth/me", authenticate, async (req, res) => {
  const userId = (req as typeof req & { user: { userId: number } }).user.userId;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user) { res.status(401).json({ error: "Utilisateur introuvable" }); return; }
  res.json({ id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive, lastLogin: user.lastLogin?.toISOString() ?? null, createdAt: user.createdAt.toISOString() });
});

export default router;
