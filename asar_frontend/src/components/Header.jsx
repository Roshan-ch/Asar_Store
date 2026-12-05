import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { clearUser } from "../app/authSlice";
import { useGetCartQuery, useLogoutMutation } from "../app/apiSlice";

export default function Header({ onOpenCart }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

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

  return (
    <header className="border-b bg-white shadow-sm sticky top-0 z-20">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <Link to="/products" className="text-xl font-bold text-blue-600 tracking-tight">
          ASAR Store
        </Link>

        {/* Right side navigation & user controls */}
        <div className="flex items-center gap-3">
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
              <span className="text-sm text-gray-700 hidden sm:inline">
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
