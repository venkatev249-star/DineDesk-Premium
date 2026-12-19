import { Router } from "express";
import { and, eq, isNull } from "drizzle-orm";
import { cartItems, users } from "../../shared/schema.js";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from "../../shared/validation.js";
import {
  createSession,
  destroySession,
  getExistingGuestCartId,
  GUEST_CART_COOKIE_NAME,
  hashPassword,
  requireAuth,
  toSafeUser,
  verifyPassword,
} from "../auth.js";
import { getDb } from "../db.js";
import { env } from "../env.js";

const router = Router();

async function mergeGuestCartIntoUser(guestId: string | null, userId: number): Promise<void> {
  if (!guestId) return;
  const db = getDb();
  const guestRows = await db
    .select()
    .from(cartItems)
    .where(and(eq(cartItems.guestSessionId, guestId), isNull(cartItems.userId)));

  for (const row of guestRows) {
    const existing = await db
      .select()
      .from(cartItems)
      .where(
        and(
          eq(cartItems.userId, userId),
          eq(cartItems.foodItemId, row.foodItemId),
          eq(cartItems.specialNotes, row.specialNotes)
        )
      )
      .limit(1);

    if (existing[0]) {
      await db
        .update(cartItems)
        .set({
          quantity: Math.min(20, existing[0].quantity + row.quantity),
          updatedAt: new Date(),
        })
        .where(eq(cartItems.id, existing[0].id));
      await db.delete(cartItems).where(eq(cartItems.id, row.id));
    } else {
      await db
        .update(cartItems)
        .set({ userId, guestSessionId: null, updatedAt: new Date() })
        .where(eq(cartItems.id, row.id));
    }
  }
}

router.post("/register", async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid registration details.",
        issues: parsed.error.issues,
      });
      return;
    }

    const db = getDb();
    const { name, email, password, phone } = parsed.data;
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing[0]) {
      res.status(409).json({ error: "An account with this email address already exists." });
      return;
    }

    const [created] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash: hashPassword(password),
        role: "customer",
        phone,
      })
      .returning();

    const guestId = getExistingGuestCartId(req);
    await mergeGuestCartIntoUser(guestId, created.id);
    if (guestId) {
      res.clearCookie(GUEST_CART_COOKIE_NAME, {
        httpOnly: true,
        sameSite: "lax",
        secure: env.cookieSecure,
        path: "/",
      });
    }

    await createSession(created.id, res);
    res.status(201).json({ user: toSafeUser(created) });
  } catch (err) {
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid login credentials.",
      });
      return;
    }

    const db = getDb();
    const { email, password } = parsed.data;
    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const user = rows[0];

    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: "Incorrect email address or password." });
      return;
    }

    const guestId = getExistingGuestCartId(req);
    await mergeGuestCartIntoUser(guestId, user.id);
    if (guestId) {
      res.clearCookie(GUEST_CART_COOKIE_NAME, {
        httpOnly: true,
        sameSite: "lax",
        secure: env.cookieSecure,
        path: "/",
      });
    }

    await createSession(user.id, res);
    res.json({ user: toSafeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", async (req, res, next) => {
  try {
    await destroySession(req, res);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get("/me", (req, res) => {
  res.json({ user: req.user ?? null });
});

router.patch("/profile", requireAuth, async (req, res, next) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid profile data.",
      });
      return;
    }

    const db = getDb();
    const [updated] = await db
      .update(users)
      .set({
        name: parsed.data.name,
        phone: parsed.data.phone,
        dietaryPreferences: parsed.data.dietaryPreferences,
        address: parsed.data.address,
        updatedAt: new Date(),
      })
      .where(eq(users.id, req.user!.id))
      .returning();

    res.json({ user: toSafeUser(updated) });
  } catch (err) {
    next(err);
  }
});

router.patch("/password", requireAuth, async (req, res, next) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid password update request.",
      });
      return;
    }

    const db = getDb();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.id, req.user!.id))
      .limit(1);
    const user = rows[0];
    if (!user || !verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
      res.status(400).json({ error: "Current password is incorrect." });
      return;
    }

    await db
      .update(users)
      .set({
        passwordHash: hashPassword(parsed.data.newPassword),
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    res.json({ success: true, message: "Password updated successfully." });
  } catch (err) {
    next(err);
  }
});

export default router;
