import { useState } from "react";
import { Clock, Flame, Minus, Plus, ShoppingBag, X, AlertTriangle } from "lucide-react";
import { formatCurrency } from "@shared/constants";
import type { ApiDish } from "@/lib/api";

interface DishModalProps {
  dish: ApiDish | null;
  onClose: () => void;
  onAdd: (dish: ApiDish, quantity: number, specialNotes: string) => Promise<void>;
}

export function DishModal({ dish, onClose, onAdd }: DishModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!dish) return null;

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await onAdd(dish, quantity, notes.trim());
      setQuantity(1);
      setNotes("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={dish.name}
    >
      <div
        className="absolute inset-0 bg-[#102A22]/65 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 grid max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-sm border border-[#B89B62]/30 bg-[#F8F6F0] shadow-2xl md:grid-cols-2">
        <button
          onClick={onClose}
          aria-label="Close dish details"
          className="absolute right-4 top-4 z-20 rounded-full bg-[#F8F6F0]/90 p-2 text-[#173D32] shadow-sm transition hover:bg-[#173D32] hover:text-[#F8F6F0]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Image */}
        <div className="relative min-h-[260px] bg-[#EAE4D8] md:min-h-full">
          <img
            src={dish.imageUrl}
            alt={dish.name}
            className="h-full w-full object-cover"
          />
          {dish.isChefPick && (
            <span className="absolute left-4 top-4 rounded-sm bg-[#173D32] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#B89B62]">
              Chef&apos;s Recommendation
            </span>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col overflow-y-auto p-6 sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#967C48]">
            {dish.categoryName}
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold leading-tight text-[#173D32] sm:text-4xl">
            {dish.name}
          </h2>
          <p className="mt-2 font-display text-2xl font-medium text-[#B89B62]">
            {formatCurrency(dish.priceCents)}
          </p>

          <p className="mt-4 text-sm leading-relaxed text-[#242722]/85">
            {dish.longDescription || dish.description}
          </p>

          {/* Dietary Tags */}
          {dish.dietaryLabels.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {dish.dietaryLabels.map((label) => (
                <span
                  key={label}
                  className="rounded-sm border border-[#D9D0BE] bg-[#EAE4D8] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#173D32]"
                >
                  {label}
                </span>
              ))}
            </div>
          )}

          {/* Meta */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-y border-[#EAE4D8] py-4 text-xs text-[#5E6258]">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#B89B62]" />
              <span>Prep: {dish.prepTimeMinutes} mins</span>
            </div>
            {dish.calories !== null && (
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#B89B62]" />
                <span>{dish.calories} kcal</span>
              </div>
            )}
            {dish.allergens && (
              <div className="col-span-2 flex items-start gap-2 pt-1">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#967C48]" />
                <span>Allergens: {dish.allergens}</span>
              </div>
            )}
          </div>

          {/* Special Notes */}
          <div className="mt-5">
            <label
              htmlFor="dish-notes"
              className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5E6258]"
            >
              Culinary Notes (Optional)
            </label>
            <textarea
              id="dish-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., sauce on the side, allergy note..."
              className="mt-2 w-full rounded-sm border border-[#D9D0BE] bg-white/70 px-3 py-2 text-sm text-[#242722] outline-none transition focus:border-[#173D32]"
            />
          </div>

          {/* Qty & Add */}
          <div className="mt-6 flex items-center gap-3">
            <div className="inline-flex items-center rounded-sm border border-[#D9D0BE] bg-white/70">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="px-3 py-3 text-[#173D32] transition hover:bg-[#EAE4D8]"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[36px] text-center text-sm font-semibold">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                aria-label="Increase quantity"
                className="px-3 py-3 text-[#173D32] transition hover:bg-[#EAE4D8]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              onClick={handleSubmit}
              disabled={submitting || !dish.isAvailable}
              className="flex flex-1 items-center justify-center gap-2 rounded-sm bg-[#173D32] px-5 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0] transition hover:bg-[#102A22] disabled:opacity-50"
            >
              <ShoppingBag className="h-4 w-4 text-[#B89B62]" />
              {submitting
                ? "Adding..."
                : `Add · ${formatCurrency(dish.priceCents * quantity)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
