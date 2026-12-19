import { Link } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from "lucide-react";
import { formatCurrency } from "@shared/constants";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";

export function BagDrawer() {
  const { cart, drawerOpen, closeDrawer, updateQuantity, removeItem, loading } = useCart();
  const { showToast } = useToast();

  if (!drawerOpen) return null;

  const handleQty = async (id: number, nextQty: number) => {
    try {
      if (nextQty <= 0) {
        await removeItem(id);
        showToast("Item removed from your bag.", "info");
      } else {
        await updateQuantity(id, nextQty);
      }
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div
        className="absolute inset-0 bg-[#102A22]/55 backdrop-blur-[2px] transition-opacity"
        onClick={closeDrawer}
      />
      <aside className="relative flex h-full w-full max-w-md flex-col bg-[#F8F6F0] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAE4D8] px-6 py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#B89B62]" />
            <h2 className="font-display text-2xl font-semibold text-[#173D32]">
              Your Bag
            </h2>
            <span className="rounded-sm bg-[#EAE4D8] px-2 py-0.5 text-xs font-medium text-[#173D32]">
              {cart.itemCount}
            </span>
          </div>
          <button
            onClick={closeDrawer}
            aria-label="Close bag"
            className="rounded-sm p-1.5 text-[#5E6258] transition hover:bg-[#EAE4D8] hover:text-[#173D32]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#D9D0BE] bg-[#EAE4D8]/50">
                <ShoppingBag className="h-7 w-7 text-[#B89B62]" />
              </div>
              <p className="font-display text-2xl text-[#173D32]">Your bag is empty</p>
              <p className="mt-2 max-w-xs text-sm text-[#5E6258]">
                Explore our seasonal culinary collection and curate your dining order.
              </p>
              <Link
                to="/menu"
                onClick={closeDrawer}
                className="mt-6 inline-flex items-center gap-2 rounded-sm bg-[#173D32] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0] transition hover:bg-[#102A22]"
              >
                Explore Menu
                <ArrowRight className="h-3.5 w-3.5 text-[#B89B62]" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#EAE4D8]">
              {cart.items.map((item) => (
                <li key={item.id} className="flex gap-4 py-4">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-20 w-20 shrink-0 rounded-sm border border-[#EAE4D8] object-cover"
                  />
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-semibold leading-tight text-[#173D32]">
                          {item.name}
                        </h3>
                        {item.specialNotes && (
                          <p className="mt-0.5 text-xs italic text-[#5E6258]">
                            Note: {item.specialNotes}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => handleQty(item.id, 0)}
                        disabled={loading}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#5E6258]/70 transition hover:text-[#7A3535]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-sm border border-[#D9D0BE] bg-[#F8F6F0]">
                        <button
                          onClick={() => handleQty(item.id, item.quantity - 1)}
                          disabled={loading}
                          aria-label="Decrease quantity"
                          className="px-2.5 py-1 text-[#173D32] transition hover:bg-[#EAE4D8]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[28px] text-center text-xs font-semibold text-[#242722]">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => handleQty(item.id, item.quantity + 1)}
                          disabled={loading}
                          aria-label="Increase quantity"
                          className="px-2.5 py-1 text-[#173D32] transition hover:bg-[#EAE4D8]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#173D32]">
                        {formatCurrency(item.lineTotalCents)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Totals */}
        {cart.items.length > 0 && (
          <div className="border-t border-[#D9D0BE] bg-[#EAE4D8]/45 px-6 py-5">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5E6258]">
                <span>Subtotal</span>
                <span>{formatCurrency(cart.subtotalCents)}</span>
              </div>
              <div className="flex justify-between text-[#5E6258]">
                <span>Estimated Tax (8.5%)</span>
                <span>{formatCurrency(cart.taxCents)}</span>
              </div>
              <div className="flex justify-between border-t border-[#D9D0BE] pt-2.5 font-semibold text-[#173D32]">
                <span className="font-display text-lg">Estimated Total</span>
                <span className="text-base">{formatCurrency(cart.totalCents)}</span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2.5">
              <Link
                to="/checkout"
                onClick={closeDrawer}
                className="flex items-center justify-center gap-2 rounded-sm bg-[#173D32] px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0] transition hover:bg-[#102A22]"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4 text-[#B89B62]" />
              </Link>
              <Link
                to="/cart"
                onClick={closeDrawer}
                className="rounded-sm border border-[#173D32]/30 px-5 py-2.5 text-center text-xs font-medium uppercase tracking-[0.14em] text-[#173D32] transition hover:bg-[#EAE4D8]"
              >
                View Full Bag
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
