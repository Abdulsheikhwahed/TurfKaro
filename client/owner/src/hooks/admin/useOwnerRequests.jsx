import { useState, useEffect, useCallback, useRef } from "react";
import axiosInstance from "../useAxiosInstance";
import toast from "react-hot-toast";
import { useLocation } from "react-router-dom";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

const matchesTerm = (request, term) =>
  request.name?.toLowerCase().includes(term) ||
  request.email?.toLowerCase().includes(term);

const useOwnerRequests = () => {
  const [requests, setRequests] = useState([]);
  const [allRequests, setAllRequests] = useState([]);
  const [rejectedRequests, setRejectedRequests] = useState([]);
  const [allRejectedRequests, setAllRejectedRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestId, setRequestId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const location = useLocation();
  const firstLoad = useRef(true);
  const searchTermRef = useRef("");
  const currentPathRef = useRef("");

  const currentPath = location.pathname.split("/").pop();
  searchTermRef.current = searchTerm;
  currentPathRef.current = currentPath;

  const handleSearch = useCallback(
    (term) => {
      setSearchTerm(term);
      searchTermRef.current = term;
      if (term === "") {
        setRequests(allRequests);
        setRejectedRequests(allRejectedRequests);
        return;
      }
      const needle = term.toLowerCase();
      const matches = (request) => matchesTerm(request, needle);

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

  const fetchRequests = useCallback(async () => {
    const initial = firstLoad.current;
    if (initial) setLoading(true);
    try {
      const response = await axiosInstance.get(
        "/api/admin/owner-requests/list"
      );
      const data = await response.data;
      const pending = data.ownerRequests || [];
      const rejected = data.ownerRejectedRequests || [];
      setAllRequests(pending);
      setAllRejectedRequests(rejected);

      const needle = searchTermRef.current.trim().toLowerCase();
      const filter = (list) =>
        needle ? list.filter((request) => matchesTerm(request, needle)) : list;

      if (currentPathRef.current === "rejected") {
        setRequests(pending);
        setRejectedRequests(filter(rejected));
      } else {
        setRequests(filter(pending));
        setRejectedRequests(rejected);
      }
    } catch (err) {
      console.log(err, "err");
      if (initial && err.response?.data?.message) {
        toast.error(err.response.data.message);
      }
    } finally {
      firstLoad.current = false;
      setLoading(false);
    }
  }, []);

  useRealtimeRefresh("owner-request:changed", fetchRequests);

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
  }, [fetchRequests]);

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
