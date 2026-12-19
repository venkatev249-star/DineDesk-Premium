import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite, type PgliteDatabase } from "drizzle-orm/pglite";
import { Pool, type PoolConfig } from "pg";
import * as schema from "../shared/schema.js";
import { env } from "./env.js";

export type AppDatabase = NodePgDatabase<typeof schema> & {
  $driver?: "postgres" | "pglite";
};

let dbInstance: AppDatabase | null = null;
let pgPool: Pool | null = null;
let pgliteClient: PGlite | null = null;
let activeDriver: "postgres" | "pglite" = "pglite";

const BOOTSTRAP_DDL = `
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('customer', 'admin', 'kitchen');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE order_type AS ENUM ('dine_in', 'takeaway', 'delivery');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE order_status AS ENUM ('pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE reservation_status AS ENUM ('confirmed', 'seated', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE payment_method AS ENUM ('demo_card', 'pay_at_table', 'apple_pay_demo', 'cash_on_pickup');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE payment_status AS ENUM ('demo_paid', 'pending', 'refunded');
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'customer',
  phone TEXT NOT NULL DEFAULT '',
  dietary_preferences TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique_idx ON users (email);

CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_hash_unique_idx ON sessions (token_hash);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);

CREATE TABLE IF NOT EXISTS food_categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS food_categories_slug_unique_idx ON food_categories (slug);

CREATE TABLE IF NOT EXISTS food_items (
  id SERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES food_categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT NOT NULL,
  long_description TEXT NOT NULL DEFAULT '',
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  image_url TEXT NOT NULL,
  dietary_labels TEXT[] NOT NULL DEFAULT ARRAY[]::text[],
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_chef_pick BOOLEAN NOT NULL DEFAULT FALSE,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  prep_time_minutes INTEGER NOT NULL DEFAULT 20 CHECK (prep_time_minutes >= 0),
  calories INTEGER,
  allergens TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS food_items_slug_unique_idx ON food_items (slug);
CREATE INDEX IF NOT EXISTS food_items_category_id_idx ON food_items (category_id);

CREATE TABLE IF NOT EXISTS cart_items (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  guest_session_id TEXT,
  food_item_id INTEGER NOT NULL REFERENCES food_items(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0 AND quantity <= 50),
  special_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS cart_items_user_id_idx ON cart_items (user_id);
CREATE INDEX IF NOT EXISTS cart_items_guest_id_idx ON cart_items (guest_session_id);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_number TEXT NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL DEFAULT '',
  order_type order_type NOT NULL DEFAULT 'takeaway',
  table_number TEXT NOT NULL DEFAULT '',
  delivery_address TEXT NOT NULL DEFAULT '',
  special_instructions TEXT NOT NULL DEFAULT '',
  status order_status NOT NULL DEFAULT 'pending',
  subtotal_cents INTEGER NOT NULL,
  tax_cents INTEGER NOT NULL DEFAULT 0,
  service_fee_cents INTEGER NOT NULL DEFAULT 0,
  total_cents INTEGER NOT NULL CHECK (total_cents >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS orders_number_unique_idx ON orders (order_number);
CREATE INDEX IF NOT EXISTS orders_user_id_idx ON orders (user_id);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  food_item_id INTEGER REFERENCES food_items(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL,
  unit_price_cents INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total_cents INTEGER NOT NULL,
  special_notes TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items (order_id);

CREATE TABLE IF NOT EXISTS reservations (
  id SERIAL PRIMARY KEY,
  confirmation_code TEXT NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL DEFAULT '',
  reservation_date TEXT NOT NULL,
  reservation_time TEXT NOT NULL,
  guest_count INTEGER NOT NULL CHECK (guest_count >= 1 AND guest_count <= 14),
  table_preference TEXT NOT NULL DEFAULT 'Main Dining Room',
  occasion TEXT NOT NULL DEFAULT '',
  special_requests TEXT NOT NULL DEFAULT '',
  status reservation_status NOT NULL DEFAULT 'confirmed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS reservations_code_unique_idx ON reservations (confirmation_code);
CREATE INDEX IF NOT EXISTS reservations_date_time_idx ON reservations (reservation_date, reservation_time);
CREATE INDEX IF NOT EXISTS reservations_user_id_idx ON reservations (user_id);

CREATE TABLE IF NOT EXISTS payment_records (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  payment_method payment_method NOT NULL DEFAULT 'demo_card',
  status payment_status NOT NULL DEFAULT 'demo_paid',
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  reference_code TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS payment_records_ref_unique_idx ON payment_records (reference_code);
CREATE INDEX IF NOT EXISTS payment_records_order_id_idx ON payment_records (order_id);

CREATE TABLE IF NOT EXISTS contact_inquiries (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

export function getDbDriver(): "postgres" | "pglite" {
  return activeDriver;
}

export async function initDatabase(): Promise<AppDatabase> {
  if (dbInstance) return dbInstance;

  if (env.databaseUrl || env.cloudSqlConnectionName) {
    // External PostgreSQL (supports standard DATABASE_URL & Google Cloud SQL Unix socket)
    const poolConfig: PoolConfig = env.cloudSqlConnectionName
      ? {
          user: env.pgUser,
          password: env.pgPassword,
          database: env.pgDatabase,
          host: `/cloudsql/${env.cloudSqlConnectionName}`,
          max: 10,
        }
      : {
          connectionString: env.databaseUrl,
          ssl: env.pgSsl
            ? { rejectUnauthorized: env.pgSslRejectUnauthorized }
            : undefined,
          max: 10,
        };

    pgPool = new Pool(poolConfig);
    await pgPool.query("SELECT 1");
    await pgPool.query(BOOTSTRAP_DDL);

    activeDriver = "postgres";
    dbInstance = drizzlePg(pgPool, { schema }) as AppDatabase;
    return dbInstance;
  }

  // Embedded real PostgreSQL via PGlite for zero-config local development & testing
  const dataDir =
    env.pgliteDataDir === "memory://"
      ? undefined
      : path.resolve(process.cwd(), env.pgliteDataDir);

  if (dataDir) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  pgliteClient = dataDir ? new PGlite(dataDir) : new PGlite();
  await pgliteClient.exec(BOOTSTRAP_DDL);

  activeDriver = "pglite";
  dbInstance = drizzlePglite(pgliteClient, { schema }) as unknown as AppDatabase;
  return dbInstance;
}

export function getDb(): AppDatabase {
  if (!dbInstance) {
    throw new Error("Database not initialized. Call initDatabase() first.");
  }
  return dbInstance;
}

export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    if (pgPool) {
      await pgPool.query("SELECT 1");
      return true;
    }
    if (pgliteClient) {
      await pgliteClient.query("SELECT 1");
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function closeDatabase(): Promise<void> {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  if (pgliteClient) {
    await pgliteClient.close();
    pgliteClient = null;
  }
  dbInstance = null;
}

export type { PgliteDatabase };
