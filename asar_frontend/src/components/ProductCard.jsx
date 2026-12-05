import { useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { formatCurrency } from "../utils/formatCurrency";

const FALLBACK_IMAGE = "https://placehold.co/400x300?text=No+Image+Available";

export default function ProductCard({
  product,
  onEdit,
  onDelete,
  onAddToCart,
  isAddingToCart,
}) {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const isAdmin = isAuthenticated && user?.role === "admin";
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Extract category name if populated as an object or provided as string
  const categoryName =
    typeof product.category === "object"
      ? product.category?.name
      : product.category;

  const stock = Number(product.stock ?? 0);
  const isOutOfStock = stock <= 0;

  const handleDeleteClick = () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
    } else {
      onDelete(product._id);
      setConfirmDelete(false);
    }
  };

  return (
    <div className="bg-white border rounded-xl shadow-sm hover:shadow-md transition flex flex-col overflow-hidden">
      {/* Product Image Container */}
      <div className="h-52 w-full bg-white p-3 flex items-center justify-center overflow-hidden relative border-b">
        <img
          src={product.image || FALLBACK_IMAGE}
          alt={product.name}
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = FALLBACK_IMAGE;
          }}
          className="h-full w-full object-contain"
        />
        {categoryName && (
          <span className="absolute top-2 left-2 bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded-full z-10">
            {categoryName}
          </span>
        )}
      </div>

      {/* Product Content */}
      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-semibold text-gray-900 text-lg leading-tight mb-1 truncate" title={product.name}>
          {product.name}
        </h3>

        <div className="flex items-center justify-between gap-2 mb-2">
          <p className="text-xl font-bold text-gray-900">
            {formatCurrency(product.price)}
          </p>
          <span
            className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
              isOutOfStock
                ? "bg-red-100 text-red-700"
                : "bg-green-100 text-green-700"
            }`}
          >
            {isOutOfStock ? "Out of Stock" : `Stock: ${stock}`}
          </span>
        </div>

        <p className="text-sm text-gray-600 line-clamp-2 mb-4 flex-1">
          {product.description || "No description provided."}
        </p>

        {/* Action Buttons */}
        <div className="space-y-2 mt-auto">
          {/* Details & Add to Cart row */}
          <div className="flex gap-2">
            <Link
              to={`/products/${product._id}`}
              className="flex-1 text-center py-2 px-3 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 hover:bg-gray-50"
            >
              Details
            </Link>

            {isAuthenticated && !isAdmin && (
              <button
                type="button"
                onClick={() => onAddToCart(product._id)}
                disabled={isAddingToCart || isOutOfStock}
                className="flex-1 py-2 px-3 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {isOutOfStock ? "Unavailable" : isAddingToCart ? "Adding..." : "Add to Cart"}
              </button>
            )}
          </div>

          {/* Admin-only Management Controls (Edit / Delete) */}
          {isAdmin && (
            <div className="pt-2 border-t flex justify-end gap-2 items-center">
              {confirmDelete ? (
                <div className="flex items-center gap-1.5 w-full justify-between bg-red-50 p-1.5 rounded border border-red-200">
                  <span className="text-xs text-red-700 font-semibold">Delete product?</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={handleDeleteClick}
                      className="text-xs bg-red-600 text-white px-2 py-1 rounded hover:bg-red-700 font-medium"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded hover:bg-gray-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onEdit(product)}
                    className="text-xs font-medium text-gray-600 hover:text-blue-600 px-2 py-1 border rounded"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="text-xs font-medium text-red-600 hover:text-red-700 px-2 py-1 border border-red-200 rounded"
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
