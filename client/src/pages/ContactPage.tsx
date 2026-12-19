import { useState, type FormEvent } from "react";
import { MapPin, Phone, Mail, Clock, CheckCircle2 } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { useToast } from "@/context/ToastContext";

export function ContactPage() {
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const data = await apiRequest<{ message: string }>("/api/contact", {
        method: "POST",
        body: JSON.stringify({ name, email, subject, message }),
      });
      setSubmittedMsg(data.message);
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
      showToast("Inquiry received by our concierge.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6F0]">
      <section className="border-b border-[#EAE4D8] bg-[#173D32] py-16 text-center text-[#F8F6F0] lg:py-20">
        <div className="mx-auto max-w-2xl px-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B89B62]">
            Concierge &amp; Private Dining
          </p>
          <h1 className="mt-3 font-display text-4xl font-medium sm:text-5xl">
            Get in Touch
          </h1>
          <p className="mt-4 text-sm text-[#F8F6F0]/75">
            For private celebrations, press inquiries, cellar tastings, or dietary
            consultations.
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <h2 className="font-display text-3xl font-semibold text-[#173D32]">
            Visit DineDesk
          </h2>
          <p className="text-sm leading-relaxed text-[#5E6258]">
            Located in the quiet heart of SoHo, steps from Mercer Street galleries.
            Valet service available nightly from 5:30 PM.
          </p>

          <ul className="space-y-5 border-t border-[#EAE4D8] pt-6 text-sm">
            <li className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#B89B62]" />
              <div>
                <p className="font-semibold text-[#173D32]">Address</p>
                <p className="text-[#5E6258]">42 Mercer Row, SoHo, New York, NY 10013</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#B89B62]" />
              <div>
                <p className="font-semibold text-[#173D32]">Reservations Desk</p>
                <p className="text-[#5E6258]">+1 (212) 555-0190</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#B89B62]" />
              <div>
                <p className="font-semibold text-[#173D32]">Email</p>
                <p className="text-[#5E6258]">concierge@dinedesk.com</p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#B89B62]" />
              <div>
                <p className="font-semibold text-[#173D32]">Hours</p>
                <p className="text-[#5E6258]">Tue–Sun: 12:00–2:30 PM &amp; 5:30–10:30 PM</p>
              </div>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-7">
          {submittedMsg ? (
            <div className="rounded-sm border border-[#B89B62]/40 bg-white/80 p-10 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#B89B62]" />
              <h3 className="mt-4 font-display text-3xl text-[#173D32]">Message Sent</h3>
              <p className="mt-3 text-sm text-[#5E6258]">{submittedMsg}</p>
              <button
                onClick={() => setSubmittedMsg("")}
                className="mt-6 rounded-sm bg-[#173D32] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#F8F6F0]"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-sm border border-[#EAE4D8] bg-white/80 p-7 sm:p-9"
            >
              <h2 className="font-display text-3xl font-semibold text-[#173D32]">
                Send an Inquiry
              </h2>
              {error && (
                <p className="mt-4 rounded-sm border border-[#8b3a3a]/30 bg-[#8b3a3a]/10 px-4 py-2.5 text-sm text-[#7A3535]">
                  {error}
                </p>
              )}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                    Name
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                    Email
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                  />
                </div>
              </div>
              <div className="mt-4">
                <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                  Subject
                </label>
                <input
                  required
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Private dining for 10, tasting inquiry..."
                  className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                />
              </div>
              <div className="mt-4">
                <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                  Message
                </label>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2.5 text-sm outline-none focus:border-[#173D32]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="mt-6 w-full rounded-sm bg-[#173D32] px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#F8F6F0] transition hover:bg-[#102A22] disabled:opacity-50"
              >
                {submitting ? "Sending..." : "Send Message"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
