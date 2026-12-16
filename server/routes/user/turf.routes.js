import { Router } from "express";
import {
  getAllTurfs,
  getTurfById,
  getTimeSlotByTurfId,
  getTurfOwnerContact,
} from "../../controllers/user/turf.controller.js";
import verifyUserToken from "../../middleware/jwt/user.middleware.js";

const turfRouter = Router();

// get all turfs
turfRouter.get("/all", getAllTurfs);
// get single turf by id
turfRouter.get("/details/:id", getTurfById);
// get time slots by turf id pass with query
turfRouter.get("/timeSlot", getTimeSlotByTurfId);
// get turf owner contact (logged-in players only)
turfRouter.get("/owner/:id", verifyUserToken, getTurfOwnerContact);

export default turfRouter;
