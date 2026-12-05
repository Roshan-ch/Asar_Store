import { useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
  useGetCartQuery,
  useDeleteCartItemMutation,
  useUpdateCartItemMutation,
  useCreateOrderMutation,
} from "../app/apiSlice";
import { formatCurrency } from "../utils/formatCurrency";
import Loading from "./Loading";
import ErrorMessage from "./ErrorMessage";
import { getErrorMessage } from "../services/api";

const FALLBACK_IMAGE = "https://placehold.co/100x100?text=No+Image";

export default function Cart({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.auth);

  // Local state for smooth UI quantity adjustment
  const [quantities, setQuantities] = useState({});
  const [actionError, setActionError] = useState("");

  // RTK Query: fetch cart data
  const {
    data: cartItems = [],
    isLoading,
    isError,
    error,
  } = useGetCartQuery(undefined, {
    skip: !isOpen || !isAuthenticated,
  });

  // RTK Query mutations
  const [deleteCartItem, { isLoading: isDeleting }] = useDeleteCartItemMutation();
  const [updateCartItem] = useUpdateCartItemMutation();
  const [createOrder, { isLoading: isPlacingOrder }] = useCreateOrderMutation();

  if (!isOpen) return null;

  // Handle direct delete
  const handleDelete = async (cartItemId) => {
    setActionError("");
    try {
      await deleteCartItem(cartItemId).unwrap();
    } catch (err) {
      setActionError(getErrorMessage(err, "Failed to delete cart item."));
    }
  };

  // Handle + and - quantity changes
  const handleQuantityChange = async (item, newQuantity) => {
    if (newQuantity < 1) return;
    setActionError("");

    const previousQty = quantities[item._id] ?? (Number(item.quantity) || 1);

    setQuantities((prev) => ({
      ...prev,
      [item._id]: newQuantity,
    }));

    try {
      await updateCartItem({ id: item._id, quantity: newQuantity }).unwrap();
    } catch (err) {
      setQuantities((prev) => ({
        ...prev,
        [item._id]: previousQty,
      }));
      setActionError(getErrorMessage(err, "Failed to update quantity."));
    }
  };

  // Handle placing an order from the cart
  const handleCheckout = async () => {
    setActionError("");
    try {
      await createOrder().unwrap();
      setQuantities({});
      onClose();
      navigate("/orders");
    } catch (err) {
      setActionError(getErrorMessage(err, "Failed to place order."));
    }
  };

  // Calculate cart subtotal dynamically based on current quantities
  const subtotal = Array.isArray(cartItems)
    ? cartItems.reduce((total, item) => {
        const product = item.product || item;
        const price = Number(product.price) || 0;
        const currentQty = quantities[item._id] ?? (Number(item.quantity) || 1);
        return total + price * currentQty;
      }, 0)
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
      <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col p-6 overflow-y-auto">
        {/* Drawer Header */}
        <div className="flex items-center justify-between pb-4 border-b">
          <h2 className="text-xl font-bold text-gray-800">Your Shopping Cart</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-500 hover:text-gray-800 p-1 text-lg font-bold"
            aria-label="Close cart"
          >
            ✕
          </button>
        </div>

        {/* Action Error Banner */}
        <div className="mt-3">
          <ErrorMessage message={actionError} />
        </div>

        {/* Not Logged In State */}
        {!isAuthenticated ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
            <p className="text-gray-600 mb-4">Please log in to view and manage your cart.</p>
            <Link
              to="/login"
              onClick={onClose}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Sign In
            </Link>
          </div>
        ) : isLoading ? (
          <Loading message="Loading cart items..." />
        ) : isError ? (
          <div className="mt-4">
            <ErrorMessage message={getErrorMessage(error, "Could not load cart.")} />
          </div>
        ) : cartItems.length === 0 ? (
          /* Empty Cart State */
          <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
            <p className="text-gray-500 text-base mb-2">Your cart is empty.</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 text-sm text-blue-600 hover:underline"
            >
              Browse products
            </button>
          </div>
        ) : (
          /* Cart Items List */
          <div className="flex-1 overflow-y-auto py-4 space-y-4">
            {cartItems.map((item, index) => {
              const product = item.product || item;
              const price = Number(product.price) || 0;
              const currentQty =
                quantities[item._id] ?? (Number(item.quantity) || 1);
              const lineTotal = price * currentQty;

              return (
                <div
                  key={item._id || index}
                  className="flex gap-4 p-3 border rounded-lg bg-gray-50 items-center"
                >
                  {/* Product Image */}
                  <img
                    src={product.image || FALLBACK_IMAGE}
                    alt={product.name || "Product"}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = FALLBACK_IMAGE;
                    }}
                    className="w-16 h-16 object-contain rounded-md bg-white border p-1"
                  />

                  {/* Product Details & Controls */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">
                      {product.name || "Unnamed Product"}
                    </h3>
                    <p className="text-xs text-gray-500">
                      Price: {formatCurrency(price)}
                    </p>

                    {/* Quantity controls (+ / -) & direct Delete button */}
                    <div className="flex items-center gap-3 mt-2">
                      <div className="flex items-center border border-gray-300 rounded bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            handleQuantityChange(item, currentQty - 1)
                          }
                          disabled={currentQty <= 1}
                          className="px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-40 font-bold"
                          title="Decrease quantity"
                        >
                          -
                        </button>
                        <span className="px-2.5 text-xs font-semibold text-gray-800">
                          {currentQty}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleQuantityChange(item, currentQty + 1)
                          }
                          className="px-2 py-0.5 text-xs text-gray-600 hover:bg-gray-100 font-bold"
                          title="Increase quantity"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDelete(item._id)}
                        disabled={isDeleting}
                        className="text-xs font-medium text-red-600 hover:text-red-800 hover:underline disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {/* Line Total */}
                  <div className="text-right">
                    <span className="font-bold text-gray-900">
                      {formatCurrency(lineTotal)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer with Subtotal & Checkout */}
        {isAuthenticated && cartItems.length > 0 && (
          <div className="pt-4 border-t mt-auto">
            <div className="flex justify-between items-center mb-4">
              <span className="text-base font-medium text-gray-600">Subtotal:</span>
              <span className="text-xl font-bold text-gray-900">
                {formatCurrency(subtotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCheckout}
              disabled={isPlacingOrder}
              className="w-full py-2.5 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 disabled:opacity-50 transition"
            >
              {isPlacingOrder ? "Placing Order..." : "Place Order"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
