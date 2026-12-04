import { Router } from "express";
import {
  verifyPayment,
  createOrder,
  bookOffline,
  getBookings,
  cancelBooking,
} from "../../controllers/user/booking.controller.js";
import verifyUserToken from "../../middleware/jwt/user.middleware.js";

const bookingRouter = Router();

bookingRouter.post("/create-order", verifyUserToken, createOrder);
bookingRouter.post("/verify-payment", verifyUserToken, verifyPayment);
bookingRouter.post("/book-offline", verifyUserToken, bookOffline);
bookingRouter.get("/get-bookings", verifyUserToken, getBookings);
bookingRouter.post("/:id/cancel", verifyUserToken, cancelBooking);

export default bookingRouter;
