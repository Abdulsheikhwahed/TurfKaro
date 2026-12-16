import { useEffect, useRef } from "react";
import { getSocket } from "./socket";

// Runs `refresh` whenever the server emits one of `events`. The latest refresh
// callback is always used, so hooks don't need to re-subscribe on re-render.
// After a dropped connection comes back, it also refreshes once to catch up.
const useRealtimeRefresh = (events, refresh, enabled = true) => {
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  const key = Array.isArray(events) ? events.join("|") : events || "";

  useEffect(() => {
    if (!enabled || !key) return undefined;

    const names = key.split("|");
    const socket = getSocket();
    let sawDisconnect = false;

    const handlers = names.map((name) => {
      const handler = (payload) => refreshRef.current?.(payload, name);
      socket.on(name, handler);
      return [name, handler];
    });

    const onDisconnect = () => {
      sawDisconnect = true;
    };
    const onConnect = () => {
      if (!sawDisconnect) return;
      sawDisconnect = false;
      refreshRef.current?.();
    };

    socket.on("disconnect", onDisconnect);
    socket.on("connect", onConnect);

    return () => {
      handlers.forEach(([name, handler]) => socket.off(name, handler));
      socket.off("disconnect", onDisconnect);
      socket.off("connect", onConnect);
    };
  }, [key, enabled]);
};

export default useRealtimeRefresh;
