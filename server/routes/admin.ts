import crypto from "node:crypto";
import { Router } from "express";
import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { slugify } from "../../shared/constants.js";
import {
  foodCategories,
  foodItems,
  orderItems,
  orders,
  paymentRecords,
  reservations,
  users,
} from "../../shared/schema.js";
import {
  createCategorySchema,
  foodItemInputSchema,
  updateOrderStatusSchema,
  updateReservationStatusSchema,
} from "../../shared/validation.js";
import { requireRole } from "../auth.js";
import { getDb } from "../db.js";
import { attachOrderDetails } from "./orders.js";

const router = Router();
router.use(requireRole("admin"));

// ── Analytics Overview ───────────────────────────────────────────────────────
router.get("/analytics", async (_req, res, next) => {
  try {
    const db = getDb();

    const [orderStats] = await db
      .select({
        totalOrders: sql<number>`count(*)::int`,
        totalRevenueCents: sql<number>`coalesce(sum(case when ${orders.status} != 'cancelled' then ${orders.totalCents} else 0 end), 0)::int`,
        activeOrders: sql<number>`count(*) filter (where ${orders.status} in ('pending','confirmed','preparing','ready'))::int`,
        completedOrders: sql<number>`count(*) filter (where ${orders.status} = 'completed')::int`,
      })
      .from(orders);

    const [customerStats] = await db
      .select({
        totalCustomers: sql<number>`count(*) filter (where ${users.role} = 'customer')::int`,
      })
      .from(users);

    const [reservationStats] = await db
      .select({
        upcomingReservations: sql<number>`count(*) filter (where ${reservations.status} in ('confirmed','seated'))::int`,
        totalReservations: sql<number>`count(*)::int`,
      })
      .from(reservations);

    const [menuStats] = await db
      .select({
        totalDishes: sql<number>`count(*)::int`,
        availableDishes: sql<number>`count(*) filter (where ${foodItems.isAvailable})::int`,
      })
      .from(foodItems);

    const dailyRevenue = await db
      .select({
        day: sql<string>`to_char(${orders.createdAt}, 'YYYY-MM-DD')`,
        revenueCents: sql<number>`coalesce(sum(case when ${orders.status} != 'cancelled' then ${orders.totalCents} else 0 end), 0)::int`,
        orderCount: sql<number>`count(*)::int`,
      })
      .from(orders)
      .groupBy(sql`to_char(${orders.createdAt}, 'YYYY-MM-DD')`)
      .orderBy(sql`to_char(${orders.createdAt}, 'YYYY-MM-DD') asc`);

    const categorySales = await db
      .select({
        category: foodCategories.name,
        revenueCents: sql<number>`coalesce(sum(${orderItems.lineTotalCents}), 0)::int`,
        unitsSold: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
      })
      .from(orderItems)
      .innerJoin(orders, and(eq(orderItems.orderId, orders.id), ne(orders.status, "cancelled")))
      .leftJoin(foodItems, eq(orderItems.foodItemId, foodItems.id))
      .leftJoin(foodCategories, eq(foodItems.categoryId, foodCategories.id))
      .groupBy(foodCategories.name)
      .orderBy(sql`sum(${orderItems.lineTotalCents}) desc`);

    const topDishes = await db
      .select({
        itemName: orderItems.itemName,
        unitsSold: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
        revenueCents: sql<number>`coalesce(sum(${orderItems.lineTotalCents}), 0)::int`,
      })
      .from(orderItems)
      .innerJoin(orders, and(eq(orderItems.orderId, orders.id), ne(orders.status, "cancelled")))
      .groupBy(orderItems.itemName)
      .orderBy(sql`sum(${orderItems.lineTotalCents}) desc`)
      .limit(5);

    const avgOrderValueCents =
      (orderStats?.totalOrders ?? 0) > 0
        ? Math.round((orderStats?.totalRevenueCents ?? 0) / (orderStats?.totalOrders ?? 1))
        : 0;

    res.json({
      kpis: {
        totalRevenueCents: orderStats?.totalRevenueCents ?? 0,
        totalOrders: orderStats?.totalOrders ?? 0,
        activeOrders: orderStats?.activeOrders ?? 0,
        completedOrders: orderStats?.completedOrders ?? 0,
        avgOrderValueCents,
        totalCustomers: customerStats?.totalCustomers ?? 0,
        upcomingReservations: reservationStats?.upcomingReservations ?? 0,
        totalReservations: reservationStats?.totalReservations ?? 0,
        totalDishes: menuStats?.totalDishes ?? 0,
        availableDishes: menuStats?.availableDishes ?? 0,
      },
      dailyRevenue,
      categorySales: categorySales.map((c) => ({
        category: c.category ?? "Specialty",
        revenueCents: c.revenueCents,
        unitsSold: c.unitsSold,
      })),
      topDishes,
    });
  } catch (err) {
    next(err);
  }
});

// ── Customers Directory ──────────────────────────────────────────────────────
router.get("/customers", async (_req, res, next) => {
  try {
    const db = getDb();
    const list = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        role: users.role,
        dietaryPreferences: users.dietaryPreferences,
        createdAt: users.createdAt,
        orderCount: sql<number>`count(distinct ${orders.id})::int`,
        lifetimeSpendCents: sql<number>`coalesce(sum(case when ${orders.status} != 'cancelled' then ${orders.totalCents} else 0 end), 0)::int`,
      })
      .from(users)
      .leftJoin(orders, eq(orders.userId, users.id))
      .groupBy(users.id)
      .orderBy(desc(users.createdAt));

    res.json({ customers: list });
  } catch (err) {
    next(err);
  }
});

// ── Sales Report ─────────────────────────────────────────────────────────────
router.get("/sales-report", async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db
      .select({
        orderNumber: orders.orderNumber,
        createdAt: orders.createdAt,
        customerName: orders.customerName,
        orderType: orders.orderType,
        status: orders.status,
        subtotalCents: orders.subtotalCents,
        taxCents: orders.taxCents,
        serviceFeeCents: orders.serviceFeeCents,
        totalCents: orders.totalCents,
        paymentMethod: paymentRecords.paymentMethod,
        paymentStatus: paymentRecords.status,
      })
      .from(orders)
      .leftJoin(paymentRecords, eq(paymentRecords.orderId, orders.id))
      .orderBy(desc(orders.createdAt));

    res.json({ rows });
  } catch (err) {
    next(err);
  }
});

// ── Orders Management ────────────────────────────────────────────────────────
router.get("/orders", async (req, res, next) => {
  try {
    const db = getDb();
    const statusFilter =
      typeof req.query.status === "string" && req.query.status !== "all"
        ? req.query.status
        : null;

    const rows = statusFilter
      ? await db
          .select()
          .from(orders)
          .where(eq(orders.status, statusFilter as typeof orders.$inferSelect.status))
          .orderBy(desc(orders.createdAt))
      : await db.select().from(orders).orderBy(desc(orders.createdAt));

    const enriched = await attachOrderDetails(rows);
    res.json({ orders: enriched });
  } catch (err) {
    next(err);
  }
});

router.patch("/orders/:id/status", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = updateOrderStatusSchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: "Invalid order ID or status." });
      return;
    }

    const db = getDb();
    const [updated] = await db
      .update(orders)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Order not found." });
      return;
    }

    if (parsed.data.status === "completed") {
      await db
        .update(paymentRecords)
        .set({ status: "demo_paid" })
        .where(eq(paymentRecords.orderId, id));
    }

    const [enriched] = await attachOrderDetails([updated]);
    res.json({ order: enriched });
  } catch (err) {
    next(err);
  }
});

// ── Reservations Management ──────────────────────────────────────────────────
router.get("/reservations", async (_req, res, next) => {
  try {
    const db = getDb();
    const list = await db
      .select()
      .from(reservations)
      .orderBy(desc(reservations.reservationDate), asc(reservations.reservationTime));
    res.json({ reservations: list });
  } catch (err) {
    next(err);
  }
});

router.patch("/reservations/:id/status", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const parsed = updateReservationStatusSchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: "Invalid reservation ID or status." });
      return;
    }

    const db = getDb();
    const [updated] = await db
      .update(reservations)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(eq(reservations.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Reservation not found." });
      return;
    }

    res.json({ reservation: updated });
  } catch (err) {
    next(err);
  }
});

// ── Categories & Food Menu CRUD ──────────────────────────────────────────────
router.post("/categories", async (req, res, next) => {
  try {
    const parsed = createCategorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid category data.",
      });
      return;
    }

    const db = getDb();
    const slug = slugify(parsed.data.slug || parsed.data.name);
    const [created] = await db
      .insert(foodCategories)
      .values({
        name: parsed.data.name,
        slug,
        description: parsed.data.description,
        imageUrl: parsed.data.imageUrl,
        sortOrder: parsed.data.sortOrder,
      })
      .returning();

    res.status(201).json({ category: created });
  } catch (err) {
    next(err);
  }
});

router.post("/menu", async (req, res, next) => {
  try {
    const parsed = foodItemInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid dish details.",
        issues: parsed.error.issues,
      });
      return;
    }

    const db = getDb();
    const baseSlug = slugify(parsed.data.name);
    const slug = `${baseSlug}-${crypto.randomInt(100, 999)}`;

    const [created] = await db
      .insert(foodItems)
      .values({
        categoryId: parsed.data.categoryId,
        name: parsed.data.name,
        slug,
        description: parsed.data.description,
        longDescription: parsed.data.longDescription || parsed.data.description,
        priceCents: parsed.data.priceCents,
        imageUrl: parsed.data.imageUrl,
        dietaryLabels: parsed.data.dietaryLabels,
        isFeatured: parsed.data.isFeatured,
        isChefPick: parsed.data.isChefPick,
        isAvailable: parsed.data.isAvailable,
        prepTimeMinutes: parsed.data.prepTimeMinutes,
        calories: parsed.data.calories,
        allergens: parsed.data.allergens,
        sortOrder: parsed.data.sortOrder,
      })
      .returning();

    res.status(201).json({ item: created });
  } catch (err) {
    next(err);
  }
});

router.patch("/menu/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Invalid dish ID." });
      return;
    }

    const parsed = foodItemInputSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid dish updates.",
      });
      return;
    }

    const db = getDb();
    const [updated] = await db
      .update(foodItems)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(foodItems.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Dish not found." });
      return;
    }

    res.json({ item: updated });
  } catch (err) {
    next(err);
  }
});

router.delete("/menu/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Invalid dish ID." });
      return;
    }

    const db = getDb();
    const [deleted] = await db
      .delete(foodItems)
      .where(eq(foodItems.id, id))
      .returning();

    if (!deleted) {
      res.status(404).json({ error: "Dish not found." });
      return;
    }

    res.json({ success: true, id: deleted.id });
  } catch (err) {
    next(err);
  }
});

export default router;
