import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Small wrapper around the browser geolocation API.
 * status: idle | loading | done | denied | unsupported
 * Pass { auto: true } to ask for permission once when it first becomes enabled.
 */
const useGeolocation = ({ auto = false } = {}) => {
  const [position, setPosition] = useState(null);
  const [status, setStatus] = useState("idle");
  const autoStarted = useRef(false);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus("unsupported");
      return;
    }
    setStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setStatus("done");
      },
      () => setStatus("denied"),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  useEffect(() => {
    if (!auto || autoStarted.current) return;
    autoStarted.current = true;
    locate();
  }, [auto, locate]);

  return { position, status, locate };
};

export default useGeolocation;
