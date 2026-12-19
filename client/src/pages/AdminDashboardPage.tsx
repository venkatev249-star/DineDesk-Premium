import { useEffect, useState, useCallback, type FormEvent } from "react";
import {
  BarChart3,
  UtensilsCrossed,
  ShoppingBag,
  CalendarDays,
  Users,
  FileDown,
  Plus,
  Pencil,
  Trash2,
  X,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  DIETARY_LABEL_OPTIONS,
  formatCurrency,
  formatTime12h,
  ORDER_STATUSES,
} from "@shared/constants";
import {
  apiRequest,
  type ApiCategory,
  type ApiDish,
  type ApiOrder,
  type ApiReservation,
} from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { StatusBadge } from "@/components/StatusBadge";

type AdminTab = "overview" | "menu" | "orders" | "reservations" | "customers" | "reports";

interface AnalyticsPayload {
  kpis: {
    totalRevenueCents: number;
    totalOrders: number;
    activeOrders: number;
    completedOrders: number;
    avgOrderValueCents: number;
    totalCustomers: number;
    upcomingReservations: number;
    totalReservations: number;
    totalDishes: number;
    availableDishes: number;
  };
  dailyRevenue: Array<{ day: string; revenueCents: number; orderCount: number }>;
  categorySales: Array<{ category: string; revenueCents: number; unitsSold: number }>;
  topDishes: Array<{ itemName: string; unitsSold: number; revenueCents: number }>;
}

interface CustomerRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: string;
  dietaryPreferences: string;
  createdAt: string;
  orderCount: number;
  lifetimeSpendCents: number;
}

interface SalesReportRow {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  orderType: string;
  status: string;
  subtotalCents: number;
  taxCents: number;
  serviceFeeCents: number;
  totalCents: number;
  paymentMethod: string | null;
  paymentStatus: string | null;
}

const IMAGE_PRESETS = [
  "/images/dish-scallops.jpg",
  "/images/dish-sea-bass.jpg",
  "/images/dish-beef-wagyu.jpg",
  "/images/dish-lamb.jpg",
  "/images/dish-duck.jpg",
  "/images/dish-lobster-pasta.jpg",
  "/images/dish-risotto.jpg",
  "/images/dish-tart.jpg",
  "/images/dish-pavlova.jpg",
  "/images/drink-cocktail.jpg",
];

const EMPTY_FORM = {
  categoryId: 0,
  name: "",
  description: "",
  longDescription: "",
  priceDollars: "34.00",
  imageUrl: IMAGE_PRESETS[0],
  dietaryLabels: [] as string[],
  isFeatured: false,
  isChefPick: false,
  isAvailable: true,
  prepTimeMinutes: 20,
  calories: "",
  allergens: "",
};

export function AdminDashboardPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [dishes, setDishes] = useState<ApiDish[]>([]);
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [reservations, setReservations] = useState<ApiReservation[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [reportRows, setReportRows] = useState<SalesReportRow[]>([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");

  // Dish CRUD Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<ApiDish | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [savingDish, setSavingDish] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [an, cat, m, ord, res, cust, rep] = await Promise.all([
        apiRequest<AnalyticsPayload>("/api/admin/analytics"),
        apiRequest<{ categories: ApiCategory[] }>("/api/categories"),
        apiRequest<{ items: ApiDish[] }>("/api/menu?includeUnavailable=true"),
        apiRequest<{ orders: ApiOrder[] }>("/api/admin/orders"),
        apiRequest<{ reservations: ApiReservation[] }>("/api/admin/reservations"),
        apiRequest<{ customers: CustomerRow[] }>("/api/admin/customers"),
        apiRequest<{ rows: SalesReportRow[] }>("/api/admin/sales-report"),
      ]);
      setAnalytics(an);
      setCategories(cat.categories);
      setDishes(m.items);
      setOrders(ord.orders);
      setReservations(res.reservations);
      setCustomers(cust.customers);
      setReportRows(rep.rows);
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openNewDish = () => {
    setEditingDish(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id ?? 1,
    });
    setModalOpen(true);
  };

  const openEditDish = (dish: ApiDish) => {
    setEditingDish(dish);
    setForm({
      categoryId: dish.categoryId,
      name: dish.name,
      description: dish.description,
      longDescription: dish.longDescription,
      priceDollars: (dish.priceCents / 100).toFixed(2),
      imageUrl: dish.imageUrl,
      dietaryLabels: dish.dietaryLabels,
      isFeatured: dish.isFeatured,
      isChefPick: dish.isChefPick,
      isAvailable: dish.isAvailable,
      prepTimeMinutes: dish.prepTimeMinutes,
      calories: dish.calories !== null ? String(dish.calories) : "",
      allergens: dish.allergens,
    });
    setModalOpen(true);
  };

  const handleSaveDish = async (e: FormEvent) => {
    e.preventDefault();
    const priceCents = Math.round(Number(form.priceDollars) * 100);
    if (Number.isNaN(priceCents) || priceCents < 100) {
      showToast("Please enter a valid price ($1.00 or higher).", "error");
      return;
    }

    setSavingDish(true);
    try {
      const payload = {
        categoryId: Number(form.categoryId),
        name: form.name,
        description: form.description,
        longDescription: form.longDescription || form.description,
        priceCents,
        imageUrl: form.imageUrl,
        dietaryLabels: form.dietaryLabels,
        isFeatured: form.isFeatured,
        isChefPick: form.isChefPick,
        isAvailable: form.isAvailable,
        prepTimeMinutes: Number(form.prepTimeMinutes),
        calories: form.calories ? Number(form.calories) : null,
        allergens: form.allergens,
      };

      if (editingDish) {
        await apiRequest(`/api/admin/menu/${editingDish.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        showToast(`Updated "${form.name}".`);
      } else {
        await apiRequest("/api/admin/menu", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        showToast(`Added "${form.name}" to the menu.`);
      }
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      showToast((err as Error).message, "error");
    } finally {
      setSavingDish(false);
    }
  };

  const handleDeleteDish = async (dish: ApiDish) => {
    if (!window.confirm(`Delete "${dish.name}" from the menu?`)) return;
    try {
      await apiRequest(`/api/admin/menu/${dish.id}`, { method: "DELETE" });
      showToast(`Deleted "${dish.name}".`, "info");
      await loadAll();
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };

  const handleOrderStatus = async (orderId: number, status: string) => {
    try {
      await apiRequest(`/api/admin/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      showToast(`Order status updated to ${status}.`);
      await loadAll();
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };

  const handleResStatus = async (id: number, status: string) => {
    try {
      await apiRequest(`/api/admin/reservations/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      showToast(`Reservation marked ${status}.`);
      await loadAll();
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };

  const exportCsv = () => {
    const header = [
      "Order Number",
      "Date",
      "Customer",
      "Type",
      "Status",
      "Subtotal ($)",
      "Tax ($)",
      "Fee ($)",
      "Total ($)",
      "Payment Method",
      "Payment Status",
    ];
    const lines = reportRows.map((r) =>
      [
        r.orderNumber,
        new Date(r.createdAt).toISOString(),
        `"${r.customerName.replace(/"/g, '""')}"`,
        r.orderType,
        r.status,
        (r.subtotalCents / 100).toFixed(2),
        (r.taxCents / 100).toFixed(2),
        (r.serviceFeeCents / 100).toFixed(2),
        (r.totalCents / 100).toFixed(2),
        r.paymentMethod ?? "",
        r.paymentStatus ?? "",
      ].join(",")
    );
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dinedesk-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Sales report CSV exported.");
  };

  const filteredOrders =
    orderStatusFilter === "all"
      ? orders
      : orders.filter((o) => o.status === orderStatusFilter);

  const revenueChartData = (analytics?.dailyRevenue ?? []).map((d) => ({
    day: d.day.slice(5),
    revenue: Number((d.revenueCents / 100).toFixed(2)),
    orders: d.orderCount,
  }));

  const categoryChartData = (analytics?.categorySales ?? []).map((c) => ({
    category: c.category,
    revenue: Number((c.revenueCents / 100).toFixed(2)),
  }));

  const toggleDietary = (label: string) => {
    setForm((prev) => ({
      ...prev,
      dietaryLabels: prev.dietaryLabels.includes(label)
        ? prev.dietaryLabels.filter((x) => x !== label)
        : [...prev.dietaryLabels, label],
    }));
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
    { id: "overview", label: "Analytics", icon: BarChart3 },
    { id: "menu", label: "Menu Items", icon: UtensilsCrossed },
    { id: "orders", label: "Orders", icon: ShoppingBag },
    { id: "reservations", label: "Reservations", icon: CalendarDays },
    { id: "customers", label: "Customers", icon: Users },
    { id: "reports", label: "Sales Reports", icon: FileDown },
  ];

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#F8F6F0] lg:grid lg:grid-cols-12">
      {/* Sidebar */}
      <aside className="border-b border-[#B89B62]/20 bg-[#173D32] p-6 text-[#F8F6F0] lg:col-span-3 lg:border-b-0 lg:border-r xl:col-span-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B89B62]">
          Executive Console
        </p>
        <h1 className="mt-1 font-display text-3xl font-medium">DineDesk Admin</h1>

        <nav className="mt-7 flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex shrink-0 items-center gap-2.5 rounded-sm px-3.5 py-2.5 text-left text-xs font-semibold uppercase tracking-[0.14em] transition ${
                tab === id
                  ? "bg-[#B89B62] text-[#102A22]"
                  : "text-[#F8F6F0]/75 hover:bg-[#102A22]/60 hover:text-[#F8F6F0]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>

        <button
          onClick={loadAll}
          className="mt-8 hidden w-full items-center justify-center gap-2 rounded-sm border border-[#F8F6F0]/25 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F8F6F0]/80 hover:border-[#B89B62] lg:flex"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Data
        </button>
      </aside>

      {/* Main Content */}
      <section className="p-5 sm:p-8 lg:col-span-9 xl:col-span-10">
        {tab === "overview" && analytics && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EAE4D8] pb-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#967C48]">
                  Performance Snapshot
                </p>
                <h2 className="mt-1 font-display text-4xl font-semibold text-[#173D32]">
                  Revenue &amp; Operations
                </h2>
              </div>
              <button
                onClick={exportCsv}
                className="inline-flex items-center gap-2 rounded-sm border border-[#173D32] px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#173D32] hover:bg-[#173D32] hover:text-[#F8F6F0]"
              >
                <FileDown className="h-4 w-4" />
                Export CSV
              </button>
            </div>

            {/* KPI Grid */}
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {[
                {
                  label: "Total Revenue",
                  value: formatCurrency(analytics.kpis.totalRevenueCents),
                  sub: `Avg order: ${formatCurrency(analytics.kpis.avgOrderValueCents)}`,
                },
                {
                  label: "Total Orders",
                  value: String(analytics.kpis.totalOrders),
                  sub: `${analytics.kpis.activeOrders} active in kitchen`,
                },
                {
                  label: "Guests Registered",
                  value: String(analytics.kpis.totalCustomers),
                  sub: `${analytics.kpis.upcomingReservations} upcoming tables`,
                },
                {
                  label: "Active Menu Dishes",
                  value: `${analytics.kpis.availableDishes} / ${analytics.kpis.totalDishes}`,
                  sub: "Live across categories",
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-sm border border-[#EAE4D8] bg-white/80 p-6"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#967C48]">
                    {card.label}
                  </p>
                  <p className="mt-2 font-display text-4xl font-semibold text-[#173D32]">
                    {card.value}
                  </p>
                  <p className="mt-1 text-xs text-[#5E6258]">{card.sub}</p>
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className="grid gap-7 xl:grid-cols-2">
              <div className="rounded-sm border border-[#EAE4D8] bg-white/80 p-6">
                <h3 className="font-display text-2xl font-semibold text-[#173D32]">
                  Revenue Trend
                </h3>
                <div className="mt-5 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EAE4D8" />
                      <XAxis dataKey="day" stroke="#5E6258" fontSize={12} />
                      <YAxis stroke="#5E6258" fontSize={12} tickFormatter={(v) => `$${v}`} />
                      <Tooltip
                        formatter={(value: number) => [`$${value.toFixed(2)}`, "Revenue"]}
                        contentStyle={{
                          backgroundColor: "#173D32",
                          border: "1px solid #B89B62",
                          color: "#F8F6F0",
                        }}
                        labelStyle={{ color: "#B89B62", fontWeight: 600 }}
                        itemStyle={{ color: "#F8F6F0" }}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="#173D32"
                        strokeWidth={2}
                        fill="#B89B62"
                        fillOpacity={0.28}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-sm border border-[#EAE4D8] bg-white/80 p-6">
                <h3 className="font-display text-2xl font-semibold text-[#173D32]">
                  Sales by Category
                </h3>
                <div className="mt-5 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EAE4D8" />
                      <XAxis
                        dataKey="category"
                        stroke="#5E6258"
                        fontSize={10}
                        interval={0}
                        tickFormatter={(v: string) =>
                          v.length > 12 ? `${v.slice(0, 11)}…` : v
                        }
                      />
                      <YAxis stroke="#5E6258" fontSize={12} tickFormatter={(v) => `$${v}`} />
                      <Tooltip
                        formatter={(value: number) => [`$${value.toFixed(2)}`, "Sales"]}
                        contentStyle={{
                          backgroundColor: "#173D32",
                          border: "1px solid #B89B62",
                          color: "#F8F6F0",
                        }}
                        labelStyle={{ color: "#B89B62", fontWeight: 600 }}
                        itemStyle={{ color: "#F8F6F0" }}
                      />
                      <Bar dataKey="revenue" fill="#173D32" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Top Dishes */}
            <div className="rounded-sm border border-[#EAE4D8] bg-white/80 p-6">
              <h3 className="font-display text-2xl font-semibold text-[#173D32]">
                Top Performing Dishes
              </h3>
              <ul className="mt-4 divide-y divide-[#EAE4D8] text-sm">
                {analytics.topDishes.map((d) => (
                  <li key={d.itemName} className="flex items-center justify-between py-3">
                    <span className="font-medium text-[#173D32]">{d.itemName}</span>
                    <span className="text-[#5E6258]">
                      {d.unitsSold} sold ·{" "}
                      <strong className="text-[#173D32]">
                        {formatCurrency(d.revenueCents)}
                      </strong>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === "menu" && (
          <div>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EAE4D8] pb-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#967C48]">
                  Culinary Management
                </p>
                <h2 className="mt-1 font-display text-4xl font-semibold text-[#173D32]">
                  Food Items ({dishes.length})
                </h2>
              </div>
              <button
                onClick={openNewDish}
                className="inline-flex items-center gap-2 rounded-sm bg-[#173D32] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0] hover:bg-[#102A22]"
              >
                <Plus className="h-4 w-4 text-[#B89B62]" />
                Add New Dish
              </button>
            </div>

            <div className="mt-6 overflow-x-auto rounded-sm border border-[#EAE4D8] bg-white/80">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-[#EAE4D8] bg-[#EAE4D8]/45 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  <tr>
                    <th className="px-4 py-3.5">Dish</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Price</th>
                    <th className="px-4 py-3.5">Flags</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4D8]">
                  {dishes.map((dish) => (
                    <tr key={dish.id} className="hover:bg-[#F8F6F0]/60">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={dish.imageUrl}
                            alt={dish.name}
                            className="h-12 w-14 rounded-sm object-cover"
                          />
                          <div>
                            <p className="font-semibold text-[#173D32]">{dish.name}</p>
                            <p className="line-clamp-1 max-w-xs text-xs text-[#5E6258]">
                              {dish.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[#5E6258]">{dish.categoryName}</td>
                      <td className="px-4 py-3.5 font-semibold text-[#173D32]">
                        {formatCurrency(dish.priceCents)}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {dish.isFeatured && (
                          <span className="mr-1 rounded-sm bg-[#EAE4D8] px-2 py-0.5 text-[#173D32]">
                            Featured
                          </span>
                        )}
                        {dish.isChefPick && (
                          <span className="rounded-sm bg-[#B89B62]/20 px-2 py-0.5 text-[#7A612E]">
                            Chef Pick
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-sm px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                            dish.isAvailable
                              ? "bg-[#1E6B52]/15 text-[#14503C]"
                              : "bg-[#8b3a3a]/15 text-[#7A3535]"
                          }`}
                        >
                          {dish.isAvailable ? "Available" : "Hidden"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => openEditDish(dish)}
                            aria-label={`Edit ${dish.name}`}
                            className="rounded-sm border border-[#D9D0BE] p-2 text-[#173D32] hover:bg-[#EAE4D8]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteDish(dish)}
                            aria-label={`Delete ${dish.name}`}
                            className="rounded-sm border border-[#8b3a3a]/30 p-2 text-[#7A3535] hover:bg-[#8b3a3a]/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "orders" && (
          <div>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EAE4D8] pb-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#967C48]">
                  Order Ledger
                </p>
                <h2 className="mt-1 font-display text-4xl font-semibold text-[#173D32]">
                  Manage Orders ({filteredOrders.length})
                </h2>
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="rounded-sm border border-[#D9D0BE] bg-white px-3.5 py-2 text-xs font-medium text-[#242722]"
              >
                <option value="all">All Statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-6 overflow-x-auto rounded-sm border border-[#EAE4D8] bg-white/80">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-[#EAE4D8] bg-[#EAE4D8]/45 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  <tr>
                    <th className="px-4 py-3.5">Order</th>
                    <th className="px-4 py-3.5">Guest</th>
                    <th className="px-4 py-3.5">Type</th>
                    <th className="px-4 py-3.5">Items</th>
                    <th className="px-4 py-3.5">Total</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4D8]">
                  {filteredOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-4 py-3.5 font-semibold text-[#173D32]">
                        {o.orderNumber}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium">{o.customerName}</p>
                        <p className="text-xs text-[#5E6258]">{o.customerEmail}</p>
                      </td>
                      <td className="px-4 py-3.5 capitalize text-[#5E6258]">
                        {o.orderType.replace("_", " ")}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#5E6258]">
                        {o.items.map((i) => `${i.quantity}× ${i.itemName}`).join(", ")}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#173D32]">
                        {formatCurrency(o.totalCents)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={o.status}
                          onChange={(e) => handleOrderStatus(o.id, e.target.value)}
                          className="rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-2.5 py-1.5 text-xs"
                        >
                          {ORDER_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "reservations" && (
          <div>
            <div className="border-b border-[#EAE4D8] pb-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#967C48]">
                Floor &amp; Seating
              </p>
              <h2 className="mt-1 font-display text-4xl font-semibold text-[#173D32]">
                Reservations ({reservations.length})
              </h2>
            </div>

            <div className="mt-6 overflow-x-auto rounded-sm border border-[#EAE4D8] bg-white/80">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-[#EAE4D8] bg-[#EAE4D8]/45 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  <tr>
                    <th className="px-4 py-3.5">Code</th>
                    <th className="px-4 py-3.5">Guest</th>
                    <th className="px-4 py-3.5">Date &amp; Time</th>
                    <th className="px-4 py-3.5">Party</th>
                    <th className="px-4 py-3.5">Area</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4D8]">
                  {reservations.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3.5 font-semibold text-[#173D32]">
                        {r.confirmationCode}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium">{r.customerName}</p>
                        <p className="text-xs text-[#5E6258]">{r.customerPhone}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        {r.reservationDate} · {formatTime12h(r.reservationTime)}
                      </td>
                      <td className="px-4 py-3.5">{r.guestCount}</td>
                      <td className="px-4 py-3.5 text-[#5E6258]">{r.tablePreference}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={r.status}
                          onChange={(e) => handleResStatus(r.id, e.target.value)}
                          className="rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-2.5 py-1.5 text-xs"
                        >
                          <option value="confirmed">confirmed</option>
                          <option value="seated">seated</option>
                          <option value="completed">completed</option>
                          <option value="cancelled">cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "customers" && (
          <div>
            <div className="border-b border-[#EAE4D8] pb-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#967C48]">
                Guest Directory
              </p>
              <h2 className="mt-1 font-display text-4xl font-semibold text-[#173D32]">
                Accounts &amp; Statistics ({customers.length})
              </h2>
            </div>

            <div className="mt-6 overflow-x-auto rounded-sm border border-[#EAE4D8] bg-white/80">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-[#EAE4D8] bg-[#EAE4D8]/45 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  <tr>
                    <th className="px-4 py-3.5">Name</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Role</th>
                    <th className="px-4 py-3.5">Orders</th>
                    <th className="px-4 py-3.5">Lifetime Spend</th>
                    <th className="px-4 py-3.5">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4D8]">
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3.5 font-semibold text-[#173D32]">{c.name}</td>
                      <td className="px-4 py-3.5 text-[#5E6258]">{c.email}</td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-sm bg-[#EAE4D8] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#173D32]">
                          {c.role}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">{c.orderCount}</td>
                      <td className="px-4 py-3.5 font-semibold text-[#173D32]">
                        {formatCurrency(c.lifetimeSpendCents)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#5E6258]">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "reports" && (
          <div>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EAE4D8] pb-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#967C48]">
                  Financial Ledger
                </p>
                <h2 className="mt-1 font-display text-4xl font-semibold text-[#173D32]">
                  Sales Reports
                </h2>
              </div>
              <button
                onClick={exportCsv}
                className="inline-flex items-center gap-2 rounded-sm bg-[#173D32] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0] hover:bg-[#102A22]"
              >
                <FileDown className="h-4 w-4 text-[#B89B62]" />
                Download CSV Report
              </button>
            </div>

            <div className="mt-6 overflow-x-auto rounded-sm border border-[#EAE4D8] bg-white/80">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-[#EAE4D8] bg-[#EAE4D8]/45 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  <tr>
                    <th className="px-4 py-3.5">Order #</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Guest</th>
                    <th className="px-4 py-3.5">Subtotal</th>
                    <th className="px-4 py-3.5">Tax</th>
                    <th className="px-4 py-3.5">Total</th>
                    <th className="px-4 py-3.5">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4D8]">
                  {reportRows.map((r) => (
                    <tr key={r.orderNumber}>
                      <td className="px-4 py-3.5 font-semibold text-[#173D32]">
                        {r.orderNumber}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#5E6258]">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3.5">{r.customerName}</td>
                      <td className="px-4 py-3.5">{formatCurrency(r.subtotalCents)}</td>
                      <td className="px-4 py-3.5">{formatCurrency(r.taxCents)}</td>
                      <td className="px-4 py-3.5 font-semibold text-[#173D32]">
                        {formatCurrency(r.totalCents)}
                      </td>
                      <td className="px-4 py-3.5">
                        {r.paymentStatus ? <StatusBadge status={r.paymentStatus} /> : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Food Item Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#102A22]/65 backdrop-blur-sm"
            onClick={() => setModalOpen(false)}
          />
          <form
            onSubmit={handleSaveDish}
            className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-[#B89B62]/40 bg-[#F8F6F0] p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-[#EAE4D8] pb-4">
              <h3 className="font-display text-3xl font-semibold text-[#173D32]">
                {editingDish ? "Edit Dish" : "Add New Dish"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-sm p-1.5 hover:bg-[#EAE4D8]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  Dish Name
                </label>
                <input
                  required
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full rounded-sm border border-[#D9D0BE] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  Category
                </label>
                <select
                  value={form.categoryId}
                  onChange={(e) =>
                    setForm({ ...form, categoryId: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-sm border border-[#D9D0BE] bg-white px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  Price (USD $)
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="1"
                  value={form.priceDollars}
                  onChange={(e) => setForm({ ...form, priceDollars: e.target.value })}
                  className="mt-1 w-full rounded-sm border border-[#D9D0BE] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  Prep Time (mins)
                </label>
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={form.prepTimeMinutes}
                  onChange={(e) =>
                    setForm({ ...form, prepTimeMinutes: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-sm border border-[#D9D0BE] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  Image Path / URL
                </label>
                <select
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="mt-1 w-full rounded-sm border border-[#D9D0BE] bg-white px-3 py-2 text-sm"
                >
                  {IMAGE_PRESETS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  Short Description
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full rounded-sm border border-[#D9D0BE] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  Dietary Labels
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {DIETARY_LABEL_OPTIONS.map((label) => (
                    <button
                      type="button"
                      key={label}
                      onClick={() => toggleDietary(label)}
                      className={`rounded-sm border px-2.5 py-1 text-xs font-medium ${
                        form.dietaryLabels.includes(label)
                          ? "border-[#173D32] bg-[#173D32] text-[#F8F6F0]"
                          : "border-[#D9D0BE] bg-white text-[#5E6258]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  Allergens
                </label>
                <input
                  type="text"
                  value={form.allergens}
                  onChange={(e) => setForm({ ...form, allergens: e.target.value })}
                  placeholder="Dairy, Shellfish..."
                  className="mt-1 w-full rounded-sm border border-[#D9D0BE] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#173D32]">
                  Calories (optional)
                </label>
                <input
                  type="number"
                  value={form.calories}
                  onChange={(e) => setForm({ ...form, calories: e.target.value })}
                  className="mt-1 w-full rounded-sm border border-[#D9D0BE] bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="flex flex-wrap gap-5 sm:col-span-2">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.isAvailable}
                    onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
                    className="accent-[#173D32]"
                  />
                  Available on Menu
                </label>
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                    className="accent-[#173D32]"
                  />
                  Featured Dish
                </label>
                <label className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.isChefPick}
                    onChange={(e) => setForm({ ...form, isChefPick: e.target.checked })}
                    className="accent-[#173D32]"
                  />
                  Chef&apos;s Pick
                </label>
              </div>
            </div>

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-sm border border-[#D9D0BE] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingDish}
                className="rounded-sm bg-[#173D32] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#F8F6F0] hover:bg-[#102A22]"
              >
                {savingDish ? "Saving..." : editingDish ? "Save Changes" : "Create Dish"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
