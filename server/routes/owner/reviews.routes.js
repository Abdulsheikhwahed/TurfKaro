import { Router } from "express";
import verifyOwnerToken from "../../middleware/jwt/owner.middleware.js";
import {
  getOwnerReviews,
  getPendingReviewCount,
  replyToReview,
  flagReview,
} from "../../controllers/owner/review.controller.js";

const reviewsRouter = Router();

reviewsRouter.get("/", verifyOwnerToken, getOwnerReviews);
// Kept as an alias so older clients keep working after the dashboard rewrite.
reviewsRouter.get("/turfs-with-reviews", verifyOwnerToken, getOwnerReviews);
reviewsRouter.get("/pending-count", verifyOwnerToken, getPendingReviewCount);
reviewsRouter.post("/:id/reply", verifyOwnerToken, replyToReview);
reviewsRouter.post("/:id/flag", verifyOwnerToken, flagReview);

export default reviewsRouter;
