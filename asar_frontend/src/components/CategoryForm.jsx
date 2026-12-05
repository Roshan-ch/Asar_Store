import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  useCreateCategoryMutation,
  useGetCategoriesQuery,
  useDeleteCategoryMutation,
} from "../app/apiSlice";
import { getErrorMessage } from "../services/api";

export default function CategoryForm({ onSuccess, onCategoryDeleted, onCancel }) {
  const [deleteError, setDeleteError] = useState("");

  // RTK Query hooks
  const { data: categories = [] } = useGetCategoriesQuery();
  const [createCategory, { isLoading: isCreating }] = useCreateCategoryMutation();
  const [deleteCategory, { isLoading: isDeleting }] = useDeleteCategoryMutation();

  // Step 1: Initialize form using React Hook Form
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    defaultValues: { categoryName: "" },
    mode: "onBlur",
  });

  // Step 2: Handle creation submission
  const onSubmit = async (data) => {
    try {
      const response = await createCategory({
        name: data.categoryName.trim(),
      }).unwrap();
      const createdCategory = response?.data || response;
      reset();
      if (onSuccess) {
        onSuccess(createdCategory);
      }
    } catch (err) {
      setError("root.serverError", {
        type: "server",
        message: getErrorMessage(err, "Failed to create category"),
      });
    }
  };

  // Step 3: Handle deletion with confirmation
  const handleDeleteCategory = async (cat) => {
    if (window.confirm(`Are you sure you want to delete category "${cat.name}"?`)) {
      setDeleteError("");
      try {
        await deleteCategory(cat._id).unwrap();
        if (onCategoryDeleted) {
          onCategoryDeleted(cat._id);
        }
      } catch (err) {
        setDeleteError(getErrorMessage(err, "Failed to delete category"));
      }
    }
  };

  return (
    <div>
      {/* Modal Header */}
      <div className="flex justify-between items-center mb-3">
        <h4 className="text-base font-bold text-gray-800">Manage Categories</h4>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 font-bold p-1"
          >
            ✕
          </button>
        )}
      </div>

      {/* Delete or Server error alert */}
      {deleteError && (
        <p role="alert" className="text-xs text-red-600 mb-2 font-medium bg-red-50 p-2 rounded border border-red-200">
          {deleteError}
        </p>
      )}

      {errors.root?.serverError && (
        <p role="alert" className="text-xs text-red-600 mb-2 font-medium bg-red-50 p-2 rounded border border-red-200">
          {errors.root.serverError.message}
        </p>
      )}

      {/* Create Category Form */}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mb-4 pb-4 border-b">
        <label htmlFor="categoryName" className="block text-xs font-semibold text-gray-700 mb-1">
          Add New Category
        </label>
        <div className="flex gap-2">
          <input
            id="categoryName"
            type="text"
            placeholder="e.g. Footwear, Fruits..."
            className="flex-1 text-sm px-3 py-1.5 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            {...register("categoryName", {
              required: "Category name is required",
              minLength: {
                value: 2,
                message: "Category name must be at least 2 characters",
              },
            })}
          />
          <button
            type="submit"
            disabled={isCreating}
            className="px-3 py-1.5 text-xs font-semibold bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap"
          >
            {isCreating ? "Adding..." : "Add"}
          </button>
        </div>
        {errors.categoryName && (
          <p role="alert" className="text-xs text-red-600 mt-1 font-medium">
            {errors.categoryName.message}
          </p>
        )}
      </form>

      {/* Existing Categories List with Delete Option */}
      <div>
        <h5 className="text-xs font-semibold text-gray-600 uppercase tracking-wider mb-2">
          Existing Categories ({categories.length})
        </h5>
        {categories.length === 0 ? (
          <p className="text-xs text-gray-400 italic">No categories created yet.</p>
        ) : (
          <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
            {categories.map((cat) => (
              <div
                key={cat._id}
                className="flex items-center justify-between px-2.5 py-1.5 bg-gray-50 rounded border text-xs text-gray-700 hover:bg-gray-100 transition"
              >
                <span className="font-medium truncate mr-2">{cat.name}</span>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(cat)}
                  disabled={isDeleting}
                  className="text-xs text-red-600 hover:text-red-800 font-semibold hover:underline"
                  title="Delete this category"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Close Button */}
      <div className="mt-4 pt-3 border-t flex justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-300 rounded hover:bg-gray-50"
        >
          Close
        </button>
      </div>
    </div>
  );
}
