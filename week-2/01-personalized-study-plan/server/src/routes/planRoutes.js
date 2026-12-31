import { Router } from "express";
import { confirmPlan, listPlans, previewPlan } from "../controllers/planController.js";

const router = Router();

router.get("/", listPlans);
router.post("/preview", previewPlan);
router.post("/confirm", confirmPlan);

export default router;
