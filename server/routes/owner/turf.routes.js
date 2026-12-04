import { Router } from "express";
import {
  turfRegister,
  getTurfByOwner,
  editTurfById,
  deleteTurfById,
  uploadTurfGallery,
} from "../../controllers/owner/turf.controller.js";
import upload from "../../middleware/uploads/upload.middleware.js";
import verifyOwnerToken from "../../middleware/jwt/owner.middleware.js";

const turfRouter = Router();

turfRouter.post(
  "/register",
  verifyOwnerToken,
  upload.fields([{ name: "images", maxCount: 10 }, { name: "image", maxCount: 1 }]),

  turfRegister
);

turfRouter.get("/all", verifyOwnerToken, getTurfByOwner);
turfRouter.post("/:id/gallery", verifyOwnerToken, upload.array("images", 10), uploadTurfGallery);
turfRouter.put("/:id", verifyOwnerToken, editTurfById);
turfRouter.delete("/:id", verifyOwnerToken, deleteTurfById);

export default turfRouter;
