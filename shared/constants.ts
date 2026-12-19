export const RESERVATION_TIME_SLOTS = [
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
  "20:30",
  "21:00",
  "21:30",
] as const;

export const MAX_COVERS_PER_SLOT = 32;

export const TABLE_PREFERENCES = [
  "Main Dining Room",
  "Window Alcove",
  "Chef's Counter",
  "Private Garden Terrace",
  "Quiet Corner Booth",
] as const;

export const OCCASIONS = [
  "Standard Dining",
  "Anniversary",
  "Birthday Celebration",
  "Business Dinner",
  "Romantic Evening",
  "Family Gathering",
] as const;

export const DIETARY_LABEL_OPTIONS = [
  "Signature",
  "Vegetarian",
  "Vegan",
  "Gluten-Free",
  "Dairy-Free",
  "Seafood",
  "Spicy",
] as const;

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
] as const;

export const ORDER_STATUS_META: Record<
  (typeof ORDER_STATUSES)[number],
  { label: string; description: string; step: number }
> = {
  pending: {
    label: "Order Received",
    description: "Your order has arrived at DineDesk and awaits kitchen confirmation.",
    step: 1,
  },
  confirmed: {
    label: "Confirmed",
    description: "The kitchen has accepted your ticket and queued preparation.",
    step: 2,
  },
  preparing: {
    label: "In Preparation",
    description: "Our chefs are crafting each dish fresh to order.",
    step: 3,
  },
  ready: {
    label: "Ready for Service",
    description: "Your dishes are plated, inspected, and ready to enjoy.",
    step: 4,
  },
  completed: {
    label: "Completed",
    description: "Served and completed. Thank you for dining with us.",
    step: 5,
  },
  cancelled: {
    label: "Cancelled",
    description: "This order has been cancelled.",
    step: 0,
  },
};

export const TAX_RATE = 0.085; // 8.5%
export const DELIVERY_FEE_CENTS = 600; // $6.00

export function formatCurrency(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatTime12h(time24: string): string {
  const [hStr, mStr] = time24.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return time24;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
