import { z } from "zod";
import { ORDER_STATUSES, RESERVATION_TIME_SLOTS } from "./constants.js";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Please enter a valid email address").max(160).toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password must contain at least one letter")
    .regex(/\d/, "Password must contain at least one number"),
  phone: z.string().trim().max(32).optional().default(""),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required").max(128),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(32).optional().default(""),
  dietaryPreferences: z.string().trim().max(300).optional().default(""),
  address: z.string().trim().max(300).optional().default(""),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Password must contain at least one letter")
    .regex(/\d/, "Password must contain at least one number"),
});

export const cartItemCreateSchema = z.object({
  foodItemId: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().min(1).max(20).default(1),
  specialNotes: z.string().trim().max(240).optional().default(""),
});

export const cartItemUpdateSchema = z.object({
  quantity: z.coerce.number().int().min(1).max(20),
  specialNotes: z.string().trim().max(240).optional(),
});

export const createOrderSchema = z
  .object({
    customerName: z.string().trim().min(2, "Full name is required").max(120),
    customerEmail: z.string().trim().email("Valid email is required").toLowerCase(),
    customerPhone: z.string().trim().min(6, "Contact phone number is required").max(32),
    orderType: z.enum(["dine_in", "takeaway", "delivery"]).default("takeaway"),
    tableNumber: z.string().trim().max(20).optional().default(""),
    deliveryAddress: z.string().trim().max(300).optional().default(""),
    specialInstructions: z.string().trim().max(500).optional().default(""),
    paymentMethod: z
      .enum(["demo_card", "pay_at_table", "apple_pay_demo", "cash_on_pickup"])
      .default("demo_card"),
  })
  .superRefine((val, ctx) => {
    if (val.orderType === "delivery" && val.deliveryAddress.length < 8) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["deliveryAddress"],
        message: "Please provide a complete delivery address",
      });
    }
    if (val.orderType === "dine_in" && val.tableNumber.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tableNumber"],
        message: "Please enter your table number for dine-in service",
      });
    }
  });

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export const createReservationSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required").max(120),
  customerEmail: z.string().trim().email("Valid email is required").toLowerCase(),
  customerPhone: z.string().trim().min(6, "Phone number is required").max(32),
  reservationDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  reservationTime: z.enum(RESERVATION_TIME_SLOTS, {
    errorMap: () => ({ message: "Please select an available dining time slot" }),
  }),
  guestCount: z.coerce.number().int().min(1).max(14),
  tablePreference: z.string().trim().min(2).max(80).default("Main Dining Room"),
  occasion: z.string().trim().max(80).optional().default("Standard Dining"),
  specialRequests: z.string().trim().max(500).optional().default(""),
});

export const updateReservationStatusSchema = z.object({
  status: z.enum(["confirmed", "seated", "completed", "cancelled"]),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(240).optional().default(""),
  imageUrl: z.string().trim().max(300).optional().default(""),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export const foodItemInputSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2, "Dish name is required").max(120),
  description: z.string().trim().min(8, "Please provide a concise description").max(320),
  longDescription: z.string().trim().max(1000).optional().default(""),
  priceCents: z.coerce.number().int().min(100, "Price must be at least $1.00").max(500000),
  imageUrl: z
    .string()
    .trim()
    .min(1, "Image URL is required")
    .refine(
      (v) => v.startsWith("/") || v.startsWith("https://") || v.startsWith("http://"),
      "Image URL must be a valid path or http(s) URL"
    ),
  dietaryLabels: z.array(z.string().trim().max(30)).max(8).optional().default([]),
  isFeatured: z.boolean().optional().default(false),
  isChefPick: z.boolean().optional().default(false),
  isAvailable: z.boolean().optional().default(true),
  prepTimeMinutes: z.coerce.number().int().min(1).max(240).optional().default(20),
  calories: z.coerce.number().int().min(0).max(5000).nullable().optional().default(null),
  allergens: z.string().trim().max(200).optional().default(""),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export const contactInquirySchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  subject: z.string().trim().min(3, "Subject is required").max(160),
  message: z.string().trim().min(12, "Message must be at least 12 characters").max(2000),
});
