import { useEffect, useState, useCallback, type FormEvent } from "react";
import { CalendarDays, Users, Clock, CheckCircle2, XCircle, MapPin } from "lucide-react";
import {
  formatTime12h,
  OCCASIONS,
  TABLE_PREFERENCES,
} from "@shared/constants";
import { apiRequest, type ApiReservation } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { StatusBadge } from "@/components/StatusBadge";

interface AvailabilitySlot {
  time: string;
  remainingCovers: number;
  available: boolean;
  reason: string | null;
}

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function ReservationsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [date, setDate] = useState(getTomorrowIso);
  const [guestCount, setGuestCount] = useState(2);
  const [selectedTime, setSelectedTime] = useState("19:30");
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [tablePreference, setTablePreference] = useState<string>(TABLE_PREFERENCES[0]);
  const [occasion, setOccasion] = useState<string>(OCCASIONS[0]);
  const [specialRequests, setSpecialRequests] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<ApiReservation | null>(null);
  const [history, setHistory] = useState<ApiReservation[]>([]);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
      setCustomerPhone((prev) => prev || user.phone || "");
    }
  }, [user]);

  const loadAvailability = useCallback(async () => {
    if (!date) return;
    setLoadingSlots(true);
    try {
      const data = await apiRequest<{ slots: AvailabilitySlot[] }>(
        `/api/reservations/availability?date=${encodeURIComponent(date)}&guests=${guestCount}`
      );
      setSlots(data.slots);
      const stillValid = data.slots.find((s) => s.time === selectedTime && s.available);
      if (!stillValid) {
        const firstOpen = data.slots.find((s) => s.available);
        setSelectedTime(firstOpen?.time ?? "");
      }
    } catch {
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [date, guestCount, selectedTime]);

  useEffect(() => {
    loadAvailability();
  }, [date, guestCount]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadHistory = useCallback(async () => {
    if (!user) {
      setHistory([]);
      return;
    }
    try {
      const data = await apiRequest<{ reservations: ApiReservation[] }>(
        "/api/reservations/mine"
      );
      setHistory(data.reservations);
    } catch {
      setHistory([]);
    }
  }, [user]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!selectedTime) {
      setError("Please select an available seating time.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest<{ reservation: ApiReservation }>("/api/reservations", {
        method: "POST",
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          reservationDate: date,
          reservationTime: selectedTime,
          guestCount,
          tablePreference,
          occasion,
          specialRequests,
        }),
      });
      setConfirmation(data.reservation);
      setSpecialRequests("");
      showToast(`Table confirmed! Code: ${data.reservation.confirmationCode}`);
      loadAvailability();
      loadHistory();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: number) => {
    try {
      await apiRequest(`/api/reservations/${id}/cancel`, { method: "PATCH" });
      showToast("Reservation cancelled.", "info");
      loadHistory();
      loadAvailability();
    } catch (err) {
      showToast((err as Error).message, "error");
    }
  };

  const minDate = new Date().toISOString().slice(0, 10);

  return (
    <div className="min-h-screen bg-[#F8F6F0]">
      {/* Hero Header */}
      <section className="border-b border-[#EAE4D8] bg-[#173D32] py-16 text-center text-[#F8F6F0] lg:py-20">
        <div className="mx-auto max-w-2xl px-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B89B62]">
            Table Reservations
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium sm:text-5xl lg:text-6xl">
            Reserve Your Evening
          </h1>
          <p className="mt-4 text-sm text-[#F8F6F0]/75 sm:text-base">
            Real-time seating availability across our Main Dining Room, Window Alcoves,
            and Chef&apos;s Counter.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10 lg:py-16">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Booking Form / Confirmation */}
          <div className="lg:col-span-7">
            {confirmation ? (
              <div className="rounded-sm border border-[#B89B62]/50 bg-white/80 p-8 shadow-sm sm:p-10">
                <div className="flex items-center gap-3 text-[#173D32]">
                  <CheckCircle2 className="h-8 w-8 text-[#B89B62]" />
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#967C48]">
                      Reservation Confirmed
                    </p>
                    <h2 className="font-display text-3xl font-semibold">
                      We look forward to welcoming you
                    </h2>
                  </div>
                </div>

                <div className="mt-8 grid gap-4 rounded-sm border border-[#EAE4D8] bg-[#F8F6F0] p-6 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#5E6258]">
                      Confirmation Code
                    </p>
                    <p className="mt-1 font-display text-2xl font-semibold text-[#173D32]">
                      {confirmation.confirmationCode}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#5E6258]">
                      Date &amp; Time
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#242722]">
                      {confirmation.reservationDate} · {formatTime12h(confirmation.reservationTime)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#5E6258]">
                      Party Size
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#242722]">
                      {confirmation.guestCount}{" "}
                      {confirmation.guestCount === 1 ? "Guest" : "Guests"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#5E6258]">
                      Seating Area
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#242722]">
                      {confirmation.tablePreference}
                    </p>
                  </div>
                </div>

                <p className="mt-6 text-sm text-[#5E6258]">
                  A confirmation has been recorded for{" "}
                  <strong className="text-[#173D32]">{confirmation.customerEmail}</strong>.
                  Please arrive 10 minutes prior to seating.
                </p>

                <button
                  onClick={() => setConfirmation(null)}
                  className="mt-7 rounded-sm bg-[#173D32] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0] transition hover:bg-[#102A22]"
                >
                  Make Another Reservation
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="rounded-sm border border-[#EAE4D8] bg-white/75 p-6 shadow-sm sm:p-9"
              >
                <h2 className="font-display text-3xl font-semibold text-[#173D32]">
                  Book a Table
                </h2>
                <p className="mt-1 text-sm text-[#5E6258]">
                  Duplicate active bookings for the same email and time are automatically prevented.
                </p>

                {error && (
                  <div className="mt-5 flex items-start gap-2.5 rounded-sm border border-[#8b3a3a]/30 bg-[#8b3a3a]/10 px-4 py-3 text-sm text-[#7A3535]">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Date & Guest Count */}
                <div className="mt-7 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="res-date"
                      className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]"
                    >
                      <CalendarDays className="h-3.5 w-3.5 text-[#B89B62]" />
                      Date
                    </label>
                    <input
                      id="res-date"
                      type="date"
                      required
                      min={minDate}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="mt-2 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="res-guests"
                      className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]"
                    >
                      <Users className="h-3.5 w-3.5 text-[#B89B62]" />
                      Guests
                    </label>
                    <select
                      id="res-guests"
                      value={guestCount}
                      onChange={(e) => setGuestCount(Number(e.target.value))}
                      className="mt-2 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                    >
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? "Guest" : "Guests"}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Time Slots */}
                <div className="mt-6">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                    <Clock className="h-3.5 w-3.5 text-[#B89B62]" />
                    Available Seating Times
                  </p>
                  {loadingSlots ? (
                    <p className="mt-3 text-xs text-[#5E6258]">Checking table availability...</p>
                  ) : (
                    <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                      {slots.map((slot) => (
                        <button
                          type="button"
                          key={slot.time}
                          disabled={!slot.available}
                          onClick={() => setSelectedTime(slot.time)}
                          className={`rounded-sm border px-2.5 py-2.5 text-xs font-medium transition ${
                            selectedTime === slot.time && slot.available
                              ? "border-[#173D32] bg-[#173D32] text-[#F8F6F0]"
                              : slot.available
                                ? "border-[#D9D0BE] bg-[#F8F6F0] text-[#242722] hover:border-[#B89B62]"
                                : "cursor-not-allowed border-[#EAE4D8] bg-[#EAE4D8]/60 text-[#5E6258]/50 line-through"
                          }`}
                        >
                          {formatTime12h(slot.time)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Preferences */}
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="res-table"
                      className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]"
                    >
                      Seating Preference
                    </label>
                    <select
                      id="res-table"
                      value={tablePreference}
                      onChange={(e) => setTablePreference(e.target.value)}
                      className="mt-2 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                    >
                      {TABLE_PREFERENCES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="res-occasion"
                      className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]"
                    >
                      Occasion
                    </label>
                    <select
                      id="res-occasion"
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      className="mt-2 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                    >
                      {OCCASIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Guest Details */}
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="res-name"
                      className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]"
                    >
                      Full Name
                    </label>
                    <input
                      id="res-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Claire Ashford"
                      className="mt-2 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="res-phone"
                      className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]"
                    >
                      Phone Number
                    </label>
                    <input
                      id="res-phone"
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+1 (212) 555-0190"
                      className="mt-2 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                    />
                  </div>
                </div>

                <div className="mt-5">
                  <label
                    htmlFor="res-email"
                    className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]"
                  >
                    Email Address
                  </label>
                  <input
                    id="res-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="guest@example.com"
                    className="mt-2 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                  />
                </div>

                <div className="mt-5">
                  <label
                    htmlFor="res-notes"
                    className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]"
                  >
                    Dietary Notes or Special Requests
                  </label>
                  <textarea
                    id="res-notes"
                    rows={3}
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                    placeholder="Allergies, seating preference, wine pairing note..."
                    className="mt-2 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !selectedTime}
                  className="mt-8 w-full rounded-sm bg-[#173D32] px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#F8F6F0] transition hover:bg-[#102A22] disabled:opacity-50"
                >
                  {submitting ? "Confirming Table..." : "Confirm Reservation"}
                </button>
              </form>
            )}
          </div>

          {/* Right Side Info + History */}
          <div className="space-y-8 lg:col-span-5">
            <div className="overflow-hidden rounded-sm border border-[#EAE4D8] bg-[#173D32] text-[#F8F6F0]">
              <img
                src="/images/ambiance-cta.jpg"
                alt="DineDesk main dining room"
                className="aspect-[16/9] w-full object-cover opacity-90"
              />
              <div className="p-7">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B89B62]">
                  Dining Room Notes
                </p>
                <h3 className="mt-2 font-display text-2xl font-medium">
                  42 Mercer Row, SoHo
                </h3>
                <ul className="mt-4 space-y-2.5 text-sm text-[#F8F6F0]/75">
                  <li className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B89B62]" />
                    <span>Dress code: Smart evening attire appreciated.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#B89B62]" />
                    <span>Grace period of 15 minutes for confirmed seatings.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#B89B62]" />
                    <span>Parties above 12 guests: please contact private dining.</span>
                  </li>
                </ul>
              </div>
            </div>

            {user && (
              <div className="rounded-sm border border-[#EAE4D8] bg-white/75 p-6">
                <h3 className="font-display text-2xl font-semibold text-[#173D32]">
                  Your Reservation History
                </h3>
                {history.length === 0 ? (
                  <p className="mt-3 text-sm text-[#5E6258]">
                    You have no recorded reservations yet.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-[#EAE4D8]">
                    {history.map((r) => (
                      <li key={r.id} className="py-4 first:pt-2 last:pb-0">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-[#173D32]">
                              {r.reservationDate} · {formatTime12h(r.reservationTime)}
                            </p>
                            <p className="text-xs text-[#5E6258]">
                              {r.guestCount} guests · {r.tablePreference} · {r.confirmationCode}
                            </p>
                          </div>
                          <StatusBadge status={r.status} />
                        </div>
                        {r.status === "confirmed" && (
                          <button
                            onClick={() => handleCancel(r.id)}
                            className="mt-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[#7A3535] hover:underline"
                          >
                            Cancel Reservation
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
