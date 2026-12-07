import { Link, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { useGetOrdersQuery } from "../app/apiSlice";
import { formatCurrency } from "../utils/formatCurrency";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import { getErrorMessage } from "../services/api";

export default function OrdersPage() {
  const location = useLocation();
  const orderConfirmed = Boolean(location.state?.orderConfirmed);
  const confirmedOrderId = location.state?.orderId;
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const isAdmin = isAuthenticated && user?.role === "admin";

  const {
    data: orders = [],
    isLoading,
    isError,
    error,
  } = useGetOrdersQuery(undefined, {
    skip: !isAuthenticated,
  });

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white p-8 rounded-xl border shadow-sm">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Order History</h1>
          <p className="text-gray-600 mb-6">
            Please sign in to view orders.
          </p>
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

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {isAdmin ? "Customer Orders" : "My Orders"}
          </h1>
          <p className="text-sm text-gray-500">
            {isAdmin
              ? "View all orders placed by customers"
              : "View your placed orders and order details"}
          </p>
        </div>
        <Link
          to="/products"
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          ← Back to Store
        </Link>
      </div>

      {orderConfirmed && (
        <div
          role="status"
          className="p-4 mb-6 text-sm text-green-800 bg-green-50 border border-green-200 rounded-xl"
        >
          <p className="font-semibold">Order confirmed!</p>
          <p className="text-xs text-green-700 mt-0.5">
            {confirmedOrderId
              ? `Order ${confirmedOrderId} has been placed with Cash on Delivery (COD).`
              : "Your order has been placed with Cash on Delivery (COD)."}
          </p>
        </div>
      )}

      {isLoading ? (
        <Loading message="Loading orders..." />
      ) : isError ? (
        <ErrorMessage message={getErrorMessage(error, "Failed to load orders.")} />
      ) : orders.length === 0 ? (
        <div className="bg-white p-10 text-center rounded-xl border">
          <p className="text-gray-500 text-lg mb-2">
            {isAdmin
              ? "No customer orders have been placed yet."
              : "You have not placed any orders yet."}
          </p>
          <Link
            to="/products"
            className="inline-block mt-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order._id} className="bg-white border rounded-xl p-5 shadow-sm">
              {/* Order Header */}
              <div className="flex flex-wrap justify-between items-center gap-3 pb-3 mb-3 border-b">
                <div>
                  <p className="text-xs text-gray-500">Order ID</p>
                  <p className="text-sm font-mono font-semibold text-gray-800">{order._id}</p>
                </div>

                {isAdmin && order.user && (
                  <div>
                    <p className="text-xs text-gray-500">Customer</p>
                    <p className="text-sm font-medium text-gray-800">
                      {order.user.name || "Customer"}{" "}
                      <span className="text-xs text-gray-500">({order.user.email})</span>
                    </p>
                  </div>
                )}

                <div>
                  <p className="text-xs text-gray-500">Placed On</p>
                  <p className="text-sm text-gray-800">
                    {order.createdAt ? new Date(order.createdAt).toLocaleString() : "-"}
                  </p>
                </div>

                <div>
                  <span className="inline-block bg-green-100 text-green-700 text-xs font-semibold px-2.5 py-1 rounded-full">
                    {order.status || "Confirmed"}
                  </span>
                </div>
              </div>

              {/* Order Items */}
              <div className="space-y-2 mb-3">
                {order.items.map((item, idx) => (
                  <div
                    key={item._id || idx}
                    className="flex justify-between items-center text-sm text-gray-700"
                  >
                    <span>
                      {item.name} × <strong className="font-semibold">{item.quantity}</strong>
                    </span>
                    <span className="font-medium">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Delivery & Payment Details */}
              <div className="py-3 border-t text-xs text-gray-600 bg-slate-50 rounded-lg px-3 mb-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                {order.shippingAddress?.fullName ? (
                  <div className="space-y-0.5">
                    <p>
                      <span className="font-semibold text-gray-700">Deliver to: </span>
                      {order.shippingAddress.fullName} ({order.shippingAddress.phone})
                    </p>
                    <p>
                      <span className="font-semibold text-gray-700">Address: </span>
                      {order.shippingAddress.address}, {order.shippingAddress.city}
                    </p>
                    {order.shippingAddress.notes && (
                      <p>
                        <span className="font-semibold text-gray-700">Note: </span>
                        {order.shippingAddress.notes}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-400 italic">
                    No delivery address recorded on this order.
                  </p>
                )}

                <div className="sm:text-right shrink-0">
                  <span className="font-semibold text-gray-700">Payment: </span>
                  <span className="font-medium text-gray-900">
                    {order.paymentMethod || "COD"}
                  </span>
                </div>
              </div>

              {/* Order Total */}
              <div className="pt-3 border-t flex justify-between items-center">
                <span className="text-sm font-medium text-gray-600">Total Amount</span>
                <span className="text-lg font-bold text-gray-900">
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
