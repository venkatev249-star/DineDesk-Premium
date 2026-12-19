import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Star, Award, UtensilsCrossed, CalendarDays } from "lucide-react";
import { apiRequest, type ApiDish } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { DishCard } from "@/components/DishCard";
import { DishModal } from "@/components/DishModal";

const TESTIMONIALS = [
  {
    quote:
      "Every detail—from the hush of the emerald dining room to the saffron beurre blanc on the scallops—felt effortlessly considered. New York's most serene table.",
    author: "Eleanor Vance",
    role: "Culinary Editor, Meridian Journal",
  },
  {
    quote:
      "The dry-aged Wagyu tenderloin and smoked fig old fashioned linger in memory for weeks. Service moves like choreography without ever feeling stiff.",
    author: "Marcus Lindholm",
    role: "Architect & Frequent Guest",
  },
  {
    quote:
      "Whether reserving an anniversary alcove or ordering our tasting favorites to enjoy at home, DineDesk consistently delivers extraordinary craft.",
    author: "Nadia Al-Mansoor",
    role: "Art Director, SoHo",
  },
];

export function HomePage() {
  const [featured, setFeatured] = useState<ApiDish[]>([]);
  const [chefPicks, setChefPicks] = useState<ApiDish[]>([]);
  const [selectedDish, setSelectedDish] = useState<ApiDish | null>(null);
  const [addingId, setAddingId] = useState<number | null>(null);
  const { addItem, openDrawer } = useCart();
  const { showToast } = useToast();

  useEffect(() => {
    apiRequest<{ items: ApiDish[] }>("/api/menu?featured=true")
      .then((d) => setFeatured(d.items.slice(0, 6)))
      .catch(() => {});
    apiRequest<{ items: ApiDish[] }>("/api/menu?chefPick=true")
      .then((d) => setChefPicks(d.items.slice(0, 3)))
      .catch(() => {});
  }, []);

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

  return (
    <div className="bg-[#F8F6F0]">
      {/* ── Split-Screen Editorial Hero ────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-[#EAE4D8] bg-[#173D32] text-[#F8F6F0]">
        <div className="mx-auto grid min-h-[640px] max-w-7xl lg:min-h-[760px] lg:grid-cols-12">
          {/* Left Copy */}
          <div className="flex flex-col justify-center px-6 py-16 sm:px-10 lg:col-span-6 lg:py-24 lg:pr-12">
            <div className="animate-fade-up inline-flex w-fit items-center gap-2.5 border-b border-[#B89B62]/60 pb-2 text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B89B62]">
              <Award className="h-3.5 w-3.5" />
              Est. SoHo · Seasonal Fine Dining
            </div>

            <h1 className="animate-fade-up-delay-1 mt-7 font-display text-5xl font-medium leading-[1.05] tracking-[-0.02em] text-[#F8F6F0] sm:text-6xl xl:text-[68px]">
              Exceptional Dining,{" "}
              <span className="italic text-[#B89B62]">Crafted Around You.</span>
            </h1>

            <p className="animate-fade-up-delay-2 mt-6 max-w-lg text-base font-light leading-relaxed text-[#F8F6F0]/80 sm:text-[17px]">
              A sanctuary of contemporary gastronomy where coastal harvests,
              heirloom technique, and quiet warmth converge—served in our dining
              room or delivered to your table.
            </p>

            <div className="animate-fade-up-delay-2 mt-10 flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <Link
                to="/menu"
                className="inline-flex items-center justify-center gap-2.5 rounded-sm bg-[#B89B62] px-7 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#102A22] transition hover:bg-[#CBB383]"
              >
                Explore Our Menu
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/reservations"
                className="inline-flex items-center justify-center gap-2.5 rounded-sm border border-[#F8F6F0]/40 px-7 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#F8F6F0] transition hover:border-[#B89B62] hover:text-[#B89B62]"
              >
                Reserve Your Table
              </Link>
            </div>

            <div className="mt-14 grid max-w-md grid-cols-3 gap-6 border-t border-[#F8F6F0]/15 pt-7">
              <div>
                <p className="font-display text-3xl font-semibold text-[#B89B62]">18</p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#F8F6F0]/65">
                  Seasonal Dishes
                </p>
              </div>
              <div>
                <p className="font-display text-3xl font-semibold text-[#B89B62]">4.9</p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#F8F6F0]/65">
                  Guest Rating
                </p>
              </div>
              <div>
                <p className="font-display text-3xl font-semibold text-[#B89B62]">12+</p>
                <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#F8F6F0]/65">
                  Partner Farms
                </p>
              </div>
            </div>
          </div>

          {/* Right Photography */}
          <div className="relative min-h-[420px] lg:col-span-6 lg:min-h-full">
            <img
              src="/images/hero-dining.jpg"
              alt="Candlelit luxury dining room at DineDesk with emerald velvet banquettes and ivory linen"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#173D32]/50 via-transparent to-transparent lg:from-[#173D32]/35" />
            <div className="absolute bottom-6 left-6 right-6 rounded-sm border border-[#B89B62]/40 bg-[#102A22]/85 p-5 backdrop-blur-md sm:left-auto sm:right-8 sm:max-w-xs">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B89B62]">
                Tonight&apos;s Tasting
              </p>
              <p className="mt-1 font-display text-xl italic text-[#F8F6F0]">
                Seared Hokkaido Scallops &amp; Saffron Beurre Blanc
              </p>
              <Link
                to="/reservations"
                className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B89B62] hover:underline"
              >
                Book Evening Seating <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Featured Dishes ────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        <div className="flex flex-col items-start justify-between gap-6 border-b border-[#EAE4D8] pb-8 md:flex-row md:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#967C48]">
              Curated Signatures
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold text-[#173D32] sm:text-5xl">
              Featured Dishes
            </h2>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#173D32] transition hover:text-[#B89B62]"
          >
            View Full Collection
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-12 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((dish) => (
            <DishCard
              key={dish.id}
              dish={dish}
              onAdd={handleQuickAdd}
              onViewDetails={setSelectedDish}
              adding={addingId === dish.id}
            />
          ))}
        </div>
      </section>

      {/* ── Restaurant Story Editorial Band ────────────────────────────────── */}
      <section className="border-y border-[#EAE4D8] bg-[#EAE4D8]/55">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-12 lg:px-10 lg:py-28">
          <div className="relative lg:col-span-5">
            <div className="overflow-hidden rounded-sm border border-[#B89B62]/30 shadow-xl">
              <img
                src="/images/story-chef.jpg"
                alt="Executive chef delicately plating a seasonal course with fine tweezers"
                className="aspect-[3/4] w-full object-cover"
              />
            </div>
            <div className="absolute -bottom-5 -right-3 hidden rounded-sm bg-[#173D32] px-6 py-4 text-[#F8F6F0] shadow-lg sm:block">
              <p className="font-display text-2xl italic text-[#B89B62]">
                Matteo Conti
              </p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#F8F6F0]/75">
                Executive Chef
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 lg:pl-10">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#967C48]">
              Our Philosophy
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold leading-tight text-[#173D32] sm:text-5xl">
              Restraint, Provenance, and the Quiet Art of Hospitality
            </h2>
            <p className="mt-6 text-base leading-relaxed text-[#242722]/80">
              DineDesk was born from a simple conviction: extraordinary dining
              does not need spectacle. Every morning, our kitchen receives line-caught
              fish from small Atlantic boats, heirloom roots from Hudson Valley
              growers, and pasture-raised cuts aged in-house over twenty-eight days.
            </p>
            <p className="mt-4 text-base leading-relaxed text-[#242722]/80">
              Whether you join us beneath the brass lamps of Mercer Row or bring
              our menu into your own home, each plate is composed with classical
              discipline and modern clarity.
            </p>

            <div className="mt-9 grid gap-5 sm:grid-cols-2">
              <div className="border-l-2 border-[#B89B62] pl-4">
                <UtensilsCrossed className="h-5 w-5 text-[#173D32]" />
                <h3 className="mt-2 font-display text-xl font-semibold text-[#173D32]">
                  Daily Tasting Craft
                </h3>
                <p className="mt-1 text-sm text-[#5E6258]">
                  Hand-rolled pastas, cultured butters, and slow reductions prepared
                  from scratch each dawn.
                </p>
              </div>
              <div className="border-l-2 border-[#B89B62] pl-4">
                <CalendarDays className="h-5 w-5 text-[#173D32]" />
                <h3 className="mt-2 font-display text-xl font-semibold text-[#173D32]">
                  Effortless Reservations
                </h3>
                <p className="mt-1 text-sm text-[#5E6258]">
                  Real-time table availability with private alcoves, chef&apos;s counter,
                  and garden seating.
                </p>
              </div>
            </div>

            <Link
              to="/about"
              className="mt-9 inline-flex items-center gap-2 rounded-sm border border-[#173D32] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#173D32] transition hover:bg-[#173D32] hover:text-[#F8F6F0]"
            >
              Read Our Story
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Chef's Recommendations Dark Band ───────────────────────────────── */}
      <section className="bg-[#173D32] py-20 text-[#F8F6F0] lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B89B62]">
              From the Pass
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">
              Chef&apos;s Recommendations
            </h2>
            <div className="editorial-rule mx-auto mt-6 max-w-xs" />
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-3">
            {chefPicks.map((dish) => (
              <div
                key={dish.id}
                onClick={() => setSelectedDish(dish)}
                className="group cursor-pointer overflow-hidden rounded-sm border border-[#B89B62]/25 bg-[#102A22]/60 transition hover:border-[#B89B62]/70"
              >
                <div className="aspect-[4/3] overflow-hidden">
                  <img
                    src={dish.imageUrl}
                    alt={dish.name}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
                <div className="p-6">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-[#B89B62]">
                      {dish.categoryName}
                    </span>
                    <span className="font-display text-xl text-[#B89B62]">
                      ${(dish.priceCents / 100).toFixed(2)}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-medium text-[#F8F6F0]">
                    {dish.name}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm text-[#F8F6F0]/70">
                    {dish.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Customer Testimonials ──────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10 lg:py-28">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#967C48]">
            Guest Reflections
          </p>
          <h2 className="mt-3 font-display text-4xl font-semibold text-[#173D32] sm:text-5xl">
            Acclaim &amp; Impressions
          </h2>
        </div>

        <div className="mt-14 grid gap-7 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <blockquote
              key={t.author}
              className="flex flex-col justify-between rounded-sm border border-[#EAE4D8] bg-white/60 p-8"
            >
              <div>
                <div className="mb-5 flex gap-1 text-[#B89B62]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" />
                  ))}
                </div>
                <p className="font-display text-xl italic leading-relaxed text-[#242722]">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>
              <footer className="mt-8 border-t border-[#EAE4D8] pt-4">
                <p className="text-sm font-semibold text-[#173D32]">{t.author}</p>
                <p className="text-xs text-[#5E6258]">{t.role}</p>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* ── Reservation CTA Banner ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-[#102A22] py-24 text-center text-[#F8F6F0] lg:py-32">
        <img
          src="/images/ambiance-cta.jpg"
          alt="Twilight panoramic dining room ambiance"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#102A22] via-[#102A22]/65 to-[#102A22]/85" />
        <div className="relative mx-auto max-w-2xl px-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-[#B89B62]">
            An Unforgettable Evening Awaits
          </p>
          <h2 className="mt-4 font-display text-4xl font-semibold sm:text-6xl">
            Join Us at the Table
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-sm leading-relaxed text-[#F8F6F0]/80 sm:text-base">
            Reserve your preferred seating for lunch or evening tasting service.
            Private dining alcoves available for intimate celebrations.
          </p>
          <div className="mt-9 flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              to="/reservations"
              className="inline-flex items-center justify-center gap-2 rounded-sm bg-[#B89B62] px-8 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#102A22] transition hover:bg-[#CBB383]"
            >
              Reserve Your Table
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/menu"
              className="inline-flex items-center justify-center rounded-sm border border-[#F8F6F0]/45 px-8 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#F8F6F0] transition hover:border-[#B89B62] hover:text-[#B89B62]"
            >
              Order Online
            </Link>
          </div>
        </div>
      </section>

      <DishModal
        dish={selectedDish}
        onClose={() => setSelectedDish(null)}
        onAdd={handleModalAdd}
      />
    </div>
  );
}
