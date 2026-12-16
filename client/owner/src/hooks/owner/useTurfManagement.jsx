import { useState, useCallback } from "react";
import toast from "react-hot-toast";
import axiosInstance from "../useAxiosInstance";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

const useTurfManagement = () => {
  const [turfs, setTurfs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchTurfs = useCallback(async (options = {}) => {
    const silent = options?.silent === true;
    if (!silent) setIsLoading(true);
    try {
      const response = await axiosInstance.get("/api/owner/turf/all");
      const result = await response.data;
      setTurfs(result);
      setError(null);
    } catch (err) {
      if (!silent) setError("Failed to fetch turfs");
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useRealtimeRefresh("turf:changed", () => fetchTurfs({ silent: true }));

  const editTurf = async (updatedTurf, turfId) => {
    try {
      await axiosInstance.put(`/api/owner/turf/${turfId}`, updatedTurf);
      toast.success("Turf updated");
      // Re-fetch so the card keeps the server-computed average rating.
      await fetchTurfs({ silent: true });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update turf");
    }
  };

  const deleteTurf = async (id) => {
    try {
      await axiosInstance.delete(`/api/owner/turf/${id}`);
      setTurfs((prev) => prev.filter((turf) => turf._id !== id));
      toast.success("Turf deleted");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete turf");
    }
  };

  // Keep the card in sync with the photos returned by the server.
  const applyPhotos = (turfId, payload) => {
    setTurfs((prev) =>
      prev.map((turf) =>
        turf._id === turfId
          ? { ...turf, image: payload.image ?? turf.image, images: payload.images ?? turf.images }
          : turf
      )
    );
  };

  const uploadTurfPhotos = async (turfId, files) => {
    const list = Array.from(files || []);
    if (!list.length) {
      toast.error("Choose at least one photo to upload.");
      return false;
    }

    const formData = new FormData();
    list.forEach((file) => formData.append("images", file));

    try {
      const { data } = await axiosInstance.post(
        `/api/owner/turf/${turfId}/gallery`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      applyPhotos(turfId, data);
      toast.success(data.message || "Photos uploaded");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to upload photos");
      return false;
    }
  };

  const setTurfCover = async (turfId, image) => {
    try {
      const { data } = await axiosInstance.put(`/api/owner/turf/${turfId}/cover`, { image });
      applyPhotos(turfId, data);
      toast.success(data.message || "Cover photo updated");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update the cover photo");
      return false;
    }
  };

  const deleteTurfPhoto = async (turfId, image) => {
    try {
      const { data } = await axiosInstance.delete(`/api/owner/turf/${turfId}/gallery`, {
        data: { image },
      });
      applyPhotos(turfId, data);
      toast.success(data.message || "Photo deleted");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete the photo");
      return false;
    }
  };

  return {
    turfs,
    isLoading,
    error,
    fetchTurfs,
    editTurf,
    deleteTurf,
    uploadTurfPhotos,
    setTurfCover,
    deleteTurfPhoto,
  };
};

export default useTurfManagement;
