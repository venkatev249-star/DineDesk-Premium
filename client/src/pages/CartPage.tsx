import { Link } from "react-router-dom";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { formatCurrency } from "@shared/constants";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";

export function CartPage() {
  const { cart, updateQuantity, removeItem, clearCart, loading } = useCart();
  const { showToast } = useToast();

  const handleQty = async (id: number, qty: number) => {
    try {
      if (qty <= 0) {
        await removeItem(id);
        showToast("Item removed from bag.", "info");
      } else {
        await updateQuantity(id, qty);
      }
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6F0] py-14 lg:py-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="border-b border-[#EAE4D8] pb-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#967C48]">
            Order Summary
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#173D32] sm:text-5xl">
            Shopping Bag
          </h1>
        </div>

        {cart.items.length === 0 ? (
          <div className="mt-14 rounded-sm border border-[#EAE4D8] bg-white/60 px-6 py-24 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-[#B89B62]" />
            <h2 className="mt-4 font-display text-3xl text-[#173D32]">
              Your dining bag is currently empty
            </h2>
            <p className="mt-2 text-sm text-[#5E6258]">
              Select dishes from our seasonal culinary collection to begin your order.
            </p>
            <Link
              to="/menu"
              className="mt-7 inline-flex items-center gap-2 rounded-sm bg-[#173D32] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0] transition hover:bg-[#102A22]"
            >
              Discover the Menu
              <ArrowRight className="h-4 w-4 text-[#B89B62]" />
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <ul className="divide-y divide-[#EAE4D8] rounded-sm border border-[#EAE4D8] bg-white/70 px-6">
                {cart.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-5 py-6 sm:flex-row sm:items-center"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-24 w-28 shrink-0 rounded-sm border border-[#EAE4D8] object-cover"
                    />
                    <div className="flex-1">
                      <h3 className="font-display text-2xl font-semibold text-[#173D32]">
                        {item.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#5E6258]">
                        {formatCurrency(item.priceCents)} each
                      </p>
                      {item.specialNotes && (
                        <p className="mt-1 text-xs italic text-[#967C48]">
                          Note: {item.specialNotes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-6 sm:justify-end">
                      <div className="inline-flex items-center rounded-sm border border-[#D9D0BE] bg-[#F8F6F0]">
                        <button
                          onClick={() => handleQty(item.id, item.quantity - 1)}
                          disabled={loading}
                          aria-label="Decrease quantity"
                          className="px-3 py-2 text-[#173D32] hover:bg-[#EAE4D8]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[32px] text-center text-sm font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => handleQty(item.id, item.quantity + 1)}
                          disabled={loading}
                          aria-label="Increase quantity"
                          className="px-3 py-2 text-[#173D32] hover:bg-[#EAE4D8]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="min-w-[78px] text-right font-display text-xl font-semibold text-[#173D32]">
                        {formatCurrency(item.lineTotalCents)}
                      </span>

                      <button
                        onClick={() => handleQty(item.id, 0)}
                        disabled={loading}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#5E6258]/70 transition hover:text-[#7A3535]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-center justify-between">
                <Link
                  to="/menu"
                  className="text-xs font-semibold uppercase tracking-[0.15em] text-[#173D32] hover:text-[#B89B62]"
                >
                  ← Continue Browsing
                </Link>
                <button
                  onClick={() => clearCart().then(() => showToast("Bag cleared.", "info"))}
                  className="text-xs font-medium uppercase tracking-[0.14em] text-[#7A3535] hover:underline"
                >
                  Clear Bag
                </button>
              </div>
            </div>

            <aside className="lg:col-span-4">
              <div className="sticky top-28 rounded-sm border border-[#D9D0BE] bg-[#EAE4D8]/50 p-7">
                <h2 className="font-display text-2xl font-semibold text-[#173D32]">
                  Order Totals
                </h2>
                <div className="mt-5 space-y-3 border-b border-[#D9D0BE] pb-5 text-sm">
                  <div className="flex justify-between text-[#5E6258]">
                    <span>Items ({cart.itemCount})</span>
                    <span>{formatCurrency(cart.subtotalCents)}</span>
                  </div>
                  <div className="flex justify-between text-[#5E6258]">
                    <span>Estimated Tax (8.5%)</span>
                    <span>{formatCurrency(cart.taxCents)}</span>
                  </div>
                </div>
                <div className="mt-4 flex items-baseline justify-between">
                  <span className="font-display text-xl font-semibold text-[#173D32]">
                    Estimated Total
                  </span>
                  <span className="font-display text-3xl font-semibold text-[#173D32]">
                    {formatCurrency(cart.totalCents)}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#5E6258]">
                  Delivery fee ($6.00) applies only if delivery is chosen at checkout.
                </p>

                <Link
                  to="/checkout"
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-sm bg-[#173D32] px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#F8F6F0] transition hover:bg-[#102A22]"
                >
                  Proceed to Checkout
                  <ArrowRight className="h-4 w-4 text-[#B89B62]" />
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
