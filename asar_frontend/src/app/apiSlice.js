import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { API_BASE_URL } from "../services/api";
import { clearUser } from "./authSlice";

// Base query configured with credentials: "include" so HTTP-only cookies are sent with requests
const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  credentials: "include",
});

// Intercept 401 (unauthenticated / expired session) and clear user state automatically
const baseQueryWithAuth = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    api.dispatch(clearUser());
  }

  return result;
};

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: baseQueryWithAuth,
  tagTypes: ["Product", "Category", "Cart", "Order"],
  endpoints: (builder) => ({
    // 1. Authentication endpoints
    register: builder.mutation({
      query: (userData) => ({
        url: "/register",
        method: "POST",
        body: userData,
      }),
    }),
    login: builder.mutation({
      query: (credentials) => ({
        url: "/login",
        method: "POST",
        body: credentials,
      }),
      invalidatesTags: ["Cart", "Order", "Product"],
    }),
    logout: builder.mutation({
      query: () => ({
        url: "/logout",
        method: "POST",
      }),
      invalidatesTags: ["Cart", "Order"],
    }),

    // 2. Product endpoints (/products)
    getProducts: builder.query({
      query: ({
        page = 1,
        limit = 12,
        q = "",
        category = "all",
        minPrice = "",
        maxPrice = "",
      } = {}) => {
        const params = new URLSearchParams();
        params.set("page", page);
        params.set("limit", limit);
        if (q) params.set("q", q);
        if (category && category !== "all") params.set("category", category);
        if (minPrice !== "") params.set("minPrice", minPrice);
        if (maxPrice !== "") params.set("maxPrice", maxPrice);
        return `/products?${params.toString()}`;
      },
      transformResponse: (response) => ({
        products: response.data || [],
        total: response.total ?? (response.data ? response.data.length : 0),
      }),
      providesTags: ["Product"],
    }),
    getProductById: builder.query({
      query: (id) => `/products/${id}`,
      transformResponse: (response) => response.data,
      providesTags: (result, error, id) => [{ type: "Product", id }],
    }),
    createProduct: builder.mutation({
      query: (newProduct) => ({
        url: "/products",
        method: "POST",
        body: newProduct,
      }),
      invalidatesTags: ["Product"],
    }),
    updateProduct: builder.mutation({
      query: ({ id, data }) => ({
        url: `/products/${id}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Product"],
    }),
    deleteProduct: builder.mutation({
      query: (id) => ({
        url: `/products/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Product"],
    }),

    // 3. Category endpoints
    getCategories: builder.query({
      query: () => "/category",
      transformResponse: (response) => response.data || [],
      providesTags: ["Category"],
    }),
    createCategory: builder.mutation({
      query: (newCategory) => ({
        url: "/category",
        method: "POST",
        body: newCategory,
      }),
      invalidatesTags: ["Category"],
    }),
    deleteCategory: builder.mutation({
      query: (categoryId) => ({
        url: `/category/${categoryId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Category", "Product"],
    }),

    // 4. Cart endpoints
    getCart: builder.query({
      query: () => "/cart",
      transformResponse: (response) => response.data || [],
      providesTags: ["Cart"],
    }),
    addToCart: builder.mutation({
      query: (cartItem) => ({
        url: "/cart",
        method: "POST",
        body: cartItem,
      }),
      invalidatesTags: ["Cart"],
    }),
    deleteCartItem: builder.mutation({
      query: (cartItemId) => ({
        url: `/cart/${cartItemId}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Cart"],
    }),
    updateCartItem: builder.mutation({
      query: ({ id, quantity }) => ({
        url: `/cart/${id}`,
        method: "PATCH",
        body: { quantity },
      }),
      invalidatesTags: ["Cart"],
    }),

    // 5. Order endpoints
    getOrders: builder.query({
      query: () => "/orders",
      transformResponse: (response) => response.data || [],
      providesTags: ["Order"],
    }),
    createOrder: builder.mutation({
      query: () => ({
        url: "/orders",
        method: "POST",
      }),
      invalidatesTags: ["Order", "Cart", "Product"],
    }),
  }),
});

export const {
  useRegisterMutation,
  useLoginMutation,
  useLogoutMutation,
  useGetProductsQuery,
  useGetProductByIdQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useGetCategoriesQuery,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useGetCartQuery,
  useAddToCartMutation,
  useDeleteCartItemMutation,
  useUpdateCartItemMutation,
  useGetOrdersQuery,
  useCreateOrderMutation,
} = apiSlice;
