import { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import Pagination from "@rc-component/pagination";
import {
  useGetProductsQuery,
  useGetCategoriesQuery,
  useDeleteProductMutation,
  useDeleteCategoryMutation,
  useAddToCartMutation,
} from "../app/apiSlice";
import ProductCard from "../components/ProductCard";
import ProductForm from "../components/ProductForm";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import { getErrorMessage } from "../services/api";

const PAGE_SIZE = 12;

export default function ProductsPage() {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const isAdmin = isAuthenticated && user?.role === "admin";

  // Search, Filter & Pagination State
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [debouncedMinPrice, setDebouncedMinPrice] = useState("");
  const [debouncedMaxPrice, setDebouncedMaxPrice] = useState("");

  // Form & Feedback State
  const formSectionRef = useRef(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState("");
  const [feedbackError, setFeedbackError] = useState("");

  // Scroll smoothly to the add/edit form section whenever it opens or switches product
  useEffect(() => {
    if (isFormOpen && formSectionRef.current) {
      formSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [isFormOpen, editingProduct]);

  // Debounce search and price inputs by 400ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
      setDebouncedMinPrice(minPriceInput);
      setDebouncedMaxPrice(maxPriceInput);
      setPage(1);
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput, minPriceInput, maxPriceInput]);

  // Fetch categories for filtering and product forms
  const { data: categories = [] } = useGetCategoriesQuery();

  // Fetch products using RTK Query (publicly browsable)
  const {
    data: productsResult,
    isLoading: isProductsLoading,
    isFetching: isProductsFetching,
    isError: isProductsError,
    error: productsError,
  } = useGetProductsQuery({
    page,
    limit: PAGE_SIZE,
    q: debouncedQuery,
    category: selectedCategory,
    minPrice: debouncedMinPrice,
    maxPrice: debouncedMaxPrice,
  });

  const products = productsResult?.products || [];
  const totalItems = productsResult?.total || 0;

  // RTK Query Mutations
  const [deleteProduct] = useDeleteProductMutation();
  const [deleteCategory, { isLoading: isDeletingCategory }] = useDeleteCategoryMutation();
  const [addToCart, { isLoading: isAddingToCart }] = useAddToCartMutation();

  // Clear all active filters
  const handleClearFilters = () => {
    setSearchInput("");
    setDebouncedQuery("");
    setSelectedCategory("all");
    setMinPriceInput("");
    setMaxPriceInput("");
    setDebouncedMinPrice("");
    setDebouncedMaxPrice("");
    setPage(1);
  };

  // Handler to delete the currently selected category (Admin only)
  const handleDeleteCategory = async () => {
    const catToDelete = categories.find((c) => c._id === selectedCategory);
    if (!catToDelete) return;

    if (window.confirm(`Are you sure you want to delete category "${catToDelete.name}"?`)) {
      setFeedbackError("");
      setFeedbackSuccess("");
      try {
        await deleteCategory(selectedCategory).unwrap();
        setSelectedCategory("all");
        setFeedbackSuccess("Category deleted successfully.");
        setTimeout(() => setFeedbackSuccess(""), 3000);
      } catch (err) {
        setFeedbackError(getErrorMessage(err, "Failed to delete category."));
      }
    }
  };

  // Handler for adding a product to the cart
  const handleAddToCart = async (productId) => {
    setFeedbackError("");
    setFeedbackSuccess("");
    try {
      await addToCart({ product: productId, quantity: 1 }).unwrap();
      setFeedbackSuccess("Item successfully added to your cart!");
      setTimeout(() => setFeedbackSuccess(""), 3000);
    } catch (err) {
      setFeedbackError(getErrorMessage(err, "Could not add item to cart."));
    }
  };

  // Handler for opening the Edit modal/form (Admin only)
  const handleEdit = (product) => {
    setEditingProduct(product);
    setIsFormOpen(true);
  };

  // Handler for deleting a product (Admin only)
  const handleDelete = async (productId) => {
    setFeedbackError("");
    setFeedbackSuccess("");
    try {
      await deleteProduct(productId).unwrap();
      setFeedbackSuccess("Product deleted successfully.");
      setTimeout(() => setFeedbackSuccess(""), 3000);
    } catch (err) {
      setFeedbackError(getErrorMessage(err, "Failed to delete product."));
    }
  };

  const hasActiveFilters =
    Boolean(searchInput) ||
    selectedCategory !== "all" ||
    Boolean(minPriceInput) ||
    Boolean(maxPriceInput);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Page Title & Admin Add Product Button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Product Catalogue</h1>
          <p className="text-sm text-gray-500">
            Browse, search, and filter products in the store
          </p>
        </div>

        {/* Admin-only Add Product Button */}
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setIsFormOpen(true);
            }}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition"
          >
            + Add Product
          </button>
        )}
      </div>

      {/* Notifications */}
      <ErrorMessage message={feedbackError} />
      {feedbackSuccess && (
        <div className="p-3 mb-4 text-sm text-green-700 bg-green-50 border border-green-200 rounded-md">
          {feedbackSuccess}
        </div>
      )}

      {/* Admin Form for Adding & Editing Products */}
      <div ref={formSectionRef} className="scroll-mt-20">
        {isAdmin && isFormOpen && (
          <div className="mb-8">
            <ProductForm
              key={editingProduct?._id || "new"}
              product={editingProduct}
              onSuccess={() => {
                setIsFormOpen(false);
                setEditingProduct(null);
                setFeedbackSuccess(
                  editingProduct ? "Product updated successfully!" : "Product created successfully!"
                );
                setTimeout(() => setFeedbackSuccess(""), 3000);
              }}
              onCancel={() => {
                setIsFormOpen(false);
                setEditingProduct(null);
              }}
            />
          </div>
        )}
      </div>

      {/* Search, Category, and Price Range Filters */}
      <div className="bg-white p-4 rounded-xl border shadow-sm mb-6 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
        {/* Search input */}
        <div className="relative w-full lg:w-72">
          <label htmlFor="search" className="sr-only">
            Search products
          </label>
          <input
            id="search"
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name, description..."
            className="w-full pl-3 pr-8 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setDebouncedQuery("");
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm font-bold p-1"
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        {/* Price range filter */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-700 whitespace-nowrap">Price:</span>
          <input
            type="number"
            min="0"
            value={minPriceInput}
            onChange={(e) => setMinPriceInput(e.target.value)}
            placeholder="Min"
            aria-label="Minimum price"
            className="w-24 px-2.5 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <span className="text-gray-400">-</span>
          <input
            type="number"
            min="0"
            value={maxPriceInput}
            onChange={(e) => setMaxPriceInput(e.target.value)}
            placeholder="Max"
            aria-label="Maximum price"
            className="w-24 px-2.5 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Category filter dropdown */}
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="categoryFilter" className="text-sm font-medium text-gray-700 whitespace-nowrap">
            Category:
          </label>
          <select
            id="categoryFilter"
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-44 px-3 py-2 text-sm border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>

          {/* Delete selected category button (Admin only) */}
          {isAdmin && selectedCategory !== "all" && (
            <button
              type="button"
              onClick={handleDeleteCategory}
              disabled={isDeletingCategory}
              className="px-3 py-2 text-xs font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50 whitespace-nowrap"
            >
              {isDeletingCategory ? "Deleting..." : "Delete Category"}
            </button>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="px-3 py-2 text-xs font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 whitespace-nowrap"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Product Grid / States */}
      {isProductsLoading || isProductsFetching ? (
        <Loading message="Loading products..." />
      ) : isProductsError ? (
        <ErrorMessage
          message={getErrorMessage(productsError, "Failed to load products from server.")}
        />
      ) : products.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-xl border">
          <p className="text-gray-500 text-lg mb-2">No products found.</p>
          <p className="text-sm text-gray-400">
            {hasActiveFilters
              ? "Try adjusting your search, category, or price range filter."
              : isAdmin
              ? "Click '+ Add Product' above to create your first item!"
              : "Check back later for new products."}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onAddToCart={handleAddToCart}
                isAddingToCart={isAddingToCart}
              />
            ))}
          </div>

          {/* Pagination Control */}
          {totalItems > PAGE_SIZE && (
            <div className="mt-8 flex justify-center">
              <Pagination
                current={page}
                pageSize={PAGE_SIZE}
                total={totalItems}
                onChange={(newPage) => setPage(newPage)}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
