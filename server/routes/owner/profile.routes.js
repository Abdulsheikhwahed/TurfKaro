import { Router } from "express";
import verifyOwnerOrAdminToken from "../../middleware/jwt/ownerOrAdmin.middleware.js";
import { uploadAvatar } from "../../middleware/uploads/avatar.middleware.js";
import {
  getProfile,
  updateProfile,
  changePassword,
  uploadAvatar as uploadAvatarController,
  removeAvatar,
} from "../../controllers/owner/profile.controller.js";

const profileRouter = Router();

profileRouter.use(verifyOwnerOrAdminToken);

profileRouter.get("/", getProfile);
profileRouter.patch("/", updateProfile);
profileRouter.put("/password", changePassword);
profileRouter.post("/avatar", uploadAvatar, uploadAvatarController);
profileRouter.delete("/avatar", removeAvatar);

export default profileRouter;
