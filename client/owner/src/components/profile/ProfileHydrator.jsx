import { useCallback, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import axiosInstance from "../../hooks/useAxiosInstance";
import { logout, setUser } from "../../redux/slices/authSlice";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

// Keeps the Redux profile (name, avatar, phone) fresh after a reload or a
// session restored from persisted storage without a user object, and whenever
// the profile is updated from another tab or device.
const ProfileHydrator = () => {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);
  const token = useSelector((state) => state.auth?.token);
  const user = useSelector((state) => state.auth?.user);

  const loadProfile = useCallback(async () => {
    try {
      const { data } = await axiosInstance.get("/api/owner/profile");
      if (data?.user) dispatch(setUser(data.user));
    } catch (err) {
      if (err?.response?.status === 401) dispatch(logout());
    }
  }, [dispatch]);

  useEffect(() => {
    if (!isAuthenticated || !token) return;
    if (user && user.id) return;
    loadProfile();
  }, [isAuthenticated, token, user, loadProfile]);

  useRealtimeRefresh("owner:changed", loadProfile, Boolean(isAuthenticated && token));

  return null;
};

export default ProfileHydrator;
