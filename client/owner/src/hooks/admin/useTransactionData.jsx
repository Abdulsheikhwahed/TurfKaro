import { useState, useEffect, useCallback } from "react";
import axiosInstance from "../useAxiosInstance";
import useRealtimeRefresh from "../../realtime/useRealtimeRefresh";

const useTransactionData = () => {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTransactions = useCallback(async () => {
    try {
      const response = await axiosInstance.get("/api/admin/transactions");
      const result = response.data;
      setTransactions(result.transactions || []);
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  useRealtimeRefresh("booking:changed", fetchTransactions);

  return { transactions, loading, error };
};

export default useTransactionData;
