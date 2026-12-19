import { Router } from "express";
import { asc, eq, ne } from "drizzle-orm";
import { orders, paymentRecords } from "../../shared/schema.js";
import { updateOrderStatusSchema } from "../../shared/validation.js";
import { requireRole } from "../auth.js";
import { getDb } from "../db.js";
import { attachOrderDetails } from "./orders.js";

const router = Router();
router.use(requireRole("kitchen", "admin"));

router.get("/orders", async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db
      .select()
      .from(orders)
      .where(ne(orders.status, "cancelled"))
      .orderBy(asc(orders.createdAt));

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
      res.status(400).json({ error: "Invalid order ID or status update." });
      return;
    }

    const db = getDb();
    const [updated] = await db
      .update(orders)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Order ticket not found." });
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

export default router;
