import { Plus, Eye, Clock } from "lucide-react";
import { formatCurrency } from "@shared/constants";
import type { ApiDish } from "@/lib/api";

interface DishCardProps {
  dish: ApiDish;
  onAdd: (dish: ApiDish) => void;
  onViewDetails: (dish: ApiDish) => void;
  adding?: boolean;
}

export function DishCard({ dish, onAdd, onViewDetails, adding = false }: DishCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-sm border border-[#EAE4D8] bg-[#F8F6F0] transition-all duration-300 hover:-translate-y-1 hover:border-[#B89B62]/60 hover:shadow-[0_16px_38px_-16px_rgba(23,61,50,0.22)]">
      {/* Photo */}
      <div
        className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-[#EAE4D8]"
        onClick={() => onViewDetails(dish)}
      >
        <img
          src={dish.imageUrl}
          alt={dish.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#102A22]/45 via-transparent to-transparent opacity-60 transition-opacity group-hover:opacity-75" />

        {/* Subtle label badge */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {dish.isChefPick && (
            <span className="rounded-sm bg-[#173D32]/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#B89B62] backdrop-blur-sm">
              Chef&apos;s Pick
            </span>
          )}
          {!dish.isChefPick && dish.isFeatured && (
            <span className="rounded-sm bg-[#F8F6F0]/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#173D32] backdrop-blur-sm">
              Featured
            </span>
          )}
        </div>

        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-sm bg-[#102A22]/75 px-2 py-1 text-[10px] font-medium tracking-[0.06em] text-[#F8F6F0] backdrop-blur-sm">
          <Clock className="h-3 w-3 text-[#B89B62]" />
          {dish.prepTimeMinutes} min
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#967C48]">
            {dish.categoryName}
          </span>
          <span className="font-display text-xl font-semibold text-[#173D32]">
            {formatCurrency(dish.priceCents)}
          </span>
        </div>

        <h3
          onClick={() => onViewDetails(dish)}
          className="mt-1.5 cursor-pointer font-display text-2xl font-semibold leading-snug text-[#173D32] transition-colors group-hover:text-[#225445]"
        >
          {dish.name}
        </h3>

        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-[#5E6258]">
          {dish.description}
        </p>

        {/* Dietary tags */}
        {dish.dietaryLabels.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {dish.dietaryLabels.slice(0, 3).map((label) => (
              <span
                key={label}
                className="rounded-sm border border-[#D9D0BE] bg-[#EAE4D8]/60 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.1em] text-[#242722]/80"
              >
                {label}
              </span>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-[#EAE4D8] pt-4">
          <button
            onClick={() => onViewDetails(dish)}
            className="inline-flex items-center justify-center gap-1.5 rounded-sm border border-[#D9D0BE] px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#173D32] transition hover:border-[#173D32] hover:bg-[#EAE4D8]/60"
          >
            <Eye className="h-3.5 w-3.5" />
            Details
          </button>
          <button
            onClick={() => onAdd(dish)}
            disabled={adding || !dish.isAvailable}
            className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-[#173D32] px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.13em] text-[#F8F6F0] transition hover:bg-[#102A22] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5 text-[#B89B62]" />
            {adding ? "Adding..." : "Add to Bag"}
          </button>
        </div>
      </div>
    </article>
  );
}
