import { useState } from "react";
import { Routes, Route, Navigate, Link } from "react-router-dom";
import { useSelector } from "react-redux";
import Header from "./components/Header";
import Cart from "./components/Cart";
import HomePage from "./pages/HomePage";
import ProductsPage from "./pages/ProductsPage";
import ProductDetailsPage from "./pages/ProductDetailsPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import OrdersPage from "./pages/OrdersPage";
import CheckoutPage from "./pages/CheckoutPage";

const CURRENT_YEAR = new Date().getFullYear();

export default function App() {
  // UI state for the cart drawer
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { isAuthenticated } = useSelector((state) => state.auth);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* Top Navigation Header */}
      <Header onOpenCart={() => setIsCartOpen(true)} />

      {/* Cart Drawer / Slide-over */}
      <Cart isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />

      {/* Main Content Area */}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:id" element={<ProductDetailsPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-500">
          <div className="flex items-center gap-4">
            <span className="font-bold text-gray-800">ASAR Store</span>
            <Link to="/products" className="hover:text-blue-600">
              Products
            </Link>
            {isAuthenticated ? (
              <Link to="/orders" className="hover:text-blue-600">
                Orders
              </Link>
            ) : (
              <Link to="/login" className="hover:text-blue-600">
                Sign In
              </Link>
            )}
          </div>
          <span>© {CURRENT_YEAR} ASAR Store</span>
        </div>
      </footer>
    </div>
  );
}
