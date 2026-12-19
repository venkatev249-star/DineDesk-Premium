import { useEffect, useState, useCallback, type FormEvent } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Search, Check, Clock, RefreshCw } from "lucide-react";
import { formatCurrency, ORDER_STATUS_META } from "@shared/constants";
import { apiRequest, type ApiOrder } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";

const STEPS = [
  { key: "pending", label: "Received" },
  { key: "confirmed", label: "Confirmed" },
  { key: "preparing", label: "Preparing" },
  { key: "ready", label: "Ready" },
  { key: "completed", label: "Completed" },
];

function OrderProgressBar({ status }: { status: ApiOrder["status"] }) {
  if (status === "cancelled") {
    return (
      <div className="rounded-sm border border-[#8b3a3a]/30 bg-[#8b3a3a]/10 px-4 py-3 text-xs font-medium text-[#7A3535]">
        This order has been cancelled.
      </div>
    );
  }
  const currentStep = ORDER_STATUS_META[status]?.step ?? 1;

  return (
    <div className="relative mt-6">
      <div className="grid grid-cols-5 gap-2">
        {STEPS.map((s, idx) => {
          const stepNum = idx + 1;
          const done = stepNum <= currentStep;
          return (
            <div key={s.key} className="flex flex-col items-center text-center">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold transition ${
                  done
                    ? "border-[#173D32] bg-[#173D32] text-[#B89B62]"
                    : "border-[#D9D0BE] bg-[#F8F6F0] text-[#5E6258]"
                }`}
              >
                {done ? <Check className="h-4 w-4" /> : stepNum}
              </div>
              <span
                className={`mt-2 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                  done ? "text-[#173D32]" : "text-[#5E6258]/70"
                }`}
              >
                {s.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function OrdersPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [lookupNumber, setLookupNumber] = useState(searchParams.get("track") ?? "");
  const [lookupEmail, setLookupEmail] = useState(searchParams.get("email") ?? "");
  const [tracked, setTracked] = useState<ApiOrder | null>(null);
  const [lookupError, setLookupError] = useState("");
  const [myOrders, setMyOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(false);

  const trackOrder = useCallback(async (num: string, email: string) => {
    if (!num.trim()) return;
    setLoading(true);
    setLookupError("");
    try {
      const qs = email.trim() ? `?email=${encodeURIComponent(email.trim())}` : "";
      const data = await apiRequest<{ order: ApiOrder }>(
        `/api/orders/track/${encodeURIComponent(num.trim())}${qs}`
      );
      setTracked(data.order);
    } catch (err) {
      setTracked(null);
      setLookupError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMyOrders = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiRequest<{ orders: ApiOrder[] }>("/api/orders/mine");
      setMyOrders(data.orders);
    } catch {
      setMyOrders([]);
    }
  }, [user]);

  useEffect(() => {
    const num = searchParams.get("track");
    const em = searchParams.get("email") ?? "";
    if (num) trackOrder(num, em);
  }, [searchParams, trackOrder]);

  useEffect(() => {
    loadMyOrders();
    if (!user) return;
    const interval = window.setInterval(loadMyOrders, 15000);
    return () => window.clearInterval(interval);
  }, [user, loadMyOrders]);

  const onLookupSubmit = (e: FormEvent) => {
    e.preventDefault();
    trackOrder(lookupNumber, lookupEmail);
  };

  return (
    <div className="min-h-screen bg-[#F8F6F0]">
      <section className="border-b border-[#EAE4D8] bg-[#173D32] py-16 text-center text-[#F8F6F0] lg:py-20">
        <div className="mx-auto max-w-2xl px-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B89B62]">
            Live Kitchen Updates
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium sm:text-5xl">
            Orders &amp; Live Tracking
          </h1>
          <p className="mt-4 text-sm text-[#F8F6F0]/75">
            Monitor preparation status in real time from receipt to service.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 lg:py-16">
        {/* Track by Number */}
        <div className="rounded-sm border border-[#EAE4D8] bg-white/75 p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-[#173D32]">
            Track an Order
          </h2>
          <form onSubmit={onLookupSubmit} className="mt-4 grid gap-3 sm:grid-cols-12">
            <input
              type="text"
              required
              value={lookupNumber}
              onChange={(e) => setLookupNumber(e.target.value)}
              placeholder="Order number (e.g., DD-2026-1041)"
              className="rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-4 py-2.5 text-sm outline-none focus:border-[#173D32] sm:col-span-5"
            />
            <input
              type="email"
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              placeholder="Order email (optional if signed in)"
              className="rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-4 py-2.5 text-sm outline-none focus:border-[#173D32] sm:col-span-4"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-sm bg-[#173D32] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0] transition hover:bg-[#102A22] sm:col-span-3"
            >
              <Search className="h-3.5 w-3.5 text-[#B89B62]" />
              {loading ? "Checking..." : "Track"}
            </button>
          </form>

          {lookupError && (
            <p className="mt-4 rounded-sm border border-[#8b3a3a]/30 bg-[#8b3a3a]/10 px-4 py-2.5 text-sm text-[#7A3535]">
              {lookupError}
            </p>
          )}

          {tracked && (
            <div className="mt-6 rounded-sm border border-[#B89B62]/40 bg-[#F8F6F0] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display text-2xl font-semibold text-[#173D32]">
                    {tracked.orderNumber}
                  </p>
                  <p className="text-xs text-[#5E6258]">
                    {tracked.customerName} · {tracked.orderType.replace("_", " ")} ·{" "}
                    {formatCurrency(tracked.totalCents)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={tracked.status} />
                  <button
                    onClick={() => trackOrder(tracked.orderNumber, lookupEmail)}
                    title="Refresh status"
                    className="rounded-sm border border-[#D9D0BE] p-1.5 text-[#173D32] hover:bg-[#EAE4D8]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <OrderProgressBar status={tracked.status} />
              <p className="mt-4 text-xs italic text-[#5E6258]">
                {ORDER_STATUS_META[tracked.status]?.description}
              </p>

              <ul className="mt-5 divide-y divide-[#EAE4D8] border-t border-[#EAE4D8] text-sm">
                {tracked.items.map((item) => (
                  <li key={item.id} className="flex justify-between py-2.5">
                    <span>
                      {item.quantity} × {item.itemName}
                    </span>
                    <span className="font-medium text-[#173D32]">
                      {formatCurrency(item.lineTotalCents)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Logged-in History */}
        <div className="mt-12">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-3xl font-semibold text-[#173D32]">
              Your Order History
            </h2>
            {!user && (
              <Link
                to="/login"
                className="text-xs font-semibold uppercase tracking-[0.15em] text-[#173D32] underline"
              >
                Sign in to view history
              </Link>
            )}
          </div>

          {user && myOrders.length === 0 && (
            <div className="mt-5 rounded-sm border border-[#EAE4D8] bg-white/50 p-10 text-center text-sm text-[#5E6258]">
              You haven&apos;t placed an order yet.{" "}
              <Link to="/menu" className="font-semibold text-[#173D32] underline">
                Explore the menu
              </Link>
            </div>
          )}

          {user && myOrders.length > 0 && (
            <div className="mt-5 space-y-5">
              {myOrders.map((order) => (
                <article
                  key={order.id}
                  className="rounded-sm border border-[#EAE4D8] bg-white/75 p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-[#173D32]">
                        {order.orderNumber}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#5E6258]">
                        <Clock className="h-3.5 w-3.5 text-[#B89B62]" />
                        {new Date(order.createdAt).toLocaleString()} ·{" "}
                        <span className="capitalize">{order.orderType.replace("_", " ")}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={order.status} />
                      <span className="font-display text-xl font-semibold text-[#173D32]">
                        {formatCurrency(order.totalCents)}
                      </span>
                    </div>
                  </div>
                  <OrderProgressBar status={order.status} />
                  <ul className="mt-5 divide-y divide-[#EAE4D8] border-t border-[#EAE4D8] text-sm">
                    {order.items.map((item) => (
                      <li key={item.id} className="flex justify-between py-2">
                        <span className="text-[#242722]">
                          {item.quantity} × {item.itemName}
                        </span>
                        <span className="text-[#5E6258]">
                          {formatCurrency(item.lineTotalCents)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
