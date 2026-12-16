import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import axiosInstance from "../../hooks/useAxiosInstance";
import { logout, setUser } from "../../redux/slices/authSlice";

// Keeps the Redux profile (name, avatar, phone) fresh after a reload or a
// session restored from persisted storage without a user object.
const ProfileHydrator = () => {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);
  const token = useSelector((state) => state.auth?.token);
  const user = useSelector((state) => state.auth?.user);

  useEffect(() => {
    if (!isAuthenticated || !token) return undefined;
    if (user && user.id) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const { data } = await axiosInstance.get("/api/owner/profile");
        if (!cancelled && data?.user) dispatch(setUser(data.user));
      } catch (err) {
        if (err?.response?.status === 401) dispatch(logout());
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, token, user, dispatch]);

  return null;
};

export default ProfileHydrator;
