import axios from "axios";
import { store } from "../redux/store";
import { logout } from "../redux/slices/authSlice";

const axiosInstance = axios.create({
  // baseURL: "http://localhost:1234",
  baseURL: "http://localhost:5000",
  timeout: 15000,
});

axiosInstance.interceptors.request.use((config) => {
  let token = null;
  try {
    const persistedUser = localStorage.getItem("persist:root");
    if (persistedUser) {
      const parsedUser = JSON.parse(persistedUser);
      if (parsedUser.auth) {
        const parsedAuth = JSON.parse(parsedUser.auth);
        token = parsedAuth.token;
      }
    }
  } catch (error) {
    console.error("Error parsing persisted user data:", error);
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }  

  return config;
});

// Expired or invalid sessions come back as 401. Drop the dead token and send
// the user back to login instead of leaving every screen stuck on an error.
// Login/register calls are excluded so bad credentials don't trigger a redirect.
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    const isAuthCall = /\/auth\/(login|register)/i.test(url);

    if (status === 401 && !isAuthCall) {
      store.dispatch(logout());
      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;


 