import { useState, useEffect, useCallback } from "react";
import axiosInstance from "../useAxiosInstance";
import toast from "react-hot-toast";
import { useLocation } from "react-router-dom";

const useOwnerRequests = () => {
  const [requests, setRequests] = useState([]);
  const [allRequests, setAllRequests] = useState([]);
  const [rejectedRequests, setRejectedRequests] = useState([]);
  const [allRejectedRequests, setAllRejectedRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestId, setRequestId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const location = useLocation();

  const currentPath = location.pathname.split("/").pop();

  const handleSearch = useCallback(
    (term) => {
      setSearchTerm(term);
      if (term === "") {
        setRequests(allRequests);
        setRejectedRequests(allRejectedRequests);
        return;
      }
      const needle = term.toLowerCase();
      const matches = (request) =>
        request.name.toLowerCase().includes(needle) ||
        request.email.toLowerCase().includes(needle);

      // Always filter from the full lists so repeated searches don't keep
      // narrowing the already-filtered results.
      if (currentPath === "new") {
        setRequests(allRequests.filter(matches));
      } else if (currentPath === "rejected") {
        setRejectedRequests(allRejectedRequests.filter(matches));
      }
    },
    [allRequests, allRejectedRequests, currentPath]
  );

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get(
        "/api/admin/owner-requests/list"
      );
      const data = await response.data;
      setRequests(data.ownerRequests);
      setAllRequests(data.ownerRequests);
      setRejectedRequests(data.ownerRejectedRequests);
      setAllRejectedRequests(data.ownerRejectedRequests);
    } catch (err) {
      console.log(err, "err");
      toast.error(err.response.data.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (id) => {
    setRequestId(id);
    try {
      // Replace with your actual API endpoint
      const response = await axiosInstance.put(
        `/api/admin/owner-requests/${id}/accept`
      );
      const result = await response.data;
       toast.success(result.message);
      setRequests(requests.filter((request) => request._id !== id));
    } catch (err) {
      console.error(err);
      toast.error(err.response.data.message);
    } finally {
      setRequestId("");
    }
  };

  const handleReject = async (id) => {
    setRequestId(id);
    try {
      const response = await axiosInstance.delete(
        `/api/admin/owner-requests/${id}`
      );
      const result = await response.data;
      toast.success(result.message);
      setRequests(requests.filter((request) => request._id !== id));
    } catch (err) {
      console.error(err, "delete error");
      toast.error(err.response?.data?.message);
    } finally {
      setRequestId("");
    }
  };

  const handleReconsider = async (id) => {
    setRequestId(id);
    try {
      const response = await axiosInstance.put(
        `/api/admin/owner-requests/reconsider/${id}`
      );
      const result = await response.data;
      toast.success(result.message);
      setRejectedRequests(
        rejectedRequests.filter((request) => request._id !== id)
      );
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message);
    } finally {
      setRequestId("");
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  return {
    requests,
    loading,
    handleAccept,
    handleReject,
    requestId,
    rejectedRequests,
    handleReconsider,
    searchTerm,
    handleSearch,
  };
};

export default useOwnerRequests;
