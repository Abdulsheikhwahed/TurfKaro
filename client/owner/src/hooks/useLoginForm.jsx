import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { useState } from "react";
import axiosInstance from "./useAxiosInstance";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import {login} from "../redux/slices/authSlice";
import { useNavigate } from "react-router-dom";

const loginSchema = yup.object().shape({
  email: yup
    .string()
    .required("Enter your email")
    .matches(
      /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/gm,
      "Enter a valid email"
    ),
  password: yup
    .string()
    .required("Enter your password")
    .min(6, "Password must be at least 6 characters long"),
});

const useLoginForm = () => {
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
 
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(loginSchema),
  });

  const onSubmit = async (data) => {
   setLoading(true);
    try {
      const response = await axiosInstance.post("/api/owner/auth/login", data, { timeout: 15000 });
      const result = await response.data;
      if (!result?.token || !result?.role) throw new Error("Login response was incomplete. Please try again.");
      axiosInstance.defaults.headers.common["Authorization"] = `Bearer ${result.token}`;
      dispatch(login({ token: result.token, role: result.role, user: result.user }));
      if (result.role === "owner") navigate("/owner", { replace: true });
      else if (result.role === "admin") navigate("/admin", { replace: true });
      else throw new Error("This account does not have an owner or admin role.");
      toast.success(result.message || "Login successful");
    } catch (error) {
      console.error(error, "owner login error");
      if (error.response) toast.error(error.response?.data?.message || error.response?.data?.errors?.[0]?.msg || "Login failed.");
      else if (error.code === "ECONNABORTED") toast.error("Login timed out. Check that the server is running and try again.");
      else if (error.request) toast.error("No response from server. Check that the server is running.");
      else toast.error(error.message || "Login failed. Please try again.");
    }finally{
      setLoading(false);
    }
  };

  return {
    register,
    handleSubmit,
    errors,
    onSubmit,
    loading,
  };
};

export default useLoginForm;
