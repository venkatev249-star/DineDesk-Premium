export interface ApiUser {
  id: number;
  name: string;
  email: string;
  role: "customer" | "admin" | "kitchen";
  phone: string;
  dietaryPreferences: string;
  address: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  sortOrder: number;
  itemCount?: number;
}

export interface ApiDish {
  id: number;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  name: string;
  slug: string;
  description: string;
  longDescription: string;
  priceCents: number;
  imageUrl: string;
  dietaryLabels: string[];
  isFeatured: boolean;
  isChefPick: boolean;
  isAvailable: boolean;
  prepTimeMinutes: number;
  calories: number | null;
  allergens: string;
  sortOrder: number;
}

export interface ApiCartItem {
  id: number;
  foodItemId: number;
  quantity: number;
  specialNotes: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  imageUrl: string;
  dietaryLabels: string[];
  isAvailable: boolean;
  prepTimeMinutes: number;
  lineTotalCents: number;
}

export interface ApiCart {
  items: ApiCartItem[];
  itemCount: number;
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
}

export interface ApiOrderItem {
  id: number;
  orderId: number;
  foodItemId: number | null;
  itemName: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  specialNotes: string;
  imageUrl: string;
}

export interface ApiPaymentRecord {
  id: number;
  orderId: number;
  paymentMethod: "demo_card" | "pay_at_table" | "apple_pay_demo" | "cash_on_pickup";
  status: "demo_paid" | "pending" | "refunded";
  amountCents: number;
  currency: string;
  referenceCode: string;
  isDemo: boolean;
  createdAt: string;
}

export interface ApiOrder {
  id: number;
  orderNumber: string;
  userId: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  orderType: "dine_in" | "takeaway" | "delivery";
  tableNumber: string;
  deliveryAddress: string;
  specialInstructions: string;
  status: "pending" | "confirmed" | "preparing" | "ready" | "completed" | "cancelled";
  subtotalCents: number;
  taxCents: number;
  serviceFeeCents: number;
  totalCents: number;
  createdAt: string;
  updatedAt: string;
  items: ApiOrderItem[];
  payment: ApiPaymentRecord | null;
}

export interface ApiReservation {
  id: number;
  confirmationCode: string;
  userId: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  reservationDate: string;
  reservationTime: string;
  guestCount: number;
  tablePreference: string;
  occasion: string;
  specialRequests: string;
  status: "confirmed" | "seated" | "completed" | "cancelled";
  createdAt: string;
  updatedAt: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: HeadersInit = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers ?? {}),
  };

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: "include",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      (data as { error?: string })?.error ?? `Request failed (${res.status})`,
      res.status
    );
  }
  return data as T;
}
