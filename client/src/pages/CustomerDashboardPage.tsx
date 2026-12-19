import { useEffect, useState, useCallback, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { User, ShoppingBag, CalendarDays, Settings, ArrowRight } from "lucide-react";
import { formatCurrency, formatTime12h } from "@shared/constants";
import { apiRequest, type ApiOrder, type ApiReservation, type ApiUser } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { StatusBadge } from "@/components/StatusBadge";

type Tab = "overview" | "orders" | "reservations" | "settings";

export function CustomerDashboardPage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<Tab>("overview");
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [reservations, setReservations] = useState<ApiReservation[]>([]);

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [address, setAddress] = useState(user?.address ?? "");
  const [dietaryPreferences, setDietaryPreferences] = useState(user?.dietaryPreferences ?? "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [ord, res] = await Promise.all([
        apiRequest<{ orders: ApiOrder[] }>("/api/orders/mine"),
        apiRequest<{ reservations: ApiReservation[] }>("/api/reservations/mine"),
      ]);
      setOrders(ord.orders);
      setReservations(res.reservations);
    } catch {
      // handled silently
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const data = await apiRequest<{ user: ApiUser }>("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({ name, phone, address, dietaryPreferences }),
      });
      setUser(data.user);
      showToast("Profile preferences saved.");
    } catch (err) {
      showToast((err as Error).message, "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      await apiRequest("/api/auth/password", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      showToast("Password updated successfully.");
    } catch (err) {
      showToast((err as Error).message, "error");
    } finally {
      setSavingPass(false);
    }
  };

  const handleCancelReservation = async (id: number) => {
    try {
      await apiRequest(`/api/reservations/${id}/cancel`, { method: "PATCH" });
      showToast("Reservation cancelled.", "info");
      loadData();
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };

  const activeOrders = orders.filter(
    (o) => o.status !== "completed" && o.status !== "cancelled"
  );
  const upcomingRes = reservations.filter((r) => r.status === "confirmed" || r.status === "seated");

  return (
    <div className="min-h-screen bg-[#F8F6F0] py-12 lg:py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#EAE4D8] pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#967C48]">
              Guest Sanctuary
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold text-[#173D32] sm:text-5xl">
              Welcome, {user?.name}
            </h1>
            <p className="mt-1 text-sm text-[#5E6258]">{user?.email}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/menu"
              className="rounded-sm bg-[#173D32] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0] transition hover:bg-[#102A22]"
            >
              Order Now
            </Link>
            <Link
              to="/reservations"
              className="rounded-sm border border-[#173D32] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#173D32] transition hover:bg-[#EAE4D8]"
            >
              Book Table
            </Link>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-8 flex flex-wrap gap-2 border-b border-[#EAE4D8]">
          {[
            { id: "overview" as const, label: "Overview", icon: User },
            { id: "orders" as const, label: `Orders (${orders.length})`, icon: ShoppingBag },
            {
              id: "reservations" as const,
              label: `Reservations (${reservations.length})`,
              icon: CalendarDays,
            },
            { id: "settings" as const, label: "Account Settings", icon: Settings },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition ${
                tab === id
                  ? "border-[#173D32] text-[#173D32]"
                  : "border-transparent text-[#5E6258] hover:text-[#173D32]"
              }`}
            >
              <Icon className="h-4 w-4 text-[#B89B62]" />
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="mt-8">
          {tab === "overview" && (
            <div className="space-y-8">
              <div className="grid gap-5 sm:grid-cols-3">
                <div className="rounded-sm border border-[#EAE4D8] bg-white/75 p-6">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#967C48]">
                    Total Orders
                  </p>
                  <p className="mt-2 font-display text-4xl font-semibold text-[#173D32]">
                    {orders.length}
                  </p>
                  <p className="mt-1 text-xs text-[#5E6258]">
                    {activeOrders.length} active right now
                  </p>
                </div>
                <div className="rounded-sm border border-[#EAE4D8] bg-white/75 p-6">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#967C48]">
                    Upcoming Tables
                  </p>
                  <p className="mt-2 font-display text-4xl font-semibold text-[#173D32]">
                    {upcomingRes.length}
                  </p>
                  <p className="mt-1 text-xs text-[#5E6258]">
                    Confirmed reservations
                  </p>
                </div>
                <div className="rounded-sm border border-[#EAE4D8] bg-white/75 p-6">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#967C48]">
                    Dining Preferences
                  </p>
                  <p className="mt-2 text-sm text-[#242722]">
                    {user?.dietaryPreferences || "None specified yet."}
                  </p>
                </div>
              </div>

              <div className="grid gap-8 lg:grid-cols-2">
                <div className="rounded-sm border border-[#EAE4D8] bg-white/75 p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-semibold text-[#173D32]">
                      Recent Orders
                    </h2>
                    <button
                      onClick={() => setTab("orders")}
                      className="text-xs font-semibold uppercase tracking-[0.14em] text-[#967C48] hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <p className="mt-4 text-sm text-[#5E6258]">No orders yet.</p>
                  ) : (
                    <ul className="mt-4 divide-y divide-[#EAE4D8]">
                      {orders.slice(0, 3).map((o) => (
                        <li key={o.id} className="flex items-center justify-between py-3.5">
                          <div>
                            <p className="text-sm font-semibold text-[#173D32]">
                              {o.orderNumber}
                            </p>
                            <p className="text-xs text-[#5E6258]">
                              {o.items.length} items · {formatCurrency(o.totalCents)}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <StatusBadge status={o.status} />
                            <Link
                              to={`/orders?track=${encodeURIComponent(o.orderNumber)}`}
                              className="text-[#173D32] hover:text-[#B89B62]"
                            >
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="rounded-sm border border-[#EAE4D8] bg-white/75 p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-semibold text-[#173D32]">
                      Upcoming Reservations
                    </h2>
                    <button
                      onClick={() => setTab("reservations")}
                      className="text-xs font-semibold uppercase tracking-[0.14em] text-[#967C48] hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  {reservations.length === 0 ? (
                    <p className="mt-4 text-sm text-[#5E6258]">No reservations yet.</p>
                  ) : (
                    <ul className="mt-4 divide-y divide-[#EAE4D8]">
                      {reservations.slice(0, 3).map((r) => (
                        <li key={r.id} className="flex items-center justify-between py-3.5">
                          <div>
                            <p className="text-sm font-semibold text-[#173D32]">
                              {r.reservationDate} · {formatTime12h(r.reservationTime)}
                            </p>
                            <p className="text-xs text-[#5E6258]">
                              {r.guestCount} guests · {r.tablePreference}
                            </p>
                          </div>
                          <StatusBadge status={r.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === "orders" && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <p className="rounded-sm border border-[#EAE4D8] bg-white/60 p-10 text-center text-sm text-[#5E6258]">
                  You haven&apos;t placed any orders yet.
                </p>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="rounded-sm border border-[#EAE4D8] bg-white/75 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-2xl font-semibold text-[#173D32]">
                          {o.orderNumber}
                        </h3>
                        <p className="text-xs text-[#5E6258]">
                          {new Date(o.createdAt).toLocaleString()} ·{" "}
                          <span className="capitalize">{o.orderType.replace("_", " ")}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={o.status} />
                        <span className="font-display text-xl font-semibold text-[#173D32]">
                          {formatCurrency(o.totalCents)}
                        </span>
                      </div>
                    </div>
                    <ul className="mt-4 divide-y divide-[#EAE4D8] border-t border-[#EAE4D8] text-sm">
                      {o.items.map((line) => (
                        <li key={line.id} className="flex justify-between py-2">
                          <span>
                            {line.quantity} × {line.itemName}
                          </span>
                          <span className="text-[#5E6258]">
                            {formatCurrency(line.lineTotalCents)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <Link
                      to={`/orders?track=${encodeURIComponent(o.orderNumber)}`}
                      className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#173D32] hover:text-[#B89B62]"
                    >
                      Open Live Tracker <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "reservations" && (
            <div className="overflow-x-auto rounded-sm border border-[#EAE4D8] bg-white/75">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-[#EAE4D8] bg-[#EAE4D8]/45 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                  <tr>
                    <th className="px-5 py-3.5">Code</th>
                    <th className="px-5 py-3.5">Date &amp; Time</th>
                    <th className="px-5 py-3.5">Party</th>
                    <th className="px-5 py-3.5">Seating</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAE4D8]">
                  {reservations.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-4 font-medium text-[#173D32]">
                        {r.confirmationCode}
                      </td>
                      <td className="px-5 py-4">
                        {r.reservationDate} · {formatTime12h(r.reservationTime)}
                      </td>
                      <td className="px-5 py-4">{r.guestCount} guests</td>
                      <td className="px-5 py-4 text-[#5E6258]">{r.tablePreference}</td>
                      <td className="px-5 py-4">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        {r.status === "confirmed" && (
                          <button
                            onClick={() => handleCancelReservation(r.id)}
                            className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7A3535] hover:underline"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {reservations.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-[#5E6258]">
                        No reservations found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === "settings" && (
            <div className="grid gap-8 lg:grid-cols-2">
              <form
                onSubmit={handleSaveProfile}
                className="rounded-sm border border-[#EAE4D8] bg-white/75 p-7"
              >
                <h2 className="font-display text-2xl font-semibold text-[#173D32]">
                  Profile &amp; Preferences
                </h2>
                <div className="mt-5 space-y-4">
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                      Phone
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                      Default Delivery Address
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                      Dietary Notes / Allergies
                    </label>
                    <textarea
                      rows={3}
                      value={dietaryPreferences}
                      onChange={(e) => setDietaryPreferences(e.target.value)}
                      className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="mt-6 rounded-sm bg-[#173D32] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0] hover:bg-[#102A22]"
                >
                  {savingProfile ? "Saving..." : "Save Profile"}
                </button>
              </form>

              <form
                onSubmit={handleChangePassword}
                className="rounded-sm border border-[#EAE4D8] bg-white/75 p-7"
              >
                <h2 className="font-display text-2xl font-semibold text-[#173D32]">
                  Security &amp; Password
                </h2>
                <div className="mt-5 space-y-4">
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                      Current Password
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                      New Password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 chars with a number"
                      className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingPass}
                  className="mt-6 rounded-sm border border-[#173D32] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#173D32] hover:bg-[#173D32] hover:text-[#F8F6F0]"
                >
                  {savingPass ? "Updating..." : "Update Password"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
