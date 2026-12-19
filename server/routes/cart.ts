import { Router, type Request, type Response } from "express";
import { and, asc, eq, isNull } from "drizzle-orm";
import { TAX_RATE } from "../../shared/constants.js";
import { cartItems, foodItems } from "../../shared/schema.js";
import { cartItemCreateSchema, cartItemUpdateSchema } from "../../shared/validation.js";
import { ensureGuestCartId, getExistingGuestCartId } from "../auth.js";
import { getDb } from "../db.js";

const router = Router();

export async function loadCartPayload(req: Request, guestIdOverride?: string | null) {
  const db = getDb();
  const userId = req.user?.id ?? null;
  const guestId = userId ? null : (guestIdOverride ?? getExistingGuestCartId(req));

  if (!userId && !guestId) {
    return {
      items: [],
      itemCount: 0,
      subtotalCents: 0,
      taxCents: 0,
      totalCents: 0,
    };
  }

  const ownerCondition = userId
    ? eq(cartItems.userId, userId)
    : and(eq(cartItems.guestSessionId, guestId!), isNull(cartItems.userId));

  const rows = await db
    .select({
      id: cartItems.id,
      foodItemId: cartItems.foodItemId,
      quantity: cartItems.quantity,
      specialNotes: cartItems.specialNotes,
      name: foodItems.name,
      slug: foodItems.slug,
      description: foodItems.description,
      priceCents: foodItems.priceCents,
      imageUrl: foodItems.imageUrl,
      dietaryLabels: foodItems.dietaryLabels,
      isAvailable: foodItems.isAvailable,
      prepTimeMinutes: foodItems.prepTimeMinutes,
    })
    .from(cartItems)
    .innerJoin(foodItems, eq(cartItems.foodItemId, foodItems.id))
    .where(ownerCondition)
    .orderBy(asc(cartItems.createdAt));

  const items = rows.map((row) => ({
    ...row,
    lineTotalCents: row.priceCents * row.quantity,
  }));

  const itemCount = items.reduce((acc, i) => acc + i.quantity, 0);
  const subtotalCents = items.reduce((acc, i) => acc + i.lineTotalCents, 0);
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const totalCents = subtotalCents + taxCents;

  return { items, itemCount, subtotalCents, taxCents, totalCents };
}

function getOwnerWhere(req: Request, res: Response, createIfMissing = false) {
  if (req.user) {
    return { userId: req.user.id, guestSessionId: null as string | null };
  }
  const guestId = createIfMissing
    ? ensureGuestCartId(req, res)
    : getExistingGuestCartId(req);
  return { userId: null as number | null, guestSessionId: guestId };
}

router.get("/", async (req, res, next) => {
  try {
    const cart = await loadCartPayload(req);
    res.json(cart);
  } catch (err) {
    next(err);
  }
});

router.post("/items", async (req, res, next) => {
  try {
    const parsed = cartItemCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid bag item.",
      });
      return;
    }

    const db = getDb();
    const { foodItemId, quantity, specialNotes } = parsed.data;
    const [dish] = await db
      .select()
      .from(foodItems)
      .where(eq(foodItems.id, foodItemId))
      .limit(1);

    if (!dish || !dish.isAvailable) {
      res.status(404).json({ error: "This dish is currently unavailable." });
      return;
    }

    const owner = getOwnerWhere(req, res, true);
    const matchCond = owner.userId
      ? and(
          eq(cartItems.userId, owner.userId),
          eq(cartItems.foodItemId, foodItemId),
          eq(cartItems.specialNotes, specialNotes)
        )
      : and(
          eq(cartItems.guestSessionId, owner.guestSessionId!),
          isNull(cartItems.userId),
          eq(cartItems.foodItemId, foodItemId),
          eq(cartItems.specialNotes, specialNotes)
        );

    const existing = await db.select().from(cartItems).where(matchCond).limit(1);
    if (existing[0]) {
      await db
        .update(cartItems)
        .set({
          quantity: Math.min(20, existing[0].quantity + quantity),
          updatedAt: new Date(),
        })
        .where(eq(cartItems.id, existing[0].id));
    } else {
      await db.insert(cartItems).values({
        userId: owner.userId,
        guestSessionId: owner.guestSessionId,
        foodItemId,
        quantity,
        specialNotes,
      });
    }

    const cart = await loadCartPayload(req, owner.guestSessionId);
    res.status(201).json(cart);
  } catch (err) {
    next(err);
  }
});

router.patch("/items/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Invalid bag item ID." });
      return;
    }

    const parsed = cartItemUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid quantity.",
      });
      return;
    }

    const owner = getOwnerWhere(req, res, false);
    if (!owner.userId && !owner.guestSessionId) {
      res.status(404).json({ error: "Bag item not found." });
      return;
    }

    const db = getDb();
    const cond = owner.userId
      ? and(eq(cartItems.id, id), eq(cartItems.userId, owner.userId))
      : and(
          eq(cartItems.id, id),
          eq(cartItems.guestSessionId, owner.guestSessionId!),
          isNull(cartItems.userId)
        );

    const [updated] = await db
      .update(cartItems)
      .set({
        quantity: parsed.data.quantity,
        ...(parsed.data.specialNotes !== undefined
          ? { specialNotes: parsed.data.specialNotes }
          : {}),
        updatedAt: new Date(),
      })
      .where(cond)
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Bag item not found." });
      return;
    }

    const cart = await loadCartPayload(req, owner.guestSessionId);
    res.json(cart);
  } catch (err) {
    next(err);
  }
});

router.delete("/items/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Invalid bag item ID." });
      return;
    }

    const owner = getOwnerWhere(req, res, false);
    if (!owner.userId && !owner.guestSessionId) {
      res.status(404).json({ error: "Bag item not found." });
      return;
    }

    const db = getDb();
    const cond = owner.userId
      ? and(eq(cartItems.id, id), eq(cartItems.userId, owner.userId))
      : and(
          eq(cartItems.id, id),
          eq(cartItems.guestSessionId, owner.guestSessionId!),
          isNull(cartItems.userId)
        );

    await db.delete(cartItems).where(cond);
    const cart = await loadCartPayload(req, owner.guestSessionId);
    res.json(cart);
  } catch (err) {
    next(err);
  }
});

router.delete("/", async (req, res, next) => {
  try {
    const owner = getOwnerWhere(req, res, false);
    if (owner.userId || owner.guestSessionId) {
      const db = getDb();
      const cond = owner.userId
        ? eq(cartItems.userId, owner.userId)
        : and(eq(cartItems.guestSessionId, owner.guestSessionId!), isNull(cartItems.userId));
      await db.delete(cartItems).where(cond);
    }
    res.json({
      items: [],
      itemCount: 0,
      subtotalCents: 0,
      taxCents: 0,
      totalCents: 0,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
