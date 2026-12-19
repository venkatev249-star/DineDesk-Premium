import { Link, NavLink, useNavigate } from "react-router-dom";
import { Menu, ShoppingBag, User, X, ChefHat, ShieldCheck, LogOut } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { Logo } from "./Logo";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";

const NAV_LINKS = [
  { to: "/", label: "Home" },
  { to: "/menu", label: "Menu" },
  { to: "/reservations", label: "Reservations" },
  { to: "/orders", label: "Orders" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { user, logout } = useAuth();
  const { cart, openDrawer } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    setMobileOpen(false);
    showToast("You have been signed out.");
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#EAE4D8] bg-[#F8F6F0]/95 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
        <Link to="/" onClick={() => setMobileOpen(false)} aria-label="DineDesk Home">
          <Logo />
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) =>
                `relative py-1 text-[13px] font-medium uppercase tracking-[0.14em] transition-colors ${
                  isActive
                    ? "text-[#173D32] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-[#B89B62]"
                    : "text-[#5E6258] hover:text-[#173D32]"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop Right Actions */}
        <div className="flex items-center gap-3 sm:gap-4">
          {/* Role shortcuts */}
          {user?.role === "admin" && (
            <Link
              to="/admin"
              className="hidden items-center gap-1.5 rounded-sm border border-[#B89B62]/50 bg-[#EAE4D8]/60 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#173D32] transition hover:bg-[#173D32] hover:text-[#F8F6F0] xl:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#B89B62]" />
              Admin
            </Link>
          )}
          {(user?.role === "kitchen" || user?.role === "admin") && (
            <Link
              to="/kitchen"
              className="hidden items-center gap-1.5 rounded-sm border border-[#173D32]/25 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#173D32] transition hover:bg-[#173D32] hover:text-[#F8F6F0] xl:inline-flex"
            >
              <ChefHat className="h-3.5 w-3.5" />
              Kitchen
            </Link>
          )}

          {/* Sign In / Account Dropdown */}
          {user ? (
            <div className="relative hidden sm:block" ref={dropdownRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-3.5 py-2 text-[12px] font-medium tracking-[0.06em] text-[#242722] transition hover:border-[#173D32]"
              >
                <User className="h-3.5 w-3.5 text-[#B89B62]" />
                <span className="max-w-[110px] truncate">{user.name.split(" ")[0]}</span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] py-2 shadow-xl">
                  <div className="border-b border-[#EAE4D8] px-4 pb-2.5 pt-1">
                    <p className="text-sm font-medium text-[#173D32]">{user.name}</p>
                    <p className="truncate text-xs text-[#5E6258]">{user.email}</p>
                    <span className="mt-1 inline-block rounded-sm bg-[#EAE4D8] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#173D32]">
                      {user.role}
                    </span>
                  </div>
                  <Link
                    to="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#242722] transition hover:bg-[#EAE4D8]/60"
                  >
                    <User className="h-4 w-4 text-[#B89B62]" />
                    Customer Dashboard
                  </Link>
                  {user.role === "admin" && (
                    <Link
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#242722] transition hover:bg-[#EAE4D8]/60"
                    >
                      <ShieldCheck className="h-4 w-4 text-[#B89B62]" />
                      Admin Console
                    </Link>
                  )}
                  {(user.role === "kitchen" || user.role === "admin") && (
                    <Link
                      to="/kitchen"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#242722] transition hover:bg-[#EAE4D8]/60"
                    >
                      <ChefHat className="h-4 w-4 text-[#B89B62]" />
                      Kitchen Display
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="mt-1 flex w-full items-center gap-2.5 border-t border-[#EAE4D8] px-4 py-2 text-left text-sm text-[#7A3535] transition hover:bg-[#EAE4D8]/60"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden items-center gap-1.5 px-2 py-2 text-[12px] font-medium uppercase tracking-[0.14em] text-[#242722] transition hover:text-[#173D32] sm:inline-flex"
            >
              Sign In
            </Link>
          )}

          {/* Shopping Bag */}
          <button
            onClick={openDrawer}
            aria-label={`Shopping bag with ${cart.itemCount} items`}
            className="relative flex items-center gap-2 rounded-sm bg-[#173D32] px-3.5 py-2 text-[12px] font-medium uppercase tracking-[0.12em] text-[#F8F6F0] transition hover:bg-[#102A22]"
          >
            <ShoppingBag className="h-4 w-4 text-[#B89B62]" />
            <span className="hidden sm:inline">Bag</span>
            <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#B89B62] px-1 text-[11px] font-semibold text-[#173D32]">
              {cart.itemCount}
            </span>
          </button>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="inline-flex items-center justify-center rounded-sm border border-[#D9D0BE] p-2 text-[#173D32] transition hover:bg-[#EAE4D8] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#EAE4D8] bg-[#F8F6F0] px-6 py-6 lg:hidden">
          <nav className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === "/"}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `border-b border-[#EAE4D8]/80 pb-2.5 text-sm font-medium uppercase tracking-[0.16em] ${
                    isActive ? "text-[#173D32]" : "text-[#5E6258]"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-5 flex flex-col gap-2.5">
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-sm border border-[#173D32] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#173D32]"
                >
                  <User className="h-4 w-4" />
                  Dashboard ({user.name.split(" ")[0]})
                </Link>
                {user.role === "admin" && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-sm bg-[#EAE4D8] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#173D32]"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#B89B62]" />
                    Admin Console
                  </Link>
                )}
                {(user.role === "kitchen" || user.role === "admin") && (
                  <Link
                    to="/kitchen"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-sm bg-[#173D32] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#F8F6F0]"
                  >
                    <ChefHat className="h-4 w-4 text-[#B89B62]" />
                    Kitchen Display
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="mt-1 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#7A3535]"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-sm border border-[#173D32] px-4 py-2.5 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#173D32]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-sm bg-[#173D32] px-4 py-2.5 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#F8F6F0]"
                >
                  Join
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
