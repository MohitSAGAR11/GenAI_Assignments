import { Router } from "express";
import { generateReview, listReviews } from "../controllers/reviewController.js";
import { createSubmission, listSubmissions } from "../controllers/submissionController.js";

const router = Router();
router.post("/", createSubmission);
router.get("/", listSubmissions);
router.post("/:id/reviews", generateReview);
router.get("/:id/reviews", listReviews);
export default router;
