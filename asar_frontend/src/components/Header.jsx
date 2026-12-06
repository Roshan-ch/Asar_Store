import { useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { clearUser } from "../app/authSlice";
import { useGetCartQuery, useLogoutMutation } from "../app/apiSlice";

function HeaderSearchForm({ initialQuery }) {
  const navigate = useNavigate();
  const [headerSearch, setHeaderSearch] = useState(initialQuery);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = headerSearch.trim();
    if (trimmed) {
      navigate(`/products?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/products");
    }
  };

  return (
    <form
      onSubmit={handleSearchSubmit}
      className="order-3 sm:order-2 w-full sm:w-auto sm:flex-1 sm:max-w-md relative"
    >
      <label htmlFor="header-search" className="sr-only">
        Search products
      </label>
      <input
        id="header-search"
        type="text"
        value={headerSearch}
        onChange={(e) => setHeaderSearch(e.target.value)}
        placeholder="Search products..."
        className="w-full pl-9 pr-3 py-1.5 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      </button>
    </form>
  );
}

export default function Header({ onOpenCart }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const urlQuery = new URLSearchParams(location.search).get("q") || "";

  // Get current user from Redux auth state
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const isAdmin = isAuthenticated && user?.role === "admin";

  // Fetch cart only for logged-in customers (not admins)
  const { data: cartItems = [] } = useGetCartQuery(undefined, {
    skip: !isAuthenticated || isAdmin,
  });

  const [logout] = useLogoutMutation();

  // Calculate total items in the cart
  const cartCount = Array.isArray(cartItems)
    ? cartItems.reduce((sum, item) => sum + (item.quantity || 1), 0)
    : 0;

  // Handle logout button click
  const handleLogout = async () => {
    try {
      await logout().unwrap();
    } catch {
      // Clear local state even if request fails
    }
    dispatch(clearUser());
    navigate("/login");
  };

  const navLinkClass = ({ isActive }) =>
    `px-2.5 py-1.5 text-sm font-medium rounded-md transition ${
      isActive ? "text-blue-600 bg-blue-50" : "text-gray-700 hover:text-blue-600 hover:bg-gray-50"
    }`;

  return (
    <header className="border-b bg-white shadow-sm sticky top-0 z-20">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Brand / Logo */}
        <Link to="/" className="text-xl font-bold text-blue-600 tracking-tight shrink-0">
          ASAR Store
        </Link>

        {/* Search Bar */}
        <HeaderSearchForm key={urlQuery} initialQuery={urlQuery} />

        {/* Right side navigation & user controls */}
        <div className="order-2 sm:order-3 flex items-center gap-2 sm:gap-3 flex-wrap">
          <nav className="flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/products" className={navLinkClass}>
              Products
            </NavLink>
          </nav>

          {isAuthenticated ? (
            <>
              {/* Admin sees Customer Orders; Customers see My Orders + Cart */}
              {isAdmin ? (
                <Link
                  to="/orders"
                  className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:text-blue-600 border border-gray-200 rounded-md hover:bg-gray-50"
                >
                  Customer Orders
                </Link>
              ) : (
                <>
                  <Link
                    to="/orders"
                    className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:text-blue-600 border border-gray-200 rounded-md hover:bg-gray-50"
                  >
                    My Orders
                  </Link>

                  <button
                    type="button"
                    onClick={onOpenCart}
                    className="relative px-3 py-1.5 text-sm font-medium border border-gray-300 rounded-md hover:bg-gray-50 flex items-center gap-1.5"
                  >
                    <span>Cart</span>
                    <span className="bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full font-bold">
                      {cartCount}
                    </span>
                  </button>
                </>
              )}

              {/* User greeting */}
              <span className="text-sm text-gray-700 hidden lg:inline">
                Hello, <strong className="font-semibold">{user?.name || "User"}</strong>
              </span>

              {/* Logout button */}
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 text-sm font-medium text-red-600 border border-red-200 rounded-md hover:bg-red-50"
              >
                Logout
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:text-blue-600"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-3 py-1.5 text-sm font-medium bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
