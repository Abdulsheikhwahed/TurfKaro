import { io } from "socket.io-client";
import { store } from "../redux/store";

const SOCKET_URL = "http://localhost:5000";

let socket = null;

// One shared Socket.IO connection for the whole app. It reconnects with the
// latest auth token (login, logout, account switch) so the server can put the
// socket into the player's private room; guests still receive public events.
export const getSocket = () => {
  if (socket) return socket;

  let currentToken = store.getState()?.auth?.token || null;
  socket = io(SOCKET_URL, {
    auth: { token: currentToken || undefined },
    autoConnect: true,
    reconnection: true,
    reconnectionDelay: 800,
    reconnectionDelayMax: 4000,
  });

  store.subscribe(() => {
    const nextToken = store.getState()?.auth?.token || null;
    if (nextToken === currentToken) return;
    currentToken = nextToken;
    socket.auth = { token: nextToken || undefined };
    socket.disconnect();
    socket.connect();
  });

  return socket;
};
