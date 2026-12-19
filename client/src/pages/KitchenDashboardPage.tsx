import { useEffect, useState, useCallback } from "react";
import { ChefHat, Clock, RefreshCw, Flame, CheckCircle2, BellRing } from "lucide-react";
import { formatCurrency } from "@shared/constants";
import { apiRequest, type ApiOrder } from "@/lib/api";
import { useToast } from "@/context/ToastContext";

function elapsedMinutes(iso: string): string {
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diff < 60) return `${diff}m ago`;
  const h = Math.floor(diff / 60);
  return `${h}h ${diff % 60}m ago`;
}

export function KitchenDashboardPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [showCompleted, setShowCompleted] = useState(true);

  const loadQueue = useCallback(async () => {
    try {
      const data = await apiRequest<{ orders: ApiOrder[] }>("/api/kitchen/orders");
      setOrders(data.orders);
    } catch (err) {
      showToast((err as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadQueue();
    const timer = window.setInterval(loadQueue, 10000);
    return () => window.clearInterval(timer);
  }, [loadQueue]);

  const updateStatus = async (orderId: number, status: ApiOrder["status"]) => {
    setUpdatingId(orderId);
    try {
      await apiRequest(`/api/kitchen/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      showToast(`Ticket updated to ${status.toUpperCase()}.`);
      await loadQueue();
    } catch (err) {
      showToast((err as Error).message, "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const incoming = orders.filter((o) => o.status === "pending" || o.status === "confirmed");
  const preparing = orders.filter((o) => o.status === "preparing");
  const ready = orders.filter((o) => o.status === "ready");
  const completed = orders.filter((o) => o.status === "completed");

  const renderTicket = (
    order: ApiOrder,
    accentClass: string,
    actionLabel: string,
    nextStatus: ApiOrder["status"]
  ) => (
    <article
      key={order.id}
      className={`rounded-sm border bg-[#F8F6F0] p-5 text-[#242722] shadow-sm ${accentClass}`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-[#EAE4D8] pb-3">
        <div>
          <p className="font-display text-2xl font-semibold text-[#173D32]">
            {order.orderNumber}
          </p>
          <p className="text-xs font-medium text-[#5E6258]">
            {order.customerName} ·{" "}
            <span className="uppercase text-[#967C48]">
              {order.orderType === "dine_in"
                ? `Table ${order.tableNumber || "—"}`
                : order.orderType}
            </span>
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-sm bg-[#EAE4D8] px-2 py-1 text-[11px] font-medium text-[#173D32]">
          <Clock className="h-3 w-3 text-[#B89B62]" />
          {elapsedMinutes(order.createdAt)}
        </span>
      </div>

      <ul className="my-4 space-y-2 text-sm">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-start gap-2">
            <span className="inline-flex h-5 min-w-[22px] items-center justify-center rounded-sm bg-[#173D32] px-1 text-[11px] font-bold text-[#B89B62]">
              {item.quantity}
            </span>
            <div className="flex-1">
              <p className="font-medium text-[#173D32]">{item.itemName}</p>
              {item.specialNotes && (
                <p className="text-xs italic text-[#7A3535]">Note: {item.specialNotes}</p>
              )}
            </div>
          </li>
        ))}
      </ul>

      {order.specialInstructions && (
        <div className="mb-4 rounded-sm border border-[#B89B62]/40 bg-[#B89B62]/15 px-3 py-2 text-xs text-[#242722]">
          <strong>Kitchen Note:</strong> {order.specialInstructions}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-[#EAE4D8] pt-3">
        <span className="text-xs font-medium text-[#5E6258]">
          {formatCurrency(order.totalCents)}
        </span>
        {order.status !== "completed" && (
          <button
            onClick={() => updateStatus(order.id, nextStatus)}
            disabled={updatingId === order.id}
            className="rounded-sm bg-[#173D32] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F8F6F0] transition hover:bg-[#102A22] disabled:opacity-50"
          >
            {updatingId === order.id ? "Updating..." : actionLabel}
          </button>
        )}
      </div>
    </article>
  );

  return (
    <div className="min-h-screen bg-[#102A22] text-[#F8F6F0]">
      {/* KDS Header */}
      <div className="border-b border-[#B89B62]/25 bg-[#173D32]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-sm border border-[#B89B62]/50 bg-[#102A22]">
              <ChefHat className="h-6 w-6 text-[#B89B62]" />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B89B62]">
                Live Kitchen Display System
              </p>
              <h1 className="font-display text-3xl font-medium">The Pass</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="rounded-sm border border-[#B89B62]/40 bg-[#102A22]/60 px-3 py-2">
              Incoming: <strong className="text-[#B89B62]">{incoming.length}</strong>
            </span>
            <span className="rounded-sm border border-[#B89B62]/40 bg-[#102A22]/60 px-3 py-2">
              Preparing: <strong className="text-[#B89B62]">{preparing.length}</strong>
            </span>
            <span className="rounded-sm border border-[#B89B62]/40 bg-[#102A22]/60 px-3 py-2">
              Ready: <strong className="text-[#B89B62]">{ready.length}</strong>
            </span>
            <button
              onClick={() => setShowCompleted((s) => !s)}
              className="rounded-sm border border-[#F8F6F0]/25 px-3 py-2 uppercase tracking-[0.12em] hover:border-[#B89B62]"
            >
              {showCompleted ? "Hide Completed" : "Show Completed"}
            </button>
            <button
              onClick={loadQueue}
              className="inline-flex items-center gap-1.5 rounded-sm bg-[#B89B62] px-4 py-2 font-semibold uppercase tracking-[0.12em] text-[#102A22] hover:bg-[#CBB383]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8">
        {loading ? (
          <p className="py-20 text-center text-sm text-[#F8F6F0]/70">
            Loading live kitchen queue...
          </p>
        ) : (
          <div className={`grid gap-6 ${showCompleted ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            {/* Incoming */}
            <section className="space-y-4">
              <h2 className="flex items-center gap-2 border-b border-[#B89B62]/40 pb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#B89B62]">
                <BellRing className="h-4 w-4" />
                Incoming ({incoming.length})
              </h2>
              {incoming.length === 0 ? (
                <p className="rounded-sm border border-dashed border-[#F8F6F0]/15 py-10 text-center text-xs text-[#F8F6F0]/45">
                  No new tickets
                </p>
              ) : (
                incoming.map((o) =>
                  renderTicket(o, "border-[#B89B62]", "Start Preparing", "preparing")
                )
              )}
            </section>

            {/* Preparing */}
            <section className="space-y-4">
              <h2 className="flex items-center gap-2 border-b border-[#C78D4E]/60 pb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#E4B07A]">
                <Flame className="h-4 w-4" />
                In Preparation ({preparing.length})
              </h2>
              {preparing.length === 0 ? (
                <p className="rounded-sm border border-dashed border-[#F8F6F0]/15 py-10 text-center text-xs text-[#F8F6F0]/45">
                  Station clear
                </p>
              ) : (
                preparing.map((o) =>
                  renderTicket(o, "border-[#C78D4E]", "Mark Ready", "ready")
                )
              )}
            </section>

            {/* Ready */}
            <section className="space-y-4">
              <h2 className="flex items-center gap-2 border-b border-[#4AA888]/60 pb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#7DD4B4]">
                <CheckCircle2 className="h-4 w-4" />
                Ready for Service ({ready.length})
              </h2>
              {ready.length === 0 ? (
                <p className="rounded-sm border border-dashed border-[#F8F6F0]/15 py-10 text-center text-xs text-[#F8F6F0]/45">
                  No orders waiting at pass
                </p>
              ) : (
                ready.map((o) =>
                  renderTicket(o, "border-[#1E6B52]", "Complete Order", "completed")
                )
              )}
            </section>

            {/* Completed */}
            {showCompleted && (
              <section className="space-y-4">
                <h2 className="flex items-center gap-2 border-b border-[#F8F6F0]/25 pb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#F8F6F0]/65">
                  Completed ({completed.length})
                </h2>
                <div className="space-y-4 opacity-80">
                  {completed.slice(0, 6).map((o) =>
                    renderTicket(o, "border-[#D9D0BE]", "", "completed")
                  )}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
