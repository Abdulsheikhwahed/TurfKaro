import express from "express";
import { getOwnerBookings, scanBookingPass, blockTurfSlot, removeTurfBlock, getOwnerBlockedSlots } from "../../controllers/owner/booking.controller.js";
import verifyOwnerToken from "../../middleware/jwt/owner.middleware.js";

const bookingsRouter = express.Router();
bookingsRouter.get("/", verifyOwnerToken, getOwnerBookings);
bookingsRouter.post("/scan", verifyOwnerToken, scanBookingPass);
bookingsRouter.get("/block-slot", verifyOwnerToken, getOwnerBlockedSlots);
bookingsRouter.post("/block-slot", verifyOwnerToken, blockTurfSlot);
bookingsRouter.delete("/block-slot/:id", verifyOwnerToken, removeTurfBlock);

export default bookingsRouter;