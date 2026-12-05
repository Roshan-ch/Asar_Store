import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useLoginMutation } from "../app/apiSlice";
import { setUser } from "../app/authSlice";
import { getErrorMessage } from "../services/api";
import ErrorMessage from "../components/ErrorMessage";

export default function LoginPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [serverError, setServerError] = useState("");

  // RTK Query login mutation
  const [login, { isLoading }] = useLoginMutation();

  // React Hook Form for handling form inputs and validation
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    defaultValues: { email: "", password: "" },
    mode: "onBlur",
  });

  const onSubmit = async (data) => {
    setServerError("");
    try {
      // Send login request to backend
      const response = await login(data).unwrap();

      // Store basic user data in Redux (cookie is set automatically by the browser)
      if (response && response.data) {
        dispatch(
          setUser({
            id: response.data.id || response.data._id,
            name: response.data.name,
            email: response.data.email,
            role: response.data.role || "user",
          })
        );
      }

      // Redirect user to the products catalog
      navigate("/products");
    } catch (err) {
      setServerError(getErrorMessage(err, "Login failed. Please check your credentials."));
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md bg-white p-8 rounded-xl border shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900 text-center mb-2">
          Sign In to ASAR Store
        </h1>
        <p className="text-sm text-gray-500 text-center mb-6">
          Enter your details below to access your account
        </p>

        {/* Server error banner outside field-level validation */}
        <ErrorMessage message={serverError} />

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {/* Email input */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="you@example.com"
              {...register("email", {
                required: "Email is required",
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: "Enter a valid email address",
                },
              })}
            />
            {errors.email && (
              <p role="alert" className="text-xs text-red-600 mt-1 font-medium">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Password input */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="••••••••"
              {...register("password", {
                required: "Password is required",
                minLength: {
                  value: 6,
                  message: "Password must be at least 6 characters",
                },
              })}
            />
            {errors.password && (
              <p role="alert" className="text-xs text-red-600 mt-1 font-medium">
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="text-sm text-center text-gray-600 mt-6">
          Don't have an account?{" "}
          <Link to="/register" className="text-blue-600 hover:underline font-medium">
            Create account
          </Link>
        </p>
      </div>
    </div>
  );
}
