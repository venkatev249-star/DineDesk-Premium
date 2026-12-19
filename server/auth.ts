import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { and, eq, gt } from "drizzle-orm";
import { sessions, users, type SafeUser } from "../shared/schema.js";
import { getDb } from "./db.js";
import { env } from "./env.js";

export const SESSION_COOKIE_NAME = "dinedesk_session";
export const GUEST_CART_COOKIE_NAME = "dinedesk_bag";

const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function hashSessionToken(token: string): string {
  return crypto
    .createHmac("sha256", env.sessionSecret)
    .update(token)
    .digest("hex");
}

export function toSafeUser(user: typeof users.$inferSelect): SafeUser {
  const { passwordHash: _passwordHash, ...safe } = user;
  return safe;
}

export async function createSession(userId: number, res: Response): Promise<string> {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + env.sessionTtlHours * 60 * 60 * 1000);

  await db.insert(sessions).values({
    userId,
    tokenHash,
    expiresAt,
  });

  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.cookieSecure,
    expires: expiresAt,
    path: "/",
  });

  return rawToken;
}

export async function destroySession(req: Request, res: Response): Promise<void> {
  const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof rawToken === "string" && rawToken.length > 0) {
    const db = getDb();
    await db.delete(sessions).where(eq(sessions.tokenHash, hashSessionToken(rawToken)));
  }

  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.cookieSecure,
    path: "/",
  });
}

export function ensureGuestCartId(req: Request, res: Response): string {
  const existing = req.cookies?.[GUEST_CART_COOKIE_NAME];
  if (typeof existing === "string" && /^[a-f0-9]{32}$/.test(existing)) {
    return existing;
  }
  const guestId = crypto.randomBytes(16).toString("hex");
  res.cookie(GUEST_CART_COOKIE_NAME, guestId, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.cookieSecure,
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: "/",
  });
  return guestId;
}

export function getExistingGuestCartId(req: Request): string | null {
  const existing = req.cookies?.[GUEST_CART_COOKIE_NAME];
  if (typeof existing === "string" && /^[a-f0-9]{32}$/.test(existing)) {
    return existing;
  }
  return null;
}

declare global {
  namespace Express {
    interface Request {
      user?: SafeUser;
    }
  }
}

export async function attachUser(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawToken = req.cookies?.[SESSION_COOKIE_NAME];
    if (typeof rawToken !== "string" || rawToken.length < 16) {
      return next();
    }

    const db = getDb();
    const tokenHash = hashSessionToken(rawToken);
    const now = new Date();

    const rows = await db
      .select({ user: users })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
      .limit(1);

    if (rows[0]?.user) {
      req.user = toSafeUser(rows[0].user);
    }
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: "Please sign in to continue." });
    return;
  }
  next();
}

export function requireRole(...allowedRoles: Array<SafeUser["role"]>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "Please sign in to continue." });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: "You do not have permission to access this resource.",
      });
      return;
    }
    next();
  };
}
