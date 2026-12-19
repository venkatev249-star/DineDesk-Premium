import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck, ChefHat, User, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.name.split(" ")[0]}.`);
      if (from) {
        navigate(from, { replace: true });
      } else if (user.role === "admin") {
        navigate("/admin", { replace: true });
      } else if (user.role === "kitchen") {
        navigate("/kitchen", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError("");
  };

  return (
    <div className="grid min-h-[calc(100vh-80px)] lg:grid-cols-12">
      <div className="relative hidden lg:col-span-6 lg:block">
        <img
          src="/images/hero-dining.jpg"
          alt="DineDesk luxury dining room"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#102A22]/85 via-[#102A22]/30 to-[#102A22]/40" />
        <div className="absolute bottom-14 left-12 right-12 text-[#F8F6F0]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B89B62]">
            DineDesk Membership
          </p>
          <h2 className="mt-3 font-display text-4xl font-medium leading-tight">
            Seamless reservations, curated orders, and personalized hospitality.
          </h2>
        </div>
      </div>

      <div className="flex flex-col justify-center bg-[#F8F6F0] px-6 py-14 sm:px-12 lg:col-span-6 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#967C48]">
            Welcome Back
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#173D32]">
            Sign In
          </h1>
          <p className="mt-2 text-sm text-[#5E6258]">
            New to DineDesk?{" "}
            <Link to="/register" className="font-semibold text-[#173D32] underline">
              Create a guest account
            </Link>
          </p>

          {error && (
            <div className="mt-5 rounded-sm border border-[#8b3a3a]/30 bg-[#8b3a3a]/10 px-4 py-3 text-sm text-[#7A3535]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-white/80 px-4 py-3 text-sm outline-none focus:border-[#173D32]"
              />
            </div>
            <div>
              <label
                htmlFor="login-password"
                className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-white/80 px-4 py-3 text-sm outline-none focus:border-[#173D32]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-sm bg-[#173D32] px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#F8F6F0] transition hover:bg-[#102A22] disabled:opacity-50"
            >
              {submitting ? "Signing In..." : "Sign In"}
              <ArrowRight className="h-4 w-4 text-[#B89B62]" />
            </button>
          </form>

          {/* Optional Demo Role Shortcuts */}
          <div className="mt-9 rounded-sm border border-[#D9D0BE] bg-[#EAE4D8]/50 p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#967C48]">
              Demo Access Accounts (Click to Autofill)
            </p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo("claire@example.com", "GuestPass!2026")}
                className="flex flex-col items-center gap-1 rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-2 py-2.5 text-[11px] font-medium text-[#173D32] transition hover:border-[#173D32]"
              >
                <User className="h-4 w-4 text-[#B89B62]" />
                Customer
              </button>
              <button
                type="button"
                onClick={() => fillDemo("kitchen@dinedesk.com", "KitchenPass!2026")}
                className="flex flex-col items-center gap-1 rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-2 py-2.5 text-[11px] font-medium text-[#173D32] transition hover:border-[#173D32]"
              >
                <ChefHat className="h-4 w-4 text-[#B89B62]" />
                Kitchen
              </button>
              <button
                type="button"
                onClick={() => fillDemo("admin@dinedesk.com", "AdminPass!2026")}
                className="flex flex-col items-center gap-1 rounded-sm border border-[#D9D0BE] bg-[#F8F6F0] px-2 py-2.5 text-[11px] font-medium text-[#173D32] transition hover:border-[#173D32]"
              >
                <ShieldCheck className="h-4 w-4 text-[#B89B62]" />
                Admin
              </button>
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-[#5E6258]">
              Replace seeded demo accounts before launching in production.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await register({ name, email, password, phone });
      showToast(`Welcome to DineDesk, ${user.name.split(" ")[0]}!`);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100vh-80px)] lg:grid-cols-12">
      <div className="relative hidden lg:col-span-6 lg:block">
        <img
          src="/images/story-chef.jpg"
          alt="DineDesk chef plating seasonal dish"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#102A22]/85 via-[#102A22]/30 to-[#102A22]/40" />
        <div className="absolute bottom-14 left-12 right-12 text-[#F8F6F0]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#B89B62]">
            Join Our Table
          </p>
          <h2 className="mt-3 font-display text-4xl font-medium leading-tight">
            Save dietary preferences, track orders live, and manage reservations effortlessly.
          </h2>
        </div>
      </div>

      <div className="flex flex-col justify-center bg-[#F8F6F0] px-6 py-14 sm:px-12 lg:col-span-6 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#967C48]">
            Guest Account
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-[#173D32]">
            Create Account
          </h1>
          <p className="mt-2 text-sm text-[#5E6258]">
            Already registered?{" "}
            <Link to="/login" className="font-semibold text-[#173D32] underline">
              Sign in here
            </Link>
          </p>

          {error && (
            <div className="mt-5 rounded-sm border border-[#8b3a3a]/30 bg-[#8b3a3a]/10 px-4 py-3 text-sm text-[#7A3535]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Claire Ashford"
                className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-white/80 px-4 py-3 text-sm outline-none focus:border-[#173D32]"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="claire@example.com"
                className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-white/80 px-4 py-3 text-sm outline-none focus:border-[#173D32]"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                Phone Number (Optional)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (212) 555-0190"
                className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-white/80 px-4 py-3 text-sm outline-none focus:border-[#173D32]"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#173D32]">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters with a number"
                className="mt-1.5 w-full rounded-sm border border-[#D9D0BE] bg-white/80 px-4 py-3 text-sm outline-none focus:border-[#173D32]"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-sm bg-[#173D32] px-6 py-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#F8F6F0] transition hover:bg-[#102A22] disabled:opacity-50"
            >
              {submitting ? "Creating Account..." : "Create Account"}
              <ArrowRight className="h-4 w-4 text-[#B89B62]" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
