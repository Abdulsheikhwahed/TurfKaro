import { useEffect, useState } from "react";
import axiosInstance from "../useAxiosInstance";
import { useParams } from "react-router-dom";

const useTurfData = () => {
  const [turfData, setTurfData] = useState(null);
  const [loading, setLoading] = useState(true);

  const { ownerId } = useParams();


  const fetchTurfData = async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get(
        `/api/admin/owners/${ownerId}/turf`
      );
      const result = await response.data;
      setTurfData(result.turfs);
     } catch (err) {
      console.log(err);
    }finally{
        setLoading(false);
    }
  };

  useEffect(() => {
    fetchTurfData();
    // Reload whenever the owner in the URL changes; fetchTurfData is recreated
    // per render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerId]);

  return { turfData, loading };
};

export default useTurfData;
