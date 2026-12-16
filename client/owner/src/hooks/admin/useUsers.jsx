import { useState, useEffect, useCallback, useRef } from "react";
import axiosInstance from "../useAxiosInstance";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

const matchesTerm = (user, term) =>
  user.name?.toLowerCase().includes(term) ||
  user.email?.toLowerCase().includes(term);

const useUsers = () => {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const searchTermRef = useRef("");

  const fetchUsers = useCallback(async () => {
    try {
      const response = await axiosInstance.get("/api/admin/users/all");
      const result = await response.data;
      const list = result.users || [];
      const term = searchTermRef.current.trim().toLowerCase();
      setUsers(list);
      setFilteredUsers(term ? list.filter((user) => matchesTerm(user, term)) : list);
    } catch (err) {
      // Keep the last known list if a background refresh fails.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useRealtimeRefresh("user:changed", fetchUsers);

  const handleSearch = useCallback(
    (term) => {
      setSearchTerm(term);
      searchTermRef.current = term;
      const needle = term.trim().toLowerCase();
      setFilteredUsers(
        needle ? users.filter((user) => matchesTerm(user, needle)) : users
      );
    },
    [users]
  );

  return { users: filteredUsers, loading, searchTerm, handleSearch };
};

export default useUsers;
