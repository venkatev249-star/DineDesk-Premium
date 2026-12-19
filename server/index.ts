import fs from "node:fs";
import path from "node:path";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { attachUser } from "./auth.js";
import { getDbDriver, initDatabase } from "./db.js";
import { env } from "./env.js";
import adminRoutes from "./routes/admin.js";
import authRoutes from "./routes/auth.js";
import cartRoutes from "./routes/cart.js";
import kitchenRoutes from "./routes/kitchen.js";
import menuRoutes from "./routes/menu.js";
import miscRoutes from "./routes/misc.js";
import orderRoutes from "./routes/orders.js";
import reservationRoutes from "./routes/reservations.js";
import { seedDatabase } from "./seed.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  app.use(
    cors({
      origin: env.isProd ? env.appOrigin : [env.appOrigin, "http://localhost:5173", "http://127.0.0.1:5173"],
      credentials: true,
    })
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false }));
  app.use(cookieParser());

  // Light rate limiting on auth & public mutation endpoints
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many authentication requests. Please try again shortly." },
  });

  app.use("/api", attachUser);

  app.use("/api", miscRoutes);
  app.use("/api/auth", authLimiter, authRoutes);
  app.use("/api", menuRoutes);
  app.use("/api/cart", cartRoutes);
  app.use("/api/orders", orderRoutes);
  app.use("/api/reservations", reservationRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/kitchen", kitchenRoutes);

  // Unknown API route handler
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  // Serve built frontend in production
  const clientDist = path.resolve(process.cwd(), "dist/client");
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist, { maxAge: env.isProd ? "1h" : 0 }));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(clientDist, "index.html"));
    });
  }

  // Centralized error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error("[DineDesk API Error]", err);
    const status = (err as { status?: number }).status ?? 500;
    res.status(status).json({
      error: env.isProd && status >= 500 ? "An unexpected server error occurred." : err.message,
    });
  });

  return app;
}

async function start() {
  await initDatabase();
  if (env.seedDemoData) {
    await seedDatabase();
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(
      `✓ DineDesk server running on http://localhost:${env.port} [db: ${getDbDriver()}, env: ${env.nodeEnv}]`
    );
  });
}

const isMain =
  process.argv[1]?.replace(/\\/g, "/").endsWith("server/index.ts") ||
  process.argv[1]?.replace(/\\/g, "/").endsWith("server/index.js");

if (isMain) {
  start().catch((err) => {
    console.error("Failed to start DineDesk server:", err);
    process.exit(1);
  });
}
