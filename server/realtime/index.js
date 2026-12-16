import { Server } from "socket.io";
import jwt from "jsonwebtoken";

let io = null;

const configuredOrigins = () =>
  [process.env.USER_URL, process.env.OWNER_URL].filter(Boolean);

// Same origin policy as the HTTP server: configured client URLs plus local/LAN
// dev origins (Vite binds to localhost and to the machine's LAN IP).
export const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (configuredOrigins().includes(origin)) return true;
  return /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/i.test(
    origin
  );
};

// Socket.IO server. Sockets join a "public" room for non-private invalidation
// events (turf list, slot availability, reviews, owner contact cards), plus a
// private room based on the JWT they connect with:
//   player token  -> user:<userId>
//   owner token   -> owner:<ownerId> + owners
//   admin token   -> admins
export const initRealtime = (httpServer) => {
  if (io) return io;

  io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (isAllowedOrigin(origin)) return callback(null, true);
        return callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    socket.join("public");

    const token = socket.handshake.auth?.token;
    if (!token || !process.env.JWT_SECRET) return;

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (decoded?.user) {
        socket.join(`user:${decoded.user}`);
      }
      if (decoded?.id && decoded?.role === "owner") {
        socket.join(`owner:${decoded.id}`);
        socket.join("owners");
      }
      if (decoded?.id && decoded?.role === "admin") {
        socket.join("admins");
      }
    } catch {
      // Expired/invalid tokens still get the public room; HTTP calls will
      // handle session expiry.
    }
  });

  return io;
};

// Emit to the union of the given rooms. Socket.IO delivers once per socket
// even if the socket belongs to several of the rooms, so room overlap (an
// owner socket is also in "public") doesn't produce duplicate events.
const emitTo = (rooms, event, payload) => {
  if (!io) return;
  const list = (Array.isArray(rooms) ? rooms : [rooms]).filter(Boolean);
  if (!list.length) return;
  list.reduce((target, room) => target.to(room), io).emit(event, payload);
};

const id = (value) => (value ? String(value) : undefined);

// A booking was created or cancelled. Owners, admins and the booking's player
// refresh their lists; everyone else just refreshes slot availability.
export const emitBookingChanged = ({
  ownerId,
  userId,
  turfId,
  bookingId,
  action = "created",
}) => {
  const payload = {
    ownerId: id(ownerId),
    userId: id(userId),
    turfId: id(turfId),
    bookingId: id(bookingId),
    action,
  };
  emitTo(
    [
      payload.ownerId && `owner:${payload.ownerId}`,
      "admins",
      payload.userId && `user:${payload.userId}`,
    ],
    "booking:changed",
    payload
  );
  // Check-ins don't change slot availability, so only broadcast that on
  // created/cancelled bookings.
  if (action === "created" || action === "cancelled") {
    emitTo("public", "availability:changed", { turfId: payload.turfId });
  }
};

// An owner blocked or released a time slot.
export const emitSlotChanged = ({ ownerId, turfId, action = "blocked" }) => {
  const payload = { ownerId: id(ownerId), turfId: id(turfId), action };
  emitTo(
    [payload.ownerId && `owner:${payload.ownerId}`, "admins"],
    "slot:changed",
    payload
  );
  emitTo("public", "availability:changed", { turfId: payload.turfId });
};

// A player reviewed a turf. Owners of that turf, admins and public turf pages
// refresh reviews and ratings.
export const emitReviewChanged = ({ ownerId, turfId, reviewId, action = "updated" }) => {
  const payload = {
    ownerId: id(ownerId),
    turfId: id(turfId),
    reviewId: id(reviewId),
    action,
  };
  emitTo(
    [payload.ownerId && `owner:${payload.ownerId}`, "admins", "public"],
    "review:changed",
    payload
  );
};

// A turf was created, edited, deleted or had its photos updated.
export const emitTurfChanged = ({ ownerId, turfId, action = "updated" }) => {
  const payload = { ownerId: id(ownerId), turfId: id(turfId), action };
  emitTo(
    [payload.ownerId && `owner:${payload.ownerId}`, "admins", "public"],
    "turf:changed",
    payload
  );
};

// Owner requests (pending / rejected) changed on the admin side.
export const emitOwnerRequestChanged = (payload = {}) => {
  emitTo("admins", "owner-request:changed", payload);
};

// An owner account was created or changed its profile (name, phone, avatar).
export const emitOwnerChanged = ({ ownerId, action = "updated" } = {}) => {
  const payload = { ownerId: id(ownerId), action };
  emitTo(
    [payload.ownerId && `owner:${payload.ownerId}`, "admins", "public"],
    "owner:changed",
    payload
  );
};

// A player account was created or changed its profile. Owner dashboards and
// booking hover cards see the new name/phone/avatar.
export const emitUserChanged = ({ userId, action = "updated" } = {}) => {
  const payload = { userId: id(userId), action };
  emitTo(
    [payload.userId && `user:${payload.userId}`, "admins", "owners"],
    "user:changed",
    payload
  );
  // Owner hooks listen for "profile:changed" for guest/player details shown in
  // bookings and the dashboard.
  emitTo("owners", "profile:changed", payload);
};

// Match posts / community feed changed.
export const emitCommunityChanged = () => {
  emitTo("public", "community:changed", {});
};
