import crypto from "node:crypto";
import { Router } from "express";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { MAX_COVERS_PER_SLOT, RESERVATION_TIME_SLOTS } from "../../shared/constants.js";
import { reservations } from "../../shared/schema.js";
import { createReservationSchema } from "../../shared/validation.js";
import { requireAuth } from "../auth.js";
import { getDb } from "../db.js";

const router = Router();

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

router.get("/availability", async (req, res, next) => {
  try {
    const date = typeof req.query.date === "string" ? req.query.date.trim() : "";
    const guestCountRaw = Number(req.query.guests ?? 2);
    const guestCount =
      Number.isInteger(guestCountRaw) && guestCountRaw >= 1 && guestCountRaw <= 14
        ? guestCountRaw
        : 2;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      res.status(400).json({ error: "Please provide a valid date (YYYY-MM-DD)." });
      return;
    }

    const db = getDb();
    const booked = await db
      .select({
        time: reservations.reservationTime,
        bookedCovers: sql<number>`coalesce(sum(${reservations.guestCount}), 0)::int`,
      })
      .from(reservations)
      .where(and(eq(reservations.reservationDate, date), ne(reservations.status, "cancelled")))
      .groupBy(reservations.reservationTime);

    const coverMap = new Map(booked.map((b) => [b.time, b.bookedCovers]));
    const isPastDate = date < todayIso();
    const now = new Date();
    const isToday = date === todayIso();

    const slots = RESERVATION_TIME_SLOTS.map((time) => {
      const used = coverMap.get(time) ?? 0;
      const remaining = Math.max(0, MAX_COVERS_PER_SLOT - used);

      let passedToday = false;
      if (isToday) {
        const [hh, mm] = time.split(":").map(Number);
        const slotDate = new Date(now);
        slotDate.setHours(hh, mm, 0, 0);
        // Require at least 15 minutes lead time
        passedToday = slotDate.getTime() < now.getTime() + 15 * 60 * 1000;
      }

      return {
        time,
        remainingCovers: remaining,
        available: !isPastDate && !passedToday && remaining >= guestCount,
        reason: isPastDate
          ? "past_date"
          : passedToday
            ? "passed"
            : remaining < guestCount
              ? "full"
              : null,
      };
    });

    res.json({ date, guestCount, maxCoversPerSlot: MAX_COVERS_PER_SLOT, slots });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = createReservationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid reservation details.",
        issues: parsed.error.issues,
      });
      return;
    }

    const {
      customerName,
      customerEmail,
      customerPhone,
      reservationDate,
      reservationTime,
      guestCount,
      tablePreference,
      occasion,
      specialRequests,
    } = parsed.data;

    // Prevent past dates
    if (reservationDate < todayIso()) {
      res.status(400).json({ error: "Please choose today or an upcoming date." });
      return;
    }

    // Reject impossible calendar dates (e.g., 2026-02-31)
    const [y, m, d] = reservationDate.split("-").map(Number);
    const checkDate = new Date(Date.UTC(y, m - 1, d));
    if (
      checkDate.getUTCFullYear() !== y ||
      checkDate.getUTCMonth() + 1 !== m ||
      checkDate.getUTCDate() !== d
    ) {
      res.status(400).json({ error: "Please provide a valid calendar date." });
      return;
    }

    // Prevent booking far in the past for today
    if (reservationDate === todayIso()) {
      const now = new Date();
      const [hh, mm] = reservationTime.split(":").map(Number);
      const slotTime = new Date(now);
      slotTime.setHours(hh, mm, 0, 0);
      if (slotTime.getTime() < now.getTime() + 15 * 60 * 1000) {
        res.status(400).json({
          error: "That seating time has already passed. Please select a later time slot.",
        });
        return;
      }
    }

    const db = getDb();

    // Prevent duplicate active reservations for same email + date + time
    const duplicate = await db
      .select({ id: reservations.id, confirmationCode: reservations.confirmationCode })
      .from(reservations)
      .where(
        and(
          eq(reservations.customerEmail, customerEmail),
          eq(reservations.reservationDate, reservationDate),
          eq(reservations.reservationTime, reservationTime),
          ne(reservations.status, "cancelled")
        )
      )
      .limit(1);

    if (duplicate[0]) {
      res.status(409).json({
        error: `You already have an active reservation (${duplicate[0].confirmationCode}) for this date and time.`,
      });
      return;
    }

    // Enforce slot capacity
    const [cap] = await db
      .select({
        used: sql<number>`coalesce(sum(${reservations.guestCount}), 0)::int`,
      })
      .from(reservations)
      .where(
        and(
          eq(reservations.reservationDate, reservationDate),
          eq(reservations.reservationTime, reservationTime),
          ne(reservations.status, "cancelled")
        )
      );

    const usedCovers = cap?.used ?? 0;
    if (usedCovers + guestCount > MAX_COVERS_PER_SLOT) {
      res.status(409).json({
        error:
          "That seating time no longer has enough tables for your party size. Please select another time.",
      });
      return;
    }

    const confirmationCode = `RES-${crypto.randomInt(1000, 9999)}`;

    const [created] = await db
      .insert(reservations)
      .values({
        confirmationCode,
        userId: req.user?.id ?? null,
        customerName,
        customerEmail,
        customerPhone,
        reservationDate,
        reservationTime,
        guestCount,
        tablePreference,
        occasion,
        specialRequests,
        status: "confirmed",
      })
      .returning();

    res.status(201).json({ reservation: created });
  } catch (err) {
    next(err);
  }
});

router.get("/mine", requireAuth, async (req, res, next) => {
  try {
    const db = getDb();
    const list = await db
      .select()
      .from(reservations)
      .where(eq(reservations.userId, req.user!.id))
      .orderBy(desc(reservations.reservationDate), desc(reservations.reservationTime));

    res.json({ reservations: list });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/cancel", requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Invalid reservation ID." });
      return;
    }

    const db = getDb();
    const [existing] = await db
      .select()
      .from(reservations)
      .where(eq(reservations.id, id))
      .limit(1);

    if (!existing) {
      res.status(404).json({ error: "Reservation not found." });
      return;
    }

    if (existing.userId !== req.user!.id && req.user!.role !== "admin") {
      res.status(403).json({ error: "You cannot modify this reservation." });
      return;
    }

    if (existing.status === "completed") {
      res.status(400).json({ error: "Completed reservations cannot be cancelled." });
      return;
    }

    const [updated] = await db
      .update(reservations)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(reservations.id, id))
      .returning();

    res.json({ reservation: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
