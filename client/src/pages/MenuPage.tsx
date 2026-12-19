import { useEffect, useState, useCallback } from "react";
import { Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { DIETARY_LABEL_OPTIONS } from "@shared/constants";
import { apiRequest, type ApiCategory, type ApiDish } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { DishCard } from "@/components/DishCard";
import { DishModal } from "@/components/DishModal";

export function MenuPage() {
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [dishes, setDishes] = useState<ApiDish[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState("all");
  const [dietary, setDietary] = useState("all");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [sort, setSort] = useState("curated");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedDish, setSelectedDish] = useState<ApiDish | null>(null);
  const [addingId, setAddingId] = useState<number | null>(null);

  const { addItem, openDrawer } = useCart();
  const { showToast } = useToast();

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 240);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    apiRequest<{ categories: ApiCategory[] }>("/api/categories")
      .then((d) => setCategories(d.categories))
      .catch(() => {});
  }, []);

  const fetchDishes = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (activeCategory !== "all") params.set("category", activeCategory);
      if (dietary !== "all") params.set("dietary", dietary);
      if (featuredOnly) params.set("featured", "true");
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (sort !== "curated") params.set("sort", sort);

      const data = await apiRequest<{ items: ApiDish[] }>(`/api/menu?${params.toString()}`);
      setDishes(data.items);
    } catch (err) {
      showToast((err as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }, [activeCategory, dietary, featuredOnly, debouncedSearch, sort, showToast]);

  useEffect(() => {
    fetchDishes();
  }, [fetchDishes]);

  const handleQuickAdd = async (dish: ApiDish) => {
    setAddingId(dish.id);
    try {
      await addItem(dish.id, 1);
      showToast(`Added "${dish.name}" to your bag.`);
      openDrawer();
    } catch (err) {
      showToast((err as Error).message, "error");
    } finally {
      setAddingId(null);
    }
  };

  const handleModalAdd = async (dish: ApiDish, qty: number, notes: string) => {
    try {
      await addItem(dish.id, qty, notes);
      showToast(`Added ${qty} × "${dish.name}" to your bag.`);
      openDrawer();
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };

  const resetFilters = () => {
    setActiveCategory("all");
    setDietary("all");
    setFeaturedOnly(false);
    setSort("curated");
    setSearch("");
  };

  const hasActiveFilters =
    activeCategory !== "all" || dietary !== "all" || featuredOnly || search.trim() !== "";

  return (
    <div className="min-h-screen bg-[#F8F6F0]">
      {/* Header Banner */}
      <section className="border-b border-[#EAE4D8] bg-[#173D32] py-16 text-center text-[#F8F6F0] lg:py-20">
        <div className="mx-auto max-w-3xl px-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B89B62]">
            Seasonal Tasting &amp; À La Carte
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium sm:text-5xl lg:text-6xl">
            Discover Our Culinary Collection
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#F8F6F0]/75 sm:text-base">
            Every plate is composed daily from coastal fisheries, heritage farms,
            and our artisanal larder.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pb-8">
          <button
            onClick={() => setActiveCategory("all")}
            className={`rounded-sm border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] transition ${
              activeCategory === "all"
                ? "border-[#173D32] bg-[#173D32] text-[#F8F6F0]"
                : "border-[#D9D0BE] bg-transparent text-[#242722] hover:border-[#173D32]"
            }`}
          >
            All Courses
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.slug)}
              className={`rounded-sm border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] transition ${
                activeCategory === cat.slug
                  ? "border-[#173D32] bg-[#173D32] text-[#F8F6F0]"
                  : "border-[#D9D0BE] bg-transparent text-[#242722] hover:border-[#173D32]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Search & Filter Toolbar */}
        <div className="mb-10 flex flex-col gap-4 rounded-sm border border-[#EAE4D8] bg-[#EAE4D8]/45 p-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E6258]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes, ingredients, or courses..."
              aria-label="Search menu"
              className="w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] py-2.5 pl-10 pr-9 text-sm text-[#242722] outline-none transition focus:border-[#173D32]"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5E6258] hover:text-[#173D32]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Dietary, Featured, Sort */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#B89B62]" />
              <select
                aria-label="Filter by dietary preference"
                value={dietary}
                onChange={(e) => setDietary(e.target.value)}
                className="rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3 py-2.5 text-xs font-medium text-[#242722] outline-none focus:border-[#173D32]"
              >
                <option value="all">All Dietary</option>
                {DIETARY_LABEL_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setFeaturedOnly((f) => !f)}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-3.5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] transition ${
                featuredOnly
                  ? "border-[#B89B62] bg-[#B89B62]/20 text-[#173D32]"
                  : "border-[#D9D0BE] bg-[#F8F6F0] text-[#5E6258] hover:border-[#173D32]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#B89B62]" />
              Featured
            </button>

            <select
              aria-label="Sort dishes"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3 py-2.5 text-xs font-medium text-[#242722] outline-none focus:border-[#173D32]"
            >
              <option value="curated">Curated Order</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name">Alphabetical</option>
            </select>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="text-xs font-medium uppercase tracking-[0.12em] text-[#7A3535] hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Results Count */}
        <p className="mb-6 text-xs uppercase tracking-[0.16em] text-[#5E6258]">
          Showing {dishes.length} {dishes.length === 1 ? "dish" : "dishes"}
        </p>

        {/* Three-Column Desktop Grid */}
        {loading ? (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[440px] animate-pulse rounded-sm border border-[#EAE4D8] bg-[#EAE4D8]/50"
              />
            ))}
          </div>
        ) : dishes.length === 0 ? (
          <div className="rounded-sm border border-[#EAE4D8] bg-white/50 px-6 py-20 text-center">
            <h2 className="font-display text-3xl text-[#173D32]">No dishes match your search</h2>
            <p className="mt-2 text-sm text-[#5E6258]">
              Try adjusting your dietary filters or browsing all courses.
            </p>
            <button
              onClick={resetFilters}
              className="mt-6 rounded-sm bg-[#173D32] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0]"
            >
              Show All Dishes
            </button>
          </div>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {dishes.map((dish) => (
              <DishCard
                key={dish.id}
                dish={dish}
                onAdd={handleQuickAdd}
                onViewDetails={setSelectedDish}
                adding={addingId === dish.id}
              />
            ))}
          </div>
        )}
      </div>

      <DishModal
        dish={selectedDish}
        onClose={() => setSelectedDish(null)}
        onAdd={handleModalAdd}
      />
    </div>
  );
}
