import crypto from "node:crypto";
import { Router } from "express";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { DELIVERY_FEE_CENTS, TAX_RATE } from "../../shared/constants.js";
import {
  cartItems,
  foodItems,
  orderItems,
  orders,
  paymentRecords,
} from "../../shared/schema.js";
import { createOrderSchema } from "../../shared/validation.js";
import { getExistingGuestCartId, requireAuth } from "../auth.js";
import { getDb } from "../db.js";

const router = Router();

export async function attachOrderDetails(orderRows: Array<typeof orders.$inferSelect>) {
  if (orderRows.length === 0) return [];
  const db = getDb();
  const ids = orderRows.map((o) => o.id);

  const [lines, payments] = await Promise.all([
    db.select().from(orderItems).where(inArray(orderItems.orderId, ids)),
    db.select().from(paymentRecords).where(inArray(paymentRecords.orderId, ids)),
  ]);

  const itemsByOrder = new Map<number, typeof lines>();
  for (const line of lines) {
    const arr = itemsByOrder.get(line.orderId) ?? [];
    arr.push(line);
    itemsByOrder.set(line.orderId, arr);
  }

  const paymentByOrder = new Map<number, (typeof payments)[number]>();
  for (const pay of payments) {
    paymentByOrder.set(pay.orderId, pay);
  }

  return orderRows.map((order) => ({
    ...order,
    items: itemsByOrder.get(order.id) ?? [],
    payment: paymentByOrder.get(order.id) ?? null,
  }));
}

router.post("/", async (req, res, next) => {
  try {
    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid checkout details.",
        issues: parsed.error.issues,
      });
      return;
    }

    const userId = req.user?.id ?? null;
    const guestId = userId ? null : getExistingGuestCartId(req);
    if (!userId && !guestId) {
      res.status(400).json({ error: "Your shopping bag is empty." });
      return;
    }

    const db = getDb();
    const ownerCond = userId
      ? eq(cartItems.userId, userId)
      : and(eq(cartItems.guestSessionId, guestId!), isNull(cartItems.userId));

    const bagRows = await db
      .select({
        cartId: cartItems.id,
        quantity: cartItems.quantity,
        specialNotes: cartItems.specialNotes,
        foodItemId: foodItems.id,
        name: foodItems.name,
        priceCents: foodItems.priceCents,
        imageUrl: foodItems.imageUrl,
        isAvailable: foodItems.isAvailable,
      })
      .from(cartItems)
      .innerJoin(foodItems, eq(cartItems.foodItemId, foodItems.id))
      .where(ownerCond);

    if (bagRows.length === 0) {
      res.status(400).json({ error: "Your shopping bag is empty." });
      return;
    }

    const unavailable = bagRows.find((r) => !r.isAvailable);
    if (unavailable) {
      res.status(409).json({
        error: `"${unavailable.name}" is no longer available. Please remove it from your bag to proceed.`,
      });
      return;
    }

    // Authoritative server-side pricing calculation
    const subtotalCents = bagRows.reduce((sum, r) => sum + r.priceCents * r.quantity, 0);
    const taxCents = Math.round(subtotalCents * TAX_RATE);
    const serviceFeeCents =
      parsed.data.orderType === "delivery" ? DELIVERY_FEE_CENTS : 0;
    const totalCents = subtotalCents + taxCents + serviceFeeCents;

    const suffix = crypto.randomInt(1000, 9999);
    const year = new Date().getFullYear();
    const orderNumber = `DD-${year}-${Date.now().toString().slice(-3)}${suffix}`;
    const paymentRef = `DEMO-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const isPayLater =
      parsed.data.paymentMethod === "pay_at_table" ||
      parsed.data.paymentMethod === "cash_on_pickup";

    const result = await db.transaction(async (tx) => {
      const [createdOrder] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId,
          customerName: parsed.data.customerName,
          customerEmail: parsed.data.customerEmail,
          customerPhone: parsed.data.customerPhone,
          orderType: parsed.data.orderType,
          tableNumber: parsed.data.orderType === "dine_in" ? parsed.data.tableNumber : "",
          deliveryAddress:
            parsed.data.orderType === "delivery" ? parsed.data.deliveryAddress : "",
          specialInstructions: parsed.data.specialInstructions,
          status: "pending",
          subtotalCents,
          taxCents,
          serviceFeeCents,
          totalCents,
        })
        .returning();

      const insertedLines = await tx
        .insert(orderItems)
        .values(
          bagRows.map((row) => ({
            orderId: createdOrder.id,
            foodItemId: row.foodItemId,
            itemName: row.name,
            unitPriceCents: row.priceCents,
            quantity: row.quantity,
            lineTotalCents: row.priceCents * row.quantity,
            specialNotes: row.specialNotes,
            imageUrl: row.imageUrl,
          }))
        )
        .returning();

      const [payment] = await tx
        .insert(paymentRecords)
        .values({
          orderId: createdOrder.id,
          paymentMethod: parsed.data.paymentMethod,
          status: isPayLater ? "pending" : "demo_paid",
          amountCents: totalCents,
          currency: "USD",
          referenceCode: paymentRef,
          isDemo: true,
        })
        .returning();

      await tx.delete(cartItems).where(ownerCond);

      return { ...createdOrder, items: insertedLines, payment };
    });

    res.status(201).json({ order: result });
  } catch (err) {
    next(err);
  }
});

router.get("/mine", requireAuth, async (req, res, next) => {
  try {
    const db = getDb();
    const myOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, req.user!.id))
      .orderBy(desc(orders.createdAt));

    const enriched = await attachOrderDetails(myOrders);
    res.json({ orders: enriched });
  } catch (err) {
    next(err);
  }
});

// Track order by order number (requires matching email if unauthenticated, or owner/staff role)
router.get("/track/:orderNumber", async (req, res, next) => {
  try {
    const orderNumber = req.params.orderNumber.trim().toUpperCase();
    const emailQuery =
      typeof req.query.email === "string" ? req.query.email.trim().toLowerCase() : "";

    const db = getDb();
    const rows = await db
      .select()
      .from(orders)
      .where(eq(orders.orderNumber, orderNumber))
      .limit(1);

    const order = rows[0];
    if (!order) {
      res.status(404).json({ error: "No order found with that confirmation number." });
      return;
    }

    const isStaff = req.user?.role === "admin" || req.user?.role === "kitchen";
    const isOwner = Boolean(req.user && order.userId === req.user.id);
    const emailMatches = Boolean(emailQuery && order.customerEmail.toLowerCase() === emailQuery);

    if (!isStaff && !isOwner && !emailMatches) {
      res.status(403).json({
        error: "Please enter the email address used for this order to view tracking details.",
      });
      return;
    }

    const [enriched] = await attachOrderDetails([order]);
    res.json({ order: enriched });
  } catch (err) {
    next(err);
  }
});

export default router;
