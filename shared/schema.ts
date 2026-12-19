import {
  pgTable,
  pgEnum,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  uniqueIndex,
  index,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ── Enums ────────────────────────────────────────────────────────────────────

export const userRoleEnum = pgEnum("user_role", ["customer", "admin", "kitchen"]);

export const orderTypeEnum = pgEnum("order_type", ["dine_in", "takeaway", "delivery"]);

export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
]);

export const reservationStatusEnum = pgEnum("reservation_status", [
  "confirmed",
  "seated",
  "completed",
  "cancelled",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "demo_card",
  "pay_at_table",
  "apple_pay_demo",
  "cash_on_pickup",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "demo_paid",
  "pending",
  "refunded",
]);

// ── 1. Users ─────────────────────────────────────────────────────────────────

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRoleEnum("role").notNull().default("customer"),
    phone: text("phone").notNull().default(""),
    dietaryPreferences: text("dietary_preferences").notNull().default(""),
    address: text("address").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("users_email_unique_idx").on(table.email)]
);

// ── Sessions (DB-backed secure cookie sessions) ──────────────────────────────

export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_unique_idx").on(table.tokenHash),
    index("sessions_user_id_idx").on(table.userId),
  ]
);

// ── 2. Food Categories ───────────────────────────────────────────────────────

export const foodCategories = pgTable(
  "food_categories",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull().default(""),
    imageUrl: text("image_url").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("food_categories_slug_unique_idx").on(table.slug)]
);

// ── 3. Food Items ────────────────────────────────────────────────────────────

export const foodItems = pgTable(
  "food_items",
  {
    id: serial("id").primaryKey(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => foodCategories.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description").notNull(),
    longDescription: text("long_description").notNull().default(""),
    priceCents: integer("price_cents").notNull(),
    imageUrl: text("image_url").notNull(),
    dietaryLabels: text("dietary_labels").array().notNull().default(sql`ARRAY[]::text[]`),
    isFeatured: boolean("is_featured").notNull().default(false),
    isChefPick: boolean("is_chef_pick").notNull().default(false),
    isAvailable: boolean("is_available").notNull().default(true),
    prepTimeMinutes: integer("prep_time_minutes").notNull().default(20),
    calories: integer("calories"),
    allergens: text("allergens").notNull().default(""),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("food_items_slug_unique_idx").on(table.slug),
    index("food_items_category_id_idx").on(table.categoryId),
    check("food_items_price_positive", sql`${table.priceCents} >= 0`),
    check("food_items_prep_positive", sql`${table.prepTimeMinutes} >= 0`),
  ]
);

// ── 4. Cart Items ────────────────────────────────────────────────────────────

export const cartItems = pgTable(
  "cart_items",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").references(() => users.id, { onDelete: "cascade" }),
    guestSessionId: text("guest_session_id"),
    foodItemId: integer("food_item_id")
      .notNull()
      .references(() => foodItems.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    specialNotes: text("special_notes").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("cart_items_user_id_idx").on(table.userId),
    index("cart_items_guest_id_idx").on(table.guestSessionId),
    check("cart_items_quantity_positive", sql`${table.quantity} > 0 AND ${table.quantity} <= 50`),
  ]
);

// ── 5. Orders ────────────────────────────────────────────────────────────────

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    orderNumber: text("order_number").notNull(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull(),
    customerPhone: text("customer_phone").notNull().default(""),
    orderType: orderTypeEnum("order_type").notNull().default("takeaway"),
    tableNumber: text("table_number").notNull().default(""),
    deliveryAddress: text("delivery_address").notNull().default(""),
    specialInstructions: text("special_instructions").notNull().default(""),
    status: orderStatusEnum("status").notNull().default("pending"),
    subtotalCents: integer("subtotal_cents").notNull(),
    taxCents: integer("tax_cents").notNull().default(0),
    serviceFeeCents: integer("service_fee_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("orders_number_unique_idx").on(table.orderNumber),
    index("orders_user_id_idx").on(table.userId),
    index("orders_status_idx").on(table.status),
    check("orders_total_non_negative", sql`${table.totalCents} >= 0`),
  ]
);

// ── 6. Order Items ───────────────────────────────────────────────────────────

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    foodItemId: integer("food_item_id").references(() => foodItems.id, {
      onDelete: "set null",
    }),
    itemName: text("item_name").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull(),
    lineTotalCents: integer("line_total_cents").notNull(),
    specialNotes: text("special_notes").notNull().default(""),
    imageUrl: text("image_url").notNull().default(""),
  },
  (table) => [
    index("order_items_order_id_idx").on(table.orderId),
    check("order_items_quantity_positive", sql`${table.quantity} > 0`),
  ]
);

// ── 7. Reservations ──────────────────────────────────────────────────────────

export const reservations = pgTable(
  "reservations",
  {
    id: serial("id").primaryKey(),
    confirmationCode: text("confirmation_code").notNull(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull(),
    customerPhone: text("customer_phone").notNull().default(""),
    reservationDate: text("reservation_date").notNull(), // YYYY-MM-DD
    reservationTime: text("reservation_time").notNull(), // HH:MM
    guestCount: integer("guest_count").notNull(),
    tablePreference: text("table_preference").notNull().default("Main Dining Room"),
    occasion: text("occasion").notNull().default(""),
    specialRequests: text("special_requests").notNull().default(""),
    status: reservationStatusEnum("status").notNull().default("confirmed"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("reservations_code_unique_idx").on(table.confirmationCode),
    index("reservations_date_time_idx").on(table.reservationDate, table.reservationTime),
    index("reservations_user_id_idx").on(table.userId),
    check("reservations_guests_range", sql`${table.guestCount} >= 1 AND ${table.guestCount} <= 14`),
  ]
);

// ── 8. Payment Records ───────────────────────────────────────────────────────

export const paymentRecords = pgTable(
  "payment_records",
  {
    id: serial("id").primaryKey(),
    orderId: integer("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    paymentMethod: paymentMethodEnum("payment_method").notNull().default("demo_card"),
    status: paymentStatusEnum("status").notNull().default("demo_paid"),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("USD"),
    referenceCode: text("reference_code").notNull(),
    isDemo: boolean("is_demo").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("payment_records_ref_unique_idx").on(table.referenceCode),
    index("payment_records_order_id_idx").on(table.orderId),
  ]
);

// ── 9. Contact Inquiries ─────────────────────────────────────────────────────

export const contactInquiries = pgTable("contact_inquiries", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Inferred Types ───────────────────────────────────────────────────────────

export type User = typeof users.$inferSelect;
export type SafeUser = Omit<User, "passwordHash">;
export type FoodCategory = typeof foodCategories.$inferSelect;
export type FoodItem = typeof foodItems.$inferSelect;
export type CartItem = typeof cartItems.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Reservation = typeof reservations.$inferSelect;
export type PaymentRecord = typeof paymentRecords.$inferSelect;
export type ContactInquiry = typeof contactInquiries.$inferSelect;
