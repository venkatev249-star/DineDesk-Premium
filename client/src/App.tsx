import { useEffect } from "react";
import { BrowserRouter, Route, Routes, useLocation, Link } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { ToastProvider } from "@/context/ToastContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BagDrawer } from "@/components/BagDrawer";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { HomePage } from "@/pages/HomePage";
import { MenuPage } from "@/pages/MenuPage";
import { ReservationsPage } from "@/pages/ReservationsPage";
import { CartPage } from "@/pages/CartPage";
import { CheckoutPage } from "@/pages/CheckoutPage";
import { OrdersPage } from "@/pages/OrdersPage";
import { AboutPage } from "@/pages/AboutPage";
import { ContactPage } from "@/pages/ContactPage";
import { LoginPage, RegisterPage } from "@/pages/AuthPages";
import { CustomerDashboardPage } from "@/pages/CustomerDashboardPage";
import { AdminDashboardPage } from "@/pages/AdminDashboardPage";
import { KitchenDashboardPage } from "@/pages/KitchenDashboardPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-6 py-28 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#967C48]">
        Page Not Found
      </p>
      <h1 className="mt-3 font-display text-5xl font-semibold text-[#173D32]">404</h1>
      <p className="mt-4 text-sm text-[#5E6258]">
        The page you requested could not be found. Allow us to guide you back to the dining room.
      </p>
      <Link
        to="/"
        className="mt-8 inline-block rounded-sm bg-[#173D32] px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#F8F6F0]"
      >
        Return Home
      </Link>
    </div>
  );
}

function LayoutShell() {
  const { pathname } = useLocation();
  const isFullConsole = pathname.startsWith("/admin") || pathname.startsWith("/kitchen");

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F6F0] text-[#242722]">
      <Navbar />
      <BagDrawer />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/reservations" element={<ReservationsPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <CustomerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={["admin"]}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/kitchen"
            element={
              <ProtectedRoute roles={["kitchen", "admin"]}>
                <KitchenDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {!isFullConsole && <Footer />}
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <LayoutShell />
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
