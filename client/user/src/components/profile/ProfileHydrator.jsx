import { useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import axiosInstance from "../../hooks/useAxiosInstance";
import { logout, setUser } from "../../redux/slices/authSlice";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

// Keeps the Redux profile in sync after a page reload or a login that only
// persisted a token, and whenever the profile is updated from another tab or
// device.
const ProfileHydrator = () => {
  const dispatch = useDispatch();
  const isLoggedIn = useSelector((state) => state.auth?.isLoggedIn);
  const token = useSelector((state) => state.auth?.token);
  const user = useSelector((state) => state.auth?.user);

  const loadProfile = useCallback(async () => {
    try {
      const { data } = await axiosInstance.get("/api/user/profile");
      if (data?.user) dispatch(setUser(data.user));
    } catch (err) {
      if (err?.response?.status === 401) dispatch(logout());
    }
  }, [dispatch]);

  useEffect(() => {
    if (!isLoggedIn || !token) return;
    if (user && user.id) return;
    loadProfile();
  }, [isLoggedIn, token, user, loadProfile]);

  useRealtimeRefresh("user:changed", loadProfile, Boolean(isLoggedIn && token));

  return null;
};

export default ProfileHydrator;
