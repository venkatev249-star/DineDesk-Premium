import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ShieldCheck,
  Utensils,
  ShoppingBag,
  Truck,
  ArrowRight,
  Info,
} from "lucide-react";
import { DELIVERY_FEE_CENTS, formatCurrency } from "@shared/constants";
import { apiRequest, type ApiOrder } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";

type OrderType = "takeaway" | "dine_in" | "delivery";
type PayMethod = "demo_card" | "apple_pay_demo" | "pay_at_table" | "cash_on_pickup";

export function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const { showToast } = useToast();

  const [orderType, setOrderType] = useState<OrderType>("takeaway");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PayMethod>("demo_card");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<ApiOrder | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName((p) => p || user.name);
      setCustomerEmail((p) => p || user.email);
      setCustomerPhone((p) => p || user.phone || "");
      setDeliveryAddress((p) => p || user.address || "");
    }
  }, [user]);

  const serviceFee = orderType === "delivery" ? DELIVERY_FEE_CENTS : 0;
  const grandTotal = cart.subtotalCents + cart.taxCents + serviceFee;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await apiRequest<{ order: ApiOrder }>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          orderType,
          tableNumber,
          deliveryAddress,
          specialInstructions,
          paymentMethod,
        }),
      });
      setConfirmedOrder(data.order);
      await refreshCart();
      showToast(`Order ${data.order.orderNumber} placed successfully!`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="min-h-screen bg-[#F8F6F0] py-16 lg:py-24">
        <div className="mx-auto max-w-2xl px-5">
          <div className="rounded-sm border border-[#B89B62]/50 bg-white/85 p-8 shadow-sm sm:p-12">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-9 w-9 text-[#B89B62]" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#967C48]">
                  Order Confirmed
                </p>
                <h1 className="font-display text-3xl font-semibold text-[#173D32] sm:text-4xl">
                  Thank You, {confirmedOrder.customerName.split(" ")[0]}
                </h1>
              </div>
            </div>

            <div className="mt-8 grid gap-4 rounded-sm border border-[#EAE4D8] bg-[#F8F6F0] p-6 sm:grid-cols-2">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#5E6258]">
                  Order Number
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-[#173D32]">
                  {confirmedOrder.orderNumber}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#5E6258]">
                  Total Charged (Demo)
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-[#173D32]">
                  {formatCurrency(confirmedOrder.totalCents)}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#5E6258]">
                  Service Type
                </p>
                <p className="mt-1 text-sm font-medium capitalize text-[#242722]">
                  {confirmedOrder.orderType.replace("_", " ")}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#5E6258]">
                  Demo Payment Reference
                </p>
                <p className="mt-1 text-sm font-medium text-[#242722]">
                  {confirmedOrder.payment?.referenceCode ?? "DEMO"}
                </p>
              </div>
            </div>

            <ul className="mt-6 divide-y divide-[#EAE4D8] text-sm">
              {confirmedOrder.items.map((item) => (
                <li key={item.id} className="flex justify-between py-2.5">
                  <span className="text-[#242722]">
                    {item.quantity} × {item.itemName}
                  </span>
                  <span className="font-medium text-[#173D32]">
                    {formatCurrency(item.lineTotalCents)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                to={`/orders?track=${encodeURIComponent(confirmedOrder.orderNumber)}&email=${encodeURIComponent(confirmedOrder.customerEmail)}`}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-sm bg-[#173D32] px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0] transition hover:bg-[#102A22]"
              >
                Track Live Status
                <ArrowRight className="h-4 w-4 text-[#B89B62]" />
              </Link>
              <Link
                to="/menu"
                className="inline-flex items-center justify-center rounded-sm border border-[#173D32]/30 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#173D32] transition hover:bg-[#EAE4D8]"
              >
                Back to Menu
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-[#B89B62]" />
        <h1 className="mt-4 font-display text-4xl font-semibold text-[#173D32]">
          No items to check out
        </h1>
        <p className="mt-2 text-sm text-[#5E6258]">
          Please add dishes to your shopping bag before proceeding to checkout.
        </p>
        <Link
          to="/menu"
          className="mt-6 inline-block rounded-sm bg-[#173D32] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0]"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F6F0] py-14 lg:py-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="border-b border-[#EAE4D8] pb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#967C48]">
            Finalize Order
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#173D32] sm:text-5xl">
            Checkout
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="mt-10 grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-7">
            {error && (
              <div className="rounded-sm border border-[#8b3a3a]/30 bg-[#8b3a3a]/10 px-4 py-3 text-sm text-[#7A3535]">
                {error}
              </div>
            )}

            {/* 1. Service Mode */}
            <section className="rounded-sm border border-[#EAE4D8] bg-white/75 p-6 sm:p-7">
              <h2 className="font-display text-2xl font-semibold text-[#173D32]">
                1. Dining Preference
              </h2>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {[
                  { key: "takeaway" as const, label: "Takeaway", icon: ShoppingBag },
                  { key: "dine_in" as const, label: "Dine-In", icon: Utensils },
                  { key: "delivery" as const, label: "Delivery", icon: Truck },
                ].map(({ key, label, icon: Icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setOrderType(key)}
                    className={`flex flex-col items-center gap-2 rounded-sm border p-4 text-xs font-semibold uppercase tracking-[0.12em] transition ${
                      orderType === key
                        ? "border-[#173D32] bg-[#173D32] text-[#F8F6F0]"
                        : "border-[#D9D0BE] bg-[#F8F6F0] text-[#242722] hover:border-[#B89B62]"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${orderType === key ? "text-[#B89B62]" : "text-[#173D32]"}`}
                    />
                    {label}
                  </button>
                ))}
              </div>

              {orderType === "dine_in" && (
                <div className="mt-5">
                  <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                    Table Number
                  </label>
                  <input
                    required
                    type="text"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder="e.g., Table 12"
                    className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                  />
                </div>
              )}

              {orderType === "delivery" && (
                <div className="mt-5">
                  <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                    Delivery Address (+$6.00)
                  </label>
                  <input
                    required
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Street address, apartment, ZIP code"
                    className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                  />
                </div>
              )}
            </section>

            {/* 2. Contact Information */}
            <section className="rounded-sm border border-[#EAE4D8] bg-white/75 p-6 sm:p-7">
              <h2 className="font-display text-2xl font-semibold text-[#173D32]">
                2. Guest Details
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                    Full Name
                  </label>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                    Phone Number
                  </label>
                  <input
                    required
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                    Email Address
                  </label>
                  <input
                    required
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                    Kitchen or Courier Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Allergies, cutlery request, entry code..."
                    className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                  />
                </div>
              </div>
            </section>

            {/* 3. Safe Demo Payment Mode */}
            <section className="rounded-sm border border-[#B89B62]/50 bg-white/80 p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#173D32]">
                    3. Payment Method
                  </h2>
                  <p className="mt-1 text-xs text-[#5E6258]">
                    Select your preferred settlement option below.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-sm bg-[#B89B62]/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A612E]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Demo Mode
                </span>
              </div>

              <div className="mt-4 flex items-start gap-2.5 rounded-sm border border-[#D9D0BE] bg-[#EAE4D8]/60 p-3.5 text-xs leading-relaxed text-[#242722]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#967C48]" />
                <span>
                  <strong>Safe Demo Payment Mode:</strong> This environment does not
                  collect real card numbers or charge any payment instrument. Selecting
                  a demo payment option records a simulated receipt reference in the database.
                </span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {[
                  {
                    id: "demo_card" as const,
                    title: "Demo Instant Card",
                    sub: "Simulated card approval — no card details required",
                  },
                  {
                    id: "apple_pay_demo" as const,
                    title: "Demo Digital Wallet",
                    sub: "Simulated express checkout receipt",
                  },
                  {
                    id: "pay_at_table" as const,
                    title: "Pay at Table",
                    sub: "Settle with your server during dining",
                  },
                  {
                    id: "cash_on_pickup" as const,
                    title: "Pay on Pickup / Delivery",
                    sub: "Settle upon receiving your order",
                  },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-sm border p-4 transition ${
                      paymentMethod === opt.id
                        ? "border-[#173D32] bg-[#173D32]/5"
                        : "border-[#D9D0BE] bg-[#F8F6F0] hover:border-[#B89B62]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === opt.id}
                      onChange={() => setPaymentMethod(opt.id)}
                      className="mt-1 accent-[#173D32]"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-[#173D32]">
                        {opt.title}
                      </span>
                      <span className="block text-xs text-[#5E6258]">{opt.sub}</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
          </div>

          {/* Right Summary */}
          <aside className="lg:col-span-5">
            <div className="sticky top-28 rounded-sm border border-[#D9D0BE] bg-[#EAE4D8]/45 p-7">
              <h2 className="font-display text-2xl font-semibold text-[#173D32]">
                Your Selection
              </h2>
              <ul className="mt-5 max-h-80 divide-y divide-[#D9D0BE] overflow-y-auto pr-1">
                {cart.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 py-3">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-14 w-14 rounded-sm object-cover"
                    />
                    <div className="flex-1 text-sm">
                      <p className="font-medium text-[#173D32]">{item.name}</p>
                      <p className="text-xs text-[#5E6258]">Qty: {item.quantity}</p>
                    </div>
                    <span className="text-sm font-semibold text-[#173D32]">
                      {formatCurrency(item.lineTotalCents)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 space-y-2.5 border-t border-[#D9D0BE] pt-4 text-sm">
                <div className="flex justify-between text-[#5E6258]">
                  <span>Subtotal</span>
                  <span>{formatCurrency(cart.subtotalCents)}</span>
                </div>
                <div className="flex justify-between text-[#5E6258]">
                  <span>Tax (8.5%)</span>
                  <span>{formatCurrency(cart.taxCents)}</span>
                </div>
                {orderType === "delivery" && (
                  <div className="flex justify-between text-[#5E6258]">
                    <span>Courier Service Fee</span>
                    <span>{formatCurrency(DELIVERY_FEE_CENTS)}</span>
                  </div>
                )}
                <div className="flex items-baseline justify-between border-t border-[#D9D0BE] pt-3">
                  <span className="font-display text-xl font-semibold text-[#173D32]">
                    Total
                  </span>
                  <span className="font-display text-3xl font-semibold text-[#173D32]">
                    {formatCurrency(grandTotal)}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-6 w-full rounded-sm bg-[#173D32] px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#F8F6F0] transition hover:bg-[#102A22] disabled:opacity-50"
              >
                {submitting
                  ? "Placing Order..."
                  : `Place Order (Demo) · ${formatCurrency(grandTotal)}`}
              </button>
            </div>
          </aside>
        </form>
      </div>
    </div>
  );
}
