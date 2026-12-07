import { useState } from "react";
import toast from "react-hot-toast";
import axiosInstance from "../useAxiosInstance";

const useTurfManagement = () => {
  const [turfs, setTurfs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchTurfs = async () => {
    setIsLoading(true);
    try {
      const response = await axiosInstance.get("/api/owner/turf/all");
      const result = await response.data;
      setTurfs(result);
    } catch (err) {
      setError("Failed to fetch turfs");
    } finally {
      setIsLoading(false);
    }
  };

  const addTurf = async (newTurf) => {
    try {
      const response = await fetch("/api/turfs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTurf),
      });
      const addedTurf = await response.json();
      setTurfs((prev) => [...prev, addedTurf]);
    } catch (err) {
      setError("Failed to add turf");
    }
  };

  const editTurf = async (updatedTurf, turfId) => {
    try {
      const response = await axiosInstance.put(
        `/api/owner/turf/${turfId}`,
        updatedTurf
      );
      const result = await response.data;
      setTurfs(result.allTurfs);
    } catch (error) {
      console.log(error, "error in edit turf");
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
    addTurf,
    editTurf,
    deleteTurf,
    uploadTurfPhotos,
    setTurfCover,
    deleteTurfPhoto,
  };
};

export default useTurfManagement;
