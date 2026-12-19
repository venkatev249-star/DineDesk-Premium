import { Router } from "express";
import { contactInquiries } from "../../shared/schema.js";
import { contactInquirySchema } from "../../shared/validation.js";
import { checkDatabaseHealth, getDb, getDbDriver } from "../db.js";

const router = Router();

router.get("/health", async (_req, res) => {
  const dbOk = await checkDatabaseHealth();
  res.status(dbOk ? 200 : 503).json({
    status: dbOk ? "ok" : "degraded",
    database: dbOk ? "connected" : "unavailable",
    driver: getDbDriver(),
    timestamp: new Date().toISOString(),
  });
});

router.post("/contact", async (req, res, next) => {
  try {
    const parsed = contactInquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Please complete all required fields.",
      });
      return;
    }

    const db = getDb();
    const [created] = await db
      .insert(contactInquiries)
      .values({
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
      })
      .returning();

    res.status(201).json({
      inquiry: created,
      message:
        "Thank you for reaching out to DineDesk. Our concierge team will respond within one business day.",
    });
  } catch (err) {
    next(err);
  }
});

export default router;
