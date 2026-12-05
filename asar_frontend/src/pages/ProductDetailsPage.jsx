import { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  useGetProductByIdQuery,
  useDeleteProductMutation,
  useAddToCartMutation,
} from "../app/apiSlice";
import { formatCurrency } from "../utils/formatCurrency";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import ProductForm from "../components/ProductForm";
import { getErrorMessage } from "../services/api";

const FALLBACK_IMAGE = "https://placehold.co/600x400?text=No+Image+Available";

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const isAdmin = isAuthenticated && user?.role === "admin";

  const formSectionRef = useRef(null);
  const [isEditing, setIsEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  useEffect(() => {
    if (isEditing && formSectionRef.current) {
      formSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [isEditing]);

  // RTK Query hooks
  const { data: product, isLoading, isError, error } = useGetProductByIdQuery(id);
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation();
  const [addToCart, { isLoading: isAddingToCart }] = useAddToCartMutation();

  // Add to cart handler
  const handleAddToCart = async () => {
    setActionError("");
    setActionSuccess("");
    try {
      await addToCart({ product: id, quantity: 1 }).unwrap();
      setActionSuccess("Item added to cart successfully!");
      setTimeout(() => setActionSuccess(""), 3000);
    } catch (err) {
      setActionError(getErrorMessage(err, "Could not add item to cart."));
    }
  };

  // Delete product handler (Admin only)
  const handleDelete = async () => {
    setActionError("");
    try {
      await deleteProduct(id).unwrap();
      navigate("/products");
    } catch (err) {
      setActionError(getErrorMessage(err, "Failed to delete product."));
      setConfirmDelete(false);
    }
  };

  if (isLoading) return <Loading message="Loading product details..." />;
  if (isError || !product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <ErrorMessage
          message={getErrorMessage(error, "Product not found or failed to load.")}
        />
        <Link to="/products" className="text-blue-600 hover:underline">
          ← Back to catalogue
        </Link>
      </div>
    );
  }

  // Extract category display text
  const categoryName =
    typeof product.category === "object"
      ? product.category?.name
      : product.category;

  const stock = Number(product.stock ?? 0);
  const isOutOfStock = stock <= 0;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Back button */}
      <Link
        to="/products"
        className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-blue-600 mb-6"
      >
        ← Back to products
      </Link>

      {/* Notifications */}
      <ErrorMessage message={actionError} />
      {actionSuccess && (
        <div className="p-3 mb-4 text-sm text-green-700 bg-green-50 border border-green-200 rounded-md">
          {actionSuccess}
        </div>
      )}

      {/* Admin Edit Form Modal/Drawer if editing */}
      <div ref={formSectionRef} className="scroll-mt-20">
        {isAdmin && isEditing && (
          <div className="mb-8">
            <ProductForm
              product={product}
              onSuccess={() => setIsEditing(false)}
              onCancel={() => setIsEditing(false)}
            />
          </div>
        )}
      </div>

      {/* Product Details Card */}
      <div className="bg-white border rounded-xl overflow-hidden shadow-sm grid grid-cols-1 md:grid-cols-2">
        {/* Left: Product Image */}
        <div className="bg-white flex items-center justify-center min-h-80 p-6 border-b md:border-b-0 md:border-r">
          <img
            src={product.image || FALLBACK_IMAGE}
            alt={product.name}
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = FALLBACK_IMAGE;
            }}
            className="max-h-80 max-w-full object-contain"
          />
        </div>

        {/* Right: Details & Actions */}
        <div className="p-6 md:p-8 flex flex-col justify-between">
          <div>
            {categoryName && (
              <span className="inline-block bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-0.5 rounded-full mb-3">
                {categoryName}
              </span>
            )}

            <h1 className="text-3xl font-bold text-gray-900 mb-3">
              {product.name}
            </h1>

            <div className="flex items-center gap-4 mb-6">
              <p className="text-2xl font-bold text-blue-600">
                {formatCurrency(product.price)}
              </p>
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full ${
                  isOutOfStock
                    ? "bg-red-100 text-red-700"
                    : "bg-green-100 text-green-700"
                }`}
              >
                {isOutOfStock ? "Out of Stock" : `In Stock: ${stock}`}
              </span>
            </div>

            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-1">
              Description
            </h2>
            <p className="text-gray-600 text-base leading-relaxed mb-6 whitespace-pre-line">
              {product.description || "No detailed description available for this product."}
            </p>
          </div>

          <div className="space-y-4 pt-6 border-t">
            {/* Add to Cart button (for customers) */}
            {!isAdmin && (
              isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isAddingToCart || isOutOfStock}
                  className="w-full py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
                >
                  {isOutOfStock
                    ? "Out of Stock"
                    : isAddingToCart
                    ? "Adding to Cart..."
                    : "Add to Shopping Cart"}
                </button>
              ) : (
                <div className="p-3 bg-gray-50 border rounded-lg text-center text-sm text-gray-600">
                  Please{" "}
                  <Link to="/login" className="text-blue-600 font-semibold hover:underline">
                    Sign in
                  </Link>{" "}
                  to add this product to your cart.
                </div>
              )
            )}

            {/* Admin-only Management controls */}
            {isAdmin && (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="flex-1 py-2 text-sm font-medium border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Edit Product
                </button>

                {confirmDelete ? (
                  <div className="flex-1 flex gap-2">
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="flex-1 py-2 text-sm font-medium bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
                    >
                      {isDeleting ? "Deleting..." : "Confirm Delete"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-3 py-2 text-sm font-medium border rounded-md hover:bg-gray-100"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="flex-1 py-2 text-sm font-medium text-red-600 border border-red-200 rounded-md hover:bg-red-50"
                  >
                    Delete Product
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
