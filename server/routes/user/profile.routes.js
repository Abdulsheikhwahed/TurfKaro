import { Router } from "express";
import verifyUserToken from "../../middleware/jwt/user.middleware.js";
import { uploadAvatar } from "../../middleware/uploads/avatar.middleware.js";
import {
  getProfile,
  updateProfile,
  changePassword,
  uploadAvatar as uploadAvatarController,
  removeAvatar,
} from "../../controllers/user/profile.controller.js";

const profileRouter = Router();

profileRouter.use(verifyUserToken);

profileRouter.get("/", getProfile);
profileRouter.patch("/", updateProfile);
profileRouter.put("/password", changePassword);
profileRouter.post("/avatar", uploadAvatar, uploadAvatarController);
profileRouter.delete("/avatar", removeAvatar);

export default profileRouter;
