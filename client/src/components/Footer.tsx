import { Link } from "react-router-dom";
import { MapPin, Phone, Clock, Mail } from "lucide-react";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="border-t border-[#B89B62]/20 bg-[#102A22] text-[#F8F6F0]">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-1">
            <Logo inverted />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-[#F8F6F0]/70">
              Contemporary fine dining rooted in seasonal coastal sourcing, quiet
              hospitality, and architectural warmth.
            </p>
            <div className="mt-6 h-px w-16 bg-[#B89B62]/60" />
          </div>

          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B89B62]">
              Explore
            </h4>
            <ul className="mt-5 space-y-3 text-sm text-[#F8F6F0]/75">
              <li>
                <Link to="/menu" className="transition hover:text-[#B89B62]">
                  Culinary Collection
                </Link>
              </li>
              <li>
                <Link to="/reservations" className="transition hover:text-[#B89B62]">
                  Reserve a Table
                </Link>
              </li>
              <li>
                <Link to="/orders" className="transition hover:text-[#B89B62]">
                  Track an Order
                </Link>
              </li>
              <li>
                <Link to="/about" className="transition hover:text-[#B89B62]">
                  Our Heritage
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition hover:text-[#B89B62]">
                  Private Dining & Contact
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B89B62]">
              Hours of Service
            </h4>
            <ul className="mt-5 space-y-3 text-sm text-[#F8F6F0]/75">
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#B89B62]" />
                <div>
                  <p className="text-[#F8F6F0]">Lunch Service</p>
                  <p className="text-xs text-[#F8F6F0]/60">Tue – Sun: 12:00 PM – 2:30 PM</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#B89B62]" />
                <div>
                  <p className="text-[#F8F6F0]">Dinner Tasting</p>
                  <p className="text-xs text-[#F8F6F0]/60">Tue – Sun: 5:30 PM – 10:30 PM</p>
                </div>
              </li>
              <li className="text-xs italic text-[#F8F6F0]/50">
                Closed Mondays for cellar curation & sourcing.
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B89B62]">
              Concierge
            </h4>
            <ul className="mt-5 space-y-3 text-sm text-[#F8F6F0]/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B89B62]" />
                <span>42 Mercer Row, SoHo, New York, NY 10013</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#B89B62]" />
                <span>+1 (212) 555-0190</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#B89B62]" />
                <span>concierge@dinedesk.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-[#F8F6F0]/10 pt-8 text-xs text-[#F8F6F0]/50 sm:flex-row">
          <p>© {new Date().getFullYear()} DineDesk Hospitality Group. All rights reserved.</p>
          <p>
            Ordering platform powered by safe{" "}
            <span className="text-[#B89B62]">Demo Payment Mode</span> — no real cards charged.
          </p>
        </div>
      </div>
    </footer>
  );
}
