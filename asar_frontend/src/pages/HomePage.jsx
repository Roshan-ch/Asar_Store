import { useState, useRef, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  useGetCategoriesQuery,
  useGetProductsQuery,
  useAddToCartMutation,
} from "../app/apiSlice";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import { getErrorMessage } from "../services/api";
import { formatCurrency } from "../utils/formatCurrency";
import heroBanner from "../assets/hero-banner.jpg";

const FALLBACK_IMAGE = "https://placehold.co/400x300?text=No+Image+Available";

function CompactProductCard({ product, isAuthenticated, isAdmin, onAddToCart, isAddingToCart }) {
  const navigate = useNavigate();
  const stock = Number(product.stock ?? 0);
  const isOutOfStock = stock <= 0;

  const handleCartClick = () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    onAddToCart(product._id);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-3 shadow-sm hover:shadow-md transition flex items-center gap-3">
      <Link
        to={`/products/${product._id}`}
        className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 bg-white rounded-lg border border-gray-100 p-1.5 flex items-center justify-center overflow-hidden"
      >
        <img
          src={product.image || FALLBACK_IMAGE}
          alt={product.name}
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = FALLBACK_IMAGE;
          }}
          className="h-full w-full object-contain"
        />
      </Link>

      <div className="min-w-0 flex-1 flex flex-col justify-between self-stretch">
        <div>
          <Link
            to={`/products/${product._id}`}
            className="block text-sm font-semibold text-gray-900 hover:text-blue-600 line-clamp-2 leading-snug"
            title={product.name}
          >
            {product.name}
          </Link>

          <span
            className={`inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
              isOutOfStock ? "bg-red-100 text-red-700" : "bg-green-100 text-green-700"
            }`}
          >
            {isOutOfStock ? "Out of Stock" : "In Stock"}
          </span>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-gray-900 truncate">
            {formatCurrency(product.price)}
          </span>

          {!isAdmin ? (
            <button
              type="button"
              onClick={handleCartClick}
              disabled={isAddingToCart || isOutOfStock}
              title={
                isOutOfStock
                  ? "Out of stock"
                  : isAuthenticated
                  ? "Add to cart"
                  : "Sign in to add to cart"
              }
              aria-label={`Add ${product.name} to cart`}
              className="w-8 h-8 shrink-0 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition"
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
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
            </button>
          ) : (
            <Link
              to={`/products/${product._id}`}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              Details
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function CategoryShowcaseRow({ category, isAuthenticated, isAdmin, onAddToCart, isAddingToCart }) {
  const scrollContainerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const { data, isLoading } = useGetProductsQuery({
    page: 1,
    limit: 20,
    category: category._id,
  });

  const products = data?.products || [];

  const updateScrollButtons = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const frameId = requestAnimationFrame(updateScrollButtons);
    const resizeObserver = new ResizeObserver(updateScrollButtons);
    resizeObserver.observe(el);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
    };
  }, [products.length, updateScrollButtons]);

  const handleScroll = (direction) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.75, 280);
    el.scrollBy({
      left: direction === "right" ? step : -step,
      behavior: "smooth",
    });
  };

  if (isLoading) {
    return (
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">{category.name}</h2>
          <Link
            to={`/products?category=${category._id}`}
            className="text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((placeholder) => (
            <div
              key={placeholder}
              className="h-28 bg-white border border-gray-200 rounded-xl animate-pulse"
            />
          ))}
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-bold text-gray-900">{category.name}</h2>
        <Link
          to={`/products?category=${category._id}`}
          className="text-sm font-medium text-blue-600 hover:text-blue-700 whitespace-nowrap"
        >
          View all →
        </Link>
      </div>

      <div className="relative">
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => handleScroll("left")}
            aria-label={`Scroll ${category.name} left`}
            className="absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white border border-gray-200 shadow-md hover:bg-gray-50 text-gray-700 flex items-center justify-center transition"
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
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
        )}

        <div
          ref={scrollContainerRef}
          onScroll={updateScrollButtons}
          className="flex gap-4 overflow-x-auto scroll-smooth no-scrollbar py-1"
        >
          {products.map((product) => (
            <div
              key={product._id}
              className="w-[260px] sm:w-[270px] lg:w-[calc((100%-3rem)/4)] shrink-0"
            >
              <CompactProductCard
                product={product}
                isAuthenticated={isAuthenticated}
                isAdmin={isAdmin}
                onAddToCart={onAddToCart}
                isAddingToCart={isAddingToCart}
              />
            </div>
          ))}
        </div>

        {canScrollRight && (
          <button
            type="button"
            onClick={() => handleScroll("right")}
            aria-label={`Scroll ${category.name} right`}
            className="absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white border border-gray-200 shadow-md hover:bg-gray-50 text-gray-700 flex items-center justify-center transition"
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
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        )}
      </div>
    </section>
  );
}

export default function HomePage() {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const isAdmin = isAuthenticated && user?.role === "admin";

  const [feedbackSuccess, setFeedbackSuccess] = useState("");
  const [feedbackError, setFeedbackError] = useState("");

  const {
    data: categories = [],
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
    error: categoriesError,
  } = useGetCategoriesQuery();

  const {
    data: latestResult,
    isLoading: isLatestLoading,
    isError: isLatestError,
    error: latestError,
  } = useGetProductsQuery({
    page: 1,
    limit: 4,
  });

  const latestProducts = latestResult?.products || [];
  const [addToCart, { isLoading: isAddingToCart }] = useAddToCartMutation();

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

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8 space-y-8">
      {/* Feedback Notifications */}
      <ErrorMessage message={feedbackError} />
      {feedbackSuccess && (
        <div className="p-3 text-sm text-green-700 bg-green-50 border border-green-200 rounded-md">
          {feedbackSuccess}
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-2xl border border-gray-200 shadow-sm bg-[#eaedf2] md:min-h-[370px] lg:min-h-[410px] flex flex-col md:flex-row md:items-center">
        {/* Left Content */}
        <div className="relative z-10 px-6 py-7 sm:px-10 sm:py-10 md:w-[48%] lg:w-[46%] space-y-4">
          <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-slate-900 tracking-tight leading-[1.12]">
            Everything You Need,
            <br />
            All in One Place.
          </h1>

          <p className="text-sm sm:text-base text-slate-600 max-w-md leading-relaxed">
            Shop available products across categories with transparent NPR pricing and live stock
            availability.
          </p>

          <div className="pt-1">
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold tracking-wide uppercase rounded-xl shadow-md hover:shadow-lg transition"
            >
              <span>Shop Now</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        {/* Right Hero Image with left-edge fade */}
        <div className="relative w-full h-56 sm:h-72 md:h-auto md:absolute md:inset-y-0 md:right-0 md:w-[64%] lg:w-[62%]">
          <img
            src={heroBanner}
            alt="ASAR Store groceries, electronics, apparel, and essentials"
            className="w-full h-full object-cover object-[center_60%]"
          />
          <div className="hidden md:block absolute inset-y-0 left-0 w-36 lg:w-44 bg-gradient-to-r from-[#eaedf2] via-[#eaedf2]/85 to-transparent pointer-events-none" />
        </div>
      </section>

      {/* Browse by Category Strip */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Browse by Category</h2>
          <Link
            to="/products"
            className="text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            All products →
          </Link>
        </div>

        {isCategoriesLoading ? (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-9 w-28 bg-white border border-gray-200 rounded-lg animate-pulse shrink-0"
              />
            ))}
          </div>
        ) : isCategoriesError ? (
          <ErrorMessage
            message={getErrorMessage(categoriesError, "Failed to load categories.")}
          />
        ) : categories.length === 0 ? (
          <p className="text-sm text-gray-500">No categories available yet.</p>
        ) : (
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            <Link
              to="/products"
              className="px-4 py-2 text-sm font-medium rounded-lg border border-blue-500 bg-blue-50 text-blue-700 whitespace-nowrap hover:bg-blue-100 transition shrink-0"
            >
              All Products
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat._id}
                to={`/products?category=${cat._id}`}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-gray-200 bg-white text-gray-700 whitespace-nowrap hover:border-blue-400 hover:text-blue-600 transition shrink-0 shadow-xs"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Category Product Sections (only real categories that have products) */}
      {isLatestLoading && categories.length === 0 ? (
        <Loading message="Loading products..." />
      ) : isLatestError ? (
        <ErrorMessage message={getErrorMessage(latestError, "Failed to load products.")} />
      ) : categories.length > 0 ? (
        <div className="space-y-8">
          {categories.map((cat) => (
            <CategoryShowcaseRow
              key={cat._id}
              category={cat}
              isAuthenticated={isAuthenticated}
              isAdmin={isAdmin}
              onAddToCart={handleAddToCart}
              isAddingToCart={isAddingToCart}
            />
          ))}
        </div>
      ) : latestProducts.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">Latest Products</h2>
            <Link
              to="/products"
              className="text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {latestProducts.map((product) => (
              <CompactProductCard
                key={product._id}
                product={product}
                isAuthenticated={isAuthenticated}
                isAdmin={isAdmin}
                onAddToCart={handleAddToCart}
                isAddingToCart={isAddingToCart}
              />
            ))}
          </div>
        </section>
      ) : (
        <div className="bg-white p-10 text-center rounded-xl border border-gray-200">
          <p className="text-gray-600 font-medium mb-2">No products available right now.</p>
          <Link
            to="/products"
            className="text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Go to Product Catalogue →
          </Link>
        </div>
      )}
    </div>
  );
}
