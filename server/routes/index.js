import { Router } from "express";
import userRouter from "./user/user.routes.js";
import communityRouter from "./user/community.routes.js";
import ownerRouter from "./owner/owner.routes.js";
import adminRouter from "./admin/admin.routes.js";

const rootRouter = Router();

rootRouter.use("/user", userRouter);
rootRouter.use("/owner", ownerRouter)
rootRouter.use("/admin", adminRouter)
rootRouter.use("/community", communityRouter);

export default rootRouter;
