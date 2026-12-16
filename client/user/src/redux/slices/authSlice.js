import { createSlice } from "@reduxjs/toolkit";

const authSlice = createSlice({
  name: "auth",
  initialState: {
    isLoggedIn: false,
    token: null,
    user: null,
  },
  reducers: {
    login: (state, action) => {
      state.isLoggedIn = true;
      if (typeof action.payload === "string") {
        state.token = action.payload;
        state.user = null;
      } else {
        state.token = action.payload?.token ?? null;
        state.user = action.payload?.user ?? null;
      }
    },
    setUser: (state, action) => {
      state.user = action.payload ?? null;
    },
    logout: (state) => {
      state.isLoggedIn = false;
      state.token = null;
      state.user = null;
    },
  },
});

export const { login, setUser, logout } = authSlice.actions;
export default authSlice.reducer;
