// API base URL: defaults to "/api" (proxied to Render by Vite server), or custom VITE_API_URL
export const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

// Helper function to extract user-friendly error messages from server or RTK Query errors
export function getErrorMessage(error, defaultMsg = "An unexpected error occurred.") {
  if (!error) return defaultMsg;
  if (typeof error === "string") return error;
  if (error.data && error.data.message) return error.data.message;
  if (error.data && typeof error.data === "string") return error.data;
  if (error.message) return error.message;
  if (error.error) return error.error;
  return defaultMsg;
}
