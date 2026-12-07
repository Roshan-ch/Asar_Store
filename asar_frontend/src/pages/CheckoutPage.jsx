import { useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { useGetCartQuery, useCreateOrderMutation } from "../app/apiSlice";
import { formatCurrency } from "../utils/formatCurrency";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import { getErrorMessage } from "../services/api";

const FALLBACK_IMAGE = "https://placehold.co/100x100?text=No+Image";

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const isAdmin = isAuthenticated && user?.role === "admin";

  const {
    data: cartItems = [],
    isLoading,
    isError,
    error,
  } = useGetCartQuery(undefined, {
    skip: !isAuthenticated || isAdmin,
  });

  const [createOrder, { isLoading: isPlacingOrder }] = useCreateOrderMutation();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    defaultValues: {
      fullName: user?.name || "",
      phone: "",
      address: "",
      city: "",
      notes: "",
    },
    mode: "onBlur",
  });

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white p-8 rounded-xl border shadow-sm">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Checkout</h1>
          <p className="text-gray-600 mb-6">Please sign in to complete your order.</p>
          <Link
            to="/login"
            className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white p-8 rounded-xl border shadow-sm">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Checkout Unavailable</h1>
          <p className="text-gray-600 mb-6">
            Admin accounts cannot place customer orders.
          </p>
          <Link
            to="/products"
            className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700"
          >
            Back to Store
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <Loading message="Loading checkout..." />;
  }

  if (isError) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <ErrorMessage message={getErrorMessage(error, "Could not load cart for checkout.")} />
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white p-8 rounded-xl border shadow-sm">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Your Cart is Empty</h1>
          <p className="text-gray-600 mb-6">
            Add some products to your cart before proceeding to checkout.
          </p>
          <Link
            to="/products"
            className="px-5 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700"
          >
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  const subtotal = cartItems.reduce((total, item) => {
    const product = item.product || item;
    const price = Number(product.price) || 0;
    const qty = Number(item.quantity) || 1;
    return total + price * qty;
  }, 0);

  const onSubmit = async (data) => {
    try {
      const response = await createOrder({
        fullName: data.fullName.trim(),
        phone: data.phone.trim(),
        address: data.address.trim(),
        city: data.city.trim(),
        notes: data.notes ? data.notes.trim() : "",
      }).unwrap();

      navigate("/orders", {
        state: {
          orderConfirmed: true,
          orderId: response?.data?._id,
        },
      });
    } catch (err) {
      setError("root.serverError", {
        type: "server",
        message: getErrorMessage(err, "Failed to place order."),
      });
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Checkout</h1>
          <p className="text-sm text-gray-500">
            Enter your delivery details and confirm your order
          </p>
        </div>
        <Link to="/products" className="text-sm font-medium text-blue-600 hover:underline">
          ← Continue Shopping
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Delivery Information Form */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="lg:col-span-7 bg-white border rounded-xl p-6 shadow-sm space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b">
            <h2 className="text-lg font-bold text-gray-900">Delivery Information</h2>
            {user?.email && (
              <span className="text-xs text-gray-500">
                Account: <strong className="text-gray-700">{user.email}</strong>
              </span>
            )}
          </div>

          {errors.root?.serverError && (
            <ErrorMessage message={errors.root.serverError.message} />
          )}

          {/* Full Name */}
          <div>
            <label htmlFor="checkoutFullName" className="block text-sm font-medium text-gray-700 mb-1">
              Full Name *
            </label>
            <input
              id="checkoutFullName"
              type="text"
              placeholder="e.g. Aarav Sharma"
              className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              {...register("fullName", {
                required: "Full name is required",
                minLength: {
                  value: 2,
                  message: "Full name must be at least 2 characters",
                },
              })}
            />
            {errors.fullName && (
              <p role="alert" className="text-xs text-red-600 mt-1">
                {errors.fullName.message}
              </p>
            )}
          </div>

          {/* Phone Number */}
          <div>
            <label htmlFor="checkoutPhone" className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number *
            </label>
            <input
              id="checkoutPhone"
              type="tel"
              placeholder="e.g. 98XXXXXXXX"
              className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              {...register("phone", {
                required: "Phone number is required",
                pattern: {
                  value: /^[0-9+\-\s()]{7,20}$/,
                  message: "Please enter a valid phone number",
                },
              })}
            />
            {errors.phone && (
              <p role="alert" className="text-xs text-red-600 mt-1">
                {errors.phone.message}
              </p>
            )}
          </div>

          {/* Address & City */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="checkoutAddress" className="block text-sm font-medium text-gray-700 mb-1">
                Address *
              </label>
              <input
                id="checkoutAddress"
                type="text"
                placeholder="Street, Ward, Area"
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                {...register("address", {
                  required: "Delivery address is required",
                  minLength: {
                    value: 4,
                    message: "Address must be at least 4 characters",
                  },
                })}
              />
              {errors.address && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {errors.address.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="checkoutCity" className="block text-sm font-medium text-gray-700 mb-1">
                City *
              </label>
              <input
                id="checkoutCity"
                type="text"
                placeholder="e.g. Kathmandu"
                className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                {...register("city", {
                  required: "City is required",
                  minLength: {
                    value: 2,
                    message: "City must be at least 2 characters",
                  },
                })}
              />
              {errors.city && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {errors.city.message}
                </p>
              )}
            </div>
          </div>

          {/* Optional Notes */}
          <div>
            <label htmlFor="checkoutNotes" className="block text-sm font-medium text-gray-700 mb-1">
              Delivery Note (optional)
            </label>
            <textarea
              id="checkoutNotes"
              rows="2"
              placeholder="Landmark or delivery instructions..."
              className="w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              {...register("notes", {
                maxLength: {
                  value: 300,
                  message: "Note cannot exceed 300 characters",
                },
              })}
            />
            {errors.notes && (
              <p role="alert" className="text-xs text-red-600 mt-1">
                {errors.notes.message}
              </p>
            )}
          </div>

          {/* Payment Method Display */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1">
              Payment Method
            </p>
            <p className="text-sm font-semibold text-gray-900">
              COD (Cash on Delivery)
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              Pay with cash when your order arrives.
            </p>
          </div>

          <button
            type="submit"
            disabled={isPlacingOrder}
            className="w-full py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {isPlacingOrder ? "Placing Order..." : "Place Order"}
          </button>
        </form>

        {/* Order Summary */}
        <div className="lg:col-span-5 bg-white border rounded-xl p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-gray-900 pb-3 border-b">Order Summary</h2>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {cartItems.map((item, idx) => {
              const product = item.product || item;
              const price = Number(product.price) || 0;
              const qty = Number(item.quantity) || 1;
              return (
                <div key={item._id || idx} className="flex items-center gap-3">
                  <img
                    src={product.image || FALLBACK_IMAGE}
                    alt={product.name || "Product"}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = FALLBACK_IMAGE;
                    }}
                    className="w-12 h-12 object-contain rounded border bg-white p-1 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {product.name || "Unnamed Product"}
                    </p>
                    <p className="text-xs text-gray-500">
                      {qty} × {formatCurrency(price)}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                    {formatCurrency(price * qty)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t space-y-2">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Payment</span>
              <span className="font-medium text-gray-900">COD</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t">
              <span className="text-base font-semibold text-gray-800">Total</span>
              <span className="text-xl font-bold text-gray-900">
                {formatCurrency(subtotal)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
