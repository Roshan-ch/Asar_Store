import { createSlice } from "@reduxjs/toolkit";

// Read user from sessionStorage if available (we never store tokens here, only basic profile info)
const initialUser = (() => {
  try {
    const saved = sessionStorage.getItem("asar_user");
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
})();

const initialState = {
  user: initialUser,
  isAuthenticated: Boolean(initialUser),
};

export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    // Called when the user logs in successfully
    setUser: (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = true;
      try {
        sessionStorage.setItem("asar_user", JSON.stringify(action.payload));
      } catch (err) {
        console.error("Failed to save session user", err);
      }
    },
    // Called when the user clicks Logout or gets a 401/403 session expired error
    clearUser: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      try {
        sessionStorage.removeItem("asar_user");
      } catch (err) {
        console.error("Failed to remove session user", err);
      }
    },
  },
});

export const { setUser, clearUser } = authSlice.actions;
export default authSlice.reducer;
