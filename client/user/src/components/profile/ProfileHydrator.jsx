import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import axiosInstance from "../../hooks/useAxiosInstance";
import { logout, setUser } from "../../redux/slices/authSlice";

// Keeps the Redux profile in sync after a page reload or a login that only
// persisted a token. Runs once per token whenever the user object is missing.
const ProfileHydrator = () => {
  const dispatch = useDispatch();
  const isLoggedIn = useSelector((state) => state.auth?.isLoggedIn);
  const token = useSelector((state) => state.auth?.token);
  const user = useSelector((state) => state.auth?.user);

  useEffect(() => {
    if (!isLoggedIn || !token) return undefined;
    if (user && user.id) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const { data } = await axiosInstance.get("/api/user/profile");
        if (!cancelled && data?.user) dispatch(setUser(data.user));
      } catch (err) {
        if (err?.response?.status === 401) dispatch(logout());
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, token, user, dispatch]);

  return null;
};

export default ProfileHydrator;
