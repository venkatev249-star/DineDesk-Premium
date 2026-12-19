import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";

process.env.NODE_ENV = "test";
process.env.PGLITE_DATA_DIR = "memory://";
process.env.SEED_DEMO_DATA = "true";
process.env.SESSION_SECRET = "test-session-secret-0123456789abcdef";

const { initDatabase, closeDatabase } = await import("../db.js");
const { seedDatabase } = await import("../seed.js");
const { createApp } = await import("../index.js");

class CookieClient {
  private cookies = new Map<string, string>();
  constructor(private baseUrl: string) {}

  async req(method: string, path: string, body?: unknown) {
    const headers: Record<string, string> = {};
    if (this.cookies.size > 0) {
      headers["Cookie"] = Array.from(this.cookies.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join("; ");
    }
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const res = await fetch(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const setCookies =
      typeof (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie ===
      "function"
        ? (res.headers as unknown as { getSetCookie: () => string[] }).getSetCookie()
        : [];
    for (const sc of setCookies) {
      const [pair] = sc.split(";");
      const eqIdx = pair.indexOf("=");
      if (eqIdx > 0) {
        const k = pair.slice(0, eqIdx).trim();
        const v = pair.slice(eqIdx + 1).trim();
        if (v) this.cookies.set(k, v);
        else this.cookies.delete(k);
      }
    }

    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }
}

async function runTests() {
  await initDatabase();
  await seedDatabase();
  const app = createApp();

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  const passed: string[] = [];
  const check = (name: string) => passed.push(name);

  try {
    const anon = new CookieClient(baseUrl);
    const customer = new CookieClient(baseUrl);
    const kitchen = new CookieClient(baseUrl);
    const admin = new CookieClient(baseUrl);

    // 1. Health check
    const health = await anon.req("GET", "/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.data.database, "connected");
    check("Health endpoint & PostgreSQL connectivity");

    // 2. Menu & search & dietary filtering
    const cats = await anon.req("GET", "/api/categories");
    assert.equal(cats.status, 200);
    assert.equal(cats.data.categories.length, 6);

    const allMenu = await anon.req("GET", "/api/menu");
    assert.equal(allMenu.status, 200);
    assert.equal(allMenu.data.items.length, 18);

    const search = await anon.req("GET", "/api/menu?search=scallops");
    assert.equal(search.status, 200);
    assert.equal(search.data.items.length, 1);

    const gf = await anon.req("GET", "/api/menu?dietary=Gluten-Free");
    assert.equal(gf.status, 200);
    assert.ok(gf.data.items.length >= 5);
    check("Categories, menu listing, search & dietary filter");

    // 3. Guest cart → merge on register
    const firstDish = allMenu.data.items[0];
    const addGuest = await customer.req("POST", "/api/cart/items", {
      foodItemId: firstDish.id,
      quantity: 2,
    });
    assert.equal(addGuest.status, 201);
    assert.equal(addGuest.data.itemCount, 2);

    const reg = await customer.req("POST", "/api/auth/register", {
      name: "Test Guest",
      email: "testguest@example.com",
      password: "Password123",
      phone: "+1 555 010 9999",
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.role, "customer");

    const mergedCart = await customer.req("GET", "/api/cart");
    assert.equal(mergedCart.data.itemCount, 2);
    check("Guest bag persistence & auto-merge on registration");

    // 4. Duplicate registration blocked
    const dupReg = await anon.req("POST", "/api/auth/register", {
      name: "Dup Guest",
      email: "testguest@example.com",
      password: "Password123",
    });
    assert.equal(dupReg.status, 409);
    check("Duplicate account registration rejected (409)");

    // 5. Checkout order creation + cart clear
    const orderRes = await customer.req("POST", "/api/orders", {
      customerName: "Test Guest",
      customerEmail: "testguest@example.com",
      customerPhone: "+1 555 010 9999",
      orderType: "delivery",
      deliveryAddress: "123 Luxury Ave, New York, NY 10013",
      paymentMethod: "demo_card",
    });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.data.order.status, "pending");
    assert.equal(orderRes.data.order.payment.isDemo, true);
    assert.equal(orderRes.data.order.serviceFeeCents, 600);

    const emptiedCart = await customer.req("GET", "/api/cart");
    assert.equal(emptiedCart.data.itemCount, 0);
    check("Checkout transaction, demo payment record & cart clearing");

    // 6. Order tracking auth guard
    const orderNum = orderRes.data.order.orderNumber;
    const wrongTrack = await anon.req("GET", `/api/orders/track/${orderNum}?email=wrong@x.com`);
    assert.equal(wrongTrack.status, 403);
    const validTrack = await customer.req("GET", `/api/orders/track/${orderNum}`);
    assert.equal(validTrack.status, 200);
    check("Order tracking ownership & email verification");

    // 7. Reservations: past rejected, valid booked, duplicate rejected
    const future = new Date();
    future.setDate(future.getDate() + 5);
    const futureIso = future.toISOString().slice(0, 10);

    const pastRes = await customer.req("POST", "/api/reservations", {
      customerName: "Test Guest",
      customerEmail: "testguest@example.com",
      customerPhone: "+1 555 010 9999",
      reservationDate: "2020-01-01",
      reservationTime: "19:00",
      guestCount: 2,
    });
    assert.equal(pastRes.status, 400);

    const okRes = await customer.req("POST", "/api/reservations", {
      customerName: "Test Guest",
      customerEmail: "testguest@example.com",
      customerPhone: "+1 555 010 9999",
      reservationDate: futureIso,
      reservationTime: "19:00",
      guestCount: 2,
    });
    assert.equal(okRes.status, 201);

    const dupRes = await customer.req("POST", "/api/reservations", {
      customerName: "Test Guest",
      customerEmail: "testguest@example.com",
      customerPhone: "+1 555 010 9999",
      reservationDate: futureIso,
      reservationTime: "19:00",
      guestCount: 4,
    });
    assert.equal(dupRes.status, 409);
    check("Reservation validation (past rejected, duplicate rejected)");

    // 8. Role-based access control (RBAC)
    const custAdmin = await customer.req("GET", "/api/admin/analytics");
    assert.equal(custAdmin.status, 403);
    const custKitchen = await customer.req("GET", "/api/kitchen/orders");
    assert.equal(custKitchen.status, 403);

    const kLogin = await kitchen.req("POST", "/api/auth/login", {
      email: "kitchen@dinedesk.com",
      password: "KitchenPass!2026",
    });
    assert.equal(kLogin.status, 200);
    const kAdminBlock = await kitchen.req("GET", "/api/admin/analytics");
    assert.equal(kAdminBlock.status, 403);
    const kQueue = await kitchen.req("GET", "/api/kitchen/orders");
    assert.equal(kQueue.status, 200);

    const kUpdate = await kitchen.req(
      "PATCH",
      `/api/kitchen/orders/${orderRes.data.order.id}/status`,
      { status: "preparing" }
    );
    assert.equal(kUpdate.status, 200);
    assert.equal(kUpdate.data.order.status, "preparing");
    check("RBAC enforcement & Kitchen live ticket progression");

    // 9. Admin analytics + full menu CRUD
    const aLogin = await admin.req("POST", "/api/auth/login", {
      email: "admin@dinedesk.com",
      password: "AdminPass!2026",
    });
    assert.equal(aLogin.status, 200);

    const analytics = await admin.req("GET", "/api/admin/analytics");
    assert.equal(analytics.status, 200);
    assert.ok(analytics.data.kpis.totalRevenueCents > 0);

    const createDish = await admin.req("POST", "/api/admin/menu", {
      categoryId: cats.data.categories[0].id,
      name: "Truffle Brioche Bites",
      description: "Toasted brioche layered with whipped truffle butter and chives.",
      priceCents: 1900,
      imageUrl: "/images/dish-scallops.jpg",
      dietaryLabels: ["Vegetarian"],
      isFeatured: true,
    });
    assert.equal(createDish.status, 201);
    const createdId = createDish.data.item.id;

    const editDish = await admin.req("PATCH", `/api/admin/menu/${createdId}`, {
      priceCents: 2100,
    });
    assert.equal(editDish.status, 200);
    assert.equal(editDish.data.item.priceCents, 2100);

    const delDish = await admin.req("DELETE", `/api/admin/menu/${createdId}`);
    assert.equal(delDish.status, 200);
    check("Admin analytics & food menu CRUD (create, edit, delete)");

    // 10. Contact inquiry
    const inquiry = await anon.req("POST", "/api/contact", {
      name: "Elena Vance",
      email: "elena@example.com",
      subject: "Private Dining Event",
      message: "We would love to host an intimate dinner for 14 guests next month.",
    });
    assert.equal(inquiry.status, 201);
    check("Contact inquiry submission");

    console.log("\n✅ All DineDesk API smoke tests passed:");
    for (const p of passed) console.log(`   • ${p}`);
  } finally {
    server.close();
    await closeDatabase();
  }
}

runTests().catch((err) => {
  console.error("\n❌ API Smoke Test Failed:", err);
  process.exit(1);
});
