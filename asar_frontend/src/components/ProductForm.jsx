import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import {
  useCreateProductMutation,
  useUpdateProductMutation,
  useGetCategoriesQuery,
} from "../app/apiSlice";
import CategoryForm from "./CategoryForm";
import { getErrorMessage } from "../services/api";

export default function ProductForm({ product, onSuccess, onCancel }) {
  const isEditMode = Boolean(product && product._id);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [extraCategory, setExtraCategory] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");

  // RTK Query hooks
  const { data: categories = [] } = useGetCategoriesQuery();
  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
  const isSaving = isCreating || isUpdating;

  // React Hook Form initialization
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    setError,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: product?.name || "",
      price: product?.price ?? "",
      stock: product?.stock ?? "",
      description: product?.description || "",
      image: product?.image || "",
      category:
        typeof product?.category === "object"
          ? product.category?._id || ""
          : product?.category || "",
    },
    mode: "onBlur",
  });

  const lastResetId = useRef(product?._id);

  // Only call reset if the user specifically switched to a different product
  useEffect(() => {
    if (product && product._id && product._id !== lastResetId.current) {
      lastResetId.current = product._id;
      reset({
        name: product.name || "",
        price: product.price ?? "",
        stock: product.stock ?? "",
        description: product.description || "",
        image: product.image || "",
        category:
          typeof product.category === "object"
            ? product.category?._id || ""
            : product.category || "",
      });
    }
  }, [product, reset]);

  // Revoke object URL on unmount to avoid memory leaks
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : "");
  };

  // Handle category creation from the CategoryForm modal
  const handleCategoryCreated = (newCategory) => {
    if (newCategory?._id) {
      setExtraCategory(newCategory);
      setValue("category", newCategory._id, {
        shouldValidate: true,
        shouldDirty: true,
      });
    }
    setShowCategoryForm(false);
  };

  // Submission handler for both create and update operations
  const onSubmit = async (data) => {
    try {
      let payload;

      // Use FormData when an image file is uploaded via Multer, otherwise send JSON
      if (selectedFile) {
        const formData = new FormData();
        formData.append("name", data.name.trim());
        formData.append("price", Number(data.price));
        formData.append("stock", Number(data.stock));
        formData.append("description", data.description.trim());
        formData.append("category", data.category);
        formData.append("image", selectedFile);
        payload = formData;
      } else {
        payload = {
          name: data.name.trim(),
          price: Number(data.price),
          stock: Number(data.stock),
          description: data.description.trim(),
          category: data.category,
          image: data.image ? data.image.trim() : "",
        };
      }

      if (isEditMode) {
        await updateProduct({ id: product._id, data: payload }).unwrap();
      } else {
        await createProduct(payload).unwrap();
      }

      setSelectedFile(null);
      setPreviewUrl("");
      reset();
      if (onSuccess) onSuccess();
    } catch (err) {
      setError("root.serverError", {
        type: "server",
        message: getErrorMessage(
          err,
          `Failed to ${isEditMode ? "update" : "create"} product`
        ),
      });
    }
  };

  return (
    <div className="bg-white border rounded-lg p-6 shadow-sm relative">
      {/* Category Creation Modal */}
      {showCategoryForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white p-5 rounded-xl shadow-2xl max-w-sm w-full mx-4 border">
            <CategoryForm
              onSuccess={handleCategoryCreated}
              onCategoryDeleted={(deletedId) => {
                if (getValues("category") === deletedId) {
                  setValue("category", "", { shouldValidate: true, shouldDirty: true });
                }
              }}
              onCancel={() => setShowCategoryForm(false)}
            />
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-gray-800">
          {isEditMode ? "Edit Product" : "Add New Product"}
        </h3>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 font-bold"
          >
            ✕
          </button>
        )}
      </div>

      {/* Root Server Error Alert */}
      {errors.root?.serverError && (
        <div
          role="alert"
          className="p-3 mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded"
        >
          {errors.root.serverError.message}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {/* Product Name */}
        <div>
          <label htmlFor="productName" className="block text-sm font-medium text-gray-700 mb-1">
            Product Name *
          </label>
          <input
            id="productName"
            type="text"
            className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="e.g. Running Shoes"
            {...register("name", {
              required: "Product name is required",
              minLength: {
                value: 2,
                message: "Product name must be at least 2 characters",
              },
            })}
          />
          {errors.name && (
            <p role="alert" className="text-xs text-red-600 mt-1">
              {errors.name.message}
            </p>
          )}
        </div>

        {/* Price & Stock Quantity Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="productPrice" className="block text-sm font-medium text-gray-700 mb-1">
              Price (NPR) *
            </label>
            <input
              id="productPrice"
              type="number"
              step="0.01"
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="e.g. 50"
              {...register("price", {
                required: "Price is required",
                min: { value: 0, message: "Price must be a non-negative number" },
              })}
            />
            {errors.price && (
              <p role="alert" className="text-xs text-red-600 mt-1">
                {errors.price.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="productStock" className="block text-sm font-medium text-gray-700 mb-1">
              Stock Quantity *
            </label>
            <input
              id="productStock"
              type="number"
              step="1"
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
              placeholder="e.g. 25"
              {...register("stock", {
                required: "Stock quantity is required",
                min: { value: 0, message: "Stock cannot be negative" },
                validate: (value) =>
                  Number.isInteger(Number(value)) || "Stock must be a whole number",
              })}
            />
            {errors.stock && (
              <p role="alert" className="text-xs text-red-600 mt-1">
                {errors.stock.message}
              </p>
            )}
          </div>
        </div>

        {/* Category Selector + Add Category Action */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <label htmlFor="productCategory" className="block text-sm font-medium text-gray-700">
              Category *
            </label>
            <button
              type="button"
              onClick={() => setShowCategoryForm(true)}
              className="text-xs text-blue-600 hover:underline font-semibold"
            >
              + Add new category
            </button>
          </div>

          <select
            id="productCategory"
            className="w-full px-3 py-2 border rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
            {...register("category", {
              required: "Category is required",
            })}
          >
            <option value="">Select a category</option>
            {extraCategory &&
              !categories.some((cat) => cat._id === extraCategory._id) && (
                <option key={extraCategory._id} value={extraCategory._id}>
                  {extraCategory.name}
                </option>
              )}
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
          {errors.category && (
            <p role="alert" className="text-xs text-red-600 mt-1">
              {errors.category.message}
            </p>
          )}
        </div>

        {/* Image Upload OR Image URL */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="productImageFile" className="block text-sm font-medium text-gray-700 mb-1">
              Upload Image File (optional)
            </label>
            <input
              id="productImageFile"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="w-full text-sm text-gray-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 border rounded-md p-1"
            />
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Preview"
                className="mt-2 h-16 w-16 object-contain border rounded bg-gray-50 p-1"
              />
            )}
          </div>

          <div>
            <label htmlFor="productImage" className="block text-sm font-medium text-gray-700 mb-1">
              Or Image URL (optional)
            </label>
            <input
              id="productImage"
              type="url"
              disabled={Boolean(selectedFile)}
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100"
              placeholder="https://example.com/shoe.jpg"
              {...register("image", {
                pattern: {
                  value: /^(https?:\/\/.*)?$/,
                  message: "Enter a valid URL starting with http:// or https://",
                },
              })}
            />
            {errors.image && (
              <p role="alert" className="text-xs text-red-600 mt-1">
                {errors.image.message}
              </p>
            )}
          </div>
        </div>

        {/* Product Description */}
        <div>
          <label htmlFor="productDescription" className="block text-sm font-medium text-gray-700 mb-1">
            Description *
          </label>
          <textarea
            id="productDescription"
            rows="3"
            className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="Describe features, size, material..."
            {...register("description", {
              required: "Description is required",
              minLength: {
                value: 3,
                message: "Description must be at least 3 characters",
              },
            })}
          ></textarea>
          {errors.description && (
            <p role="alert" className="text-xs text-red-600 mt-1">
              {errors.description.message}
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-2 border-t">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2 text-sm font-semibold bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {isSaving
              ? isEditMode
                ? "Updating..."
                : "Saving..."
              : isEditMode
              ? "Update Product"
              : "Save Product"}
          </button>
        </div>
      </form>
    </div>
  );
}
